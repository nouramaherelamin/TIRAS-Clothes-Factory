import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { fulfillStockForOrder } from '../services/inventoryService.js';
import { createNotification } from '../services/notificationService.js';
import { logAudit } from '../services/auditService.js';
import { generateCode } from '../utils/codes.js';

const router = express.Router();

const createDeliverySchema = z.object({
  orderId: z.coerce.number().int().positive().optional().nullable(),
  productionOrderId: z.coerce.number().int().positive().optional().nullable(),
  recipientName: z.string().trim().min(2).max(120),
  recipientPhone: z.string().trim().min(5).max(40),
  shippingAddress: z.string().trim().min(5).max(400),
  deliveryMethod: z.string().trim().min(2).max(80).default('Factory Fleet'),
  carrier: z.string().trim().max(80).optional().nullable(),
  trackingNumber: z.string().trim().max(120).optional().nullable(),
  estimatedDeliveryDate: z.string().optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

const updateDeliverySchema = z.object({
  status: z
    .enum([
      'PENDING',
      'PREPARING',
      'DISPATCHED',
      'IN_TRANSIT',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'FAILED',
      'RETURNED',
    ])
    .optional(),
  carrier: z.string().trim().max(80).optional().nullable(),
  trackingNumber: z.string().trim().max(120).optional().nullable(),
  estimatedDeliveryDate: z.string().optional().nullable(),
  failureReason: z.string().trim().max(500).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

// GET /api/deliveries
router.get(
  '/',
  authenticate,
  requirePermission('deliveries:read'),
  asyncHandler(async (req, res) => {
    const { status } = req.query;
    const deliveries = await prisma.delivery.findMany({
      where: status && status !== 'ALL' ? { status: String(status) } : undefined,
      include: {
        order: { select: { id: true, orderNumber: true, status: true, customerId: true } },
        productionOrder: { select: { id: true, productionNumber: true, productName: true } },
        managedBy: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ deliveries });
  })
);

// POST /api/deliveries
router.post(
  '/',
  authenticate,
  requirePermission('deliveries:write'),
  asyncHandler(async (req, res) => {
    const data = createDeliverySchema.parse(req.body);
    const deliveryNumber = generateCode('Z7-DLV');

    const delivery = await prisma.delivery.create({
      data: {
        deliveryNumber,
        orderId: data.orderId || null,
        productionOrderId: data.productionOrderId || null,
        recipientName: data.recipientName,
        recipientPhone: data.recipientPhone,
        shippingAddress: data.shippingAddress,
        deliveryMethod: data.deliveryMethod,
        carrier: data.carrier || null,
        trackingNumber: data.trackingNumber || null,
        status: 'PREPARING',
        estimatedDeliveryDate: data.estimatedDeliveryDate
          ? new Date(data.estimatedDeliveryDate)
          : null,
        notes: data.notes || null,
        managedById: req.user.id,
      },
      include: {
        order: { select: { id: true, orderNumber: true, status: true } },
        productionOrder: { select: { id: true, productionNumber: true } },
      },
    });

    await logAudit({
      userId: req.user.id,
      action: 'DELIVERY_CREATE',
      entityType: 'Delivery',
      entityId: delivery.id,
      details: { deliveryNumber, orderId: data.orderId, productionOrderId: data.productionOrderId },
      ipAddress: req.ip,
    });

    res.status(201).json({ delivery });
  })
);

// PATCH /api/deliveries/:id
router.patch(
  '/:id',
  authenticate,
  requirePermission('deliveries:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = updateDeliverySchema.parse(req.body);

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.delivery.findUnique({
        where: { id },
        include: {
          order: { include: { items: true } },
          productionOrder: true,
        },
      });
      if (!existing) throw new AppError('Delivery record not found.', 404);

      const updateFields = {
        ...(data.status ? { status: data.status } : {}),
        ...(data.carrier !== undefined ? { carrier: data.carrier } : {}),
        ...(data.trackingNumber !== undefined ? { trackingNumber: data.trackingNumber } : {}),
        ...(data.estimatedDeliveryDate !== undefined
          ? {
              estimatedDeliveryDate: data.estimatedDeliveryDate
                ? new Date(data.estimatedDeliveryDate)
                : null,
            }
          : {}),
        ...(data.failureReason !== undefined ? { failureReason: data.failureReason } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
      };

      if (data.status === 'DISPATCHED' && !existing.dispatchDate) {
        updateFields.dispatchDate = new Date();
      }
      if (data.status === 'DELIVERED') {
        updateFields.actualDeliveryDate = new Date();
      }

      const saved = await tx.delivery.update({
        where: { id },
        data: updateFields,
        include: {
          order: { select: { id: true, orderNumber: true, status: true, customerId: true } },
          productionOrder: { select: { id: true, productionNumber: true, manufacturingRequestId: true } },
        },
      });

      // Sync linked order status & inventory fulfillment
      if (existing.order && data.status) {
        if (
          data.status === 'DISPATCHED' &&
          !['SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED'].includes(existing.order.status)
        ) {
          await fulfillStockForOrder(tx, existing.order.items, existing.order.orderNumber, req.user.id);
          await tx.order.update({
            where: { id: existing.order.id },
            data: {
              status: 'SHIPPED',
              statusHistory: {
                create: {
                  fromStatus: existing.order.status,
                  toStatus: 'SHIPPED',
                  note: `Dispatched via delivery ${existing.deliveryNumber}${data.trackingNumber ? ` (Tracking: ${data.trackingNumber})` : ''}`,
                  changedById: req.user.id,
                },
              },
            },
          });
        } else if (
          data.status === 'DELIVERED' &&
          !['DELIVERED', 'CANCELLED', 'RETURNED'].includes(existing.order.status)
        ) {
          if (!['SHIPPED', 'DELIVERED'].includes(existing.order.status)) {
            await fulfillStockForOrder(tx, existing.order.items, existing.order.orderNumber, req.user.id);
          }
          await tx.order.update({
            where: { id: existing.order.id },
            data: {
              status: 'DELIVERED',
              statusHistory: {
                create: {
                  fromStatus: existing.order.status,
                  toStatus: 'DELIVERED',
                  note: `Delivered via ${existing.deliveryNumber}`,
                  changedById: req.user.id,
                },
              },
            },
          });
        }

        await createNotification({
          type: 'DELIVERY_UPDATE',
          severity: data.status === 'FAILED' ? 'WARNING' : 'INFO',
          title: `Delivery Update (${existing.deliveryNumber})`,
          message: `Delivery status for order ${existing.order.orderNumber} is now ${data.status.replace(/_/g, ' ')}.`,
          entityType: 'Delivery',
          entityId: id,
          recipientId: existing.order.customerId,
          tx,
        });
      }

      if (
        existing.productionOrder?.manufacturingRequestId &&
        data.status === 'DELIVERED'
      ) {
        await tx.manufacturingRequest.update({
          where: { id: existing.productionOrder.manufacturingRequestId },
          data: { status: 'DELIVERED' },
        });
      }

      return saved;
    });

    res.json({ delivery: updated });
  })
);

export default router;
