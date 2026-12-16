import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import {
  reserveStockForOrder,
  releaseStockForOrder,
  fulfillStockForOrder,
  returnStockForOrder,
} from '../services/inventoryService.js';
import { createNotification } from '../services/notificationService.js';
import { logAudit } from '../services/auditService.js';
import { generateCode } from '../utils/codes.js';
import { isValidOrderTransition } from '../shared/workflows.js';

const router = express.Router();

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().positive('Quantity must be at least 1'),
      })
    )
    .min(1, 'At least one item is required to place an order'),
  shippingName: z.string().trim().min(2).max(120),
  shippingEmail: z.string().trim().email(),
  shippingPhone: z.string().trim().min(5).max(40),
  shippingAddress: z.string().trim().min(5).max(300),
  shippingCity: z.string().trim().max(100).optional().nullable(),
  shippingCountry: z.string().trim().max(100).optional().nullable(),
  paymentMethod: z.enum(['CASH_ON_DELIVERY', 'BANK_TRANSFER', 'INVOICE', 'CARD']).default('CASH_ON_DELIVERY'),
  customerNotes: z.string().trim().max(1000).optional().nullable(),
});

const updateOrderStatusSchema = z.object({
  status: z.enum([
    'PENDING',
    'CONFIRMED',
    'PROCESSING',
    'QUALITY_CHECK',
    'READY_FOR_DELIVERY',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
    'RETURNED',
  ]),
  paymentStatus: z.enum(['UNPAID', 'PAID', 'PARTIAL', 'REFUNDED']).optional(),
  note: z.string().trim().max(500).optional().nullable(),
  internalNotes: z.string().trim().max(2000).optional().nullable(),
});

const FULFILLED_STATUSES = new Set(['SHIPPED', 'DELIVERED']);

function formatOrder(order) {
  return {
    ...order,
    subtotal: Number(order.subtotal),
    shippingCost: Number(order.shippingCost),
    taxAmount: Number(order.taxAmount),
    totalAmount: Number(order.totalAmount),
    items: (order.items || []).map((i) => ({
      ...i,
      unitPrice: Number(i.unitPrice),
      costPrice: Number(i.costPrice),
      totalPrice: Number(i.totalPrice),
    })),
  };
}

// POST /api/orders (Customer places an order for finished warehouse products)
router.post(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = createOrderSchema.parse(req.body);

    // Consolidate duplicate variantIds in payload
    const consolidatedMap = new Map();
    for (const item of data.items) {
      consolidatedMap.set(
        item.variantId,
        (consolidatedMap.get(item.variantId) || 0) + item.quantity
      );
    }
    const requestedItems = Array.from(consolidatedMap.entries()).map(([variantId, quantity]) => ({
      variantId,
      quantity,
    }));

    const orderNumber = generateCode('Z7-ORD');

    const created = await prisma.$transaction(async (tx) => {
      const variantIds = requestedItems.map((i) => i.variantId);
      const variants = await tx.productVariant.findMany({
        where: { id: { in: variantIds }, status: 'ACTIVE' },
        include: { product: true, inventory: true },
      });

      if (variants.length !== variantIds.length) {
        throw new AppError('One or more selected product variants are unavailable.', 400);
      }

      const variantById = new Map(variants.map((v) => [v.id, v]));
      const orderItemsData = [];
      let subtotal = 0;

      for (const reqItem of requestedItems) {
        const v = variantById.get(reqItem.variantId);
        if (!v || v.product.status !== 'ACTIVE') {
          throw new AppError('Selected product is no longer active.', 400);
        }
        const unitPrice = Number(v.sellingPrice);
        const totalPrice = unitPrice * reqItem.quantity;
        subtotal += totalPrice;

        orderItemsData.push({
          productId: v.productId,
          variantId: v.id,
          productName: v.product.name,
          variantSku: v.sku,
          size: v.size,
          color: v.color,
          quantity: reqItem.quantity,
          unitPrice,
          costPrice: Number(v.costPrice),
          totalPrice,
        });
      }

      // Reserve inventory atomically (throws 409 if insufficient available stock)
      await reserveStockForOrder(tx, orderItemsData, orderNumber, req.user.id);

      const shippingCost = subtotal >= 250 ? 0 : 15;
      const taxAmount = 0;
      const totalAmount = subtotal + shippingCost + taxAmount;

      const order = await tx.order.create({
        data: {
          orderNumber,
          customerId: req.user.id,
          status: 'PENDING',
          paymentStatus: 'UNPAID',
          paymentMethod: data.paymentMethod,
          subtotal,
          shippingCost,
          taxAmount,
          totalAmount,
          shippingName: data.shippingName,
          shippingEmail: data.shippingEmail,
          shippingPhone: data.shippingPhone,
          shippingAddress: data.shippingAddress,
          shippingCity: data.shippingCity || null,
          shippingCountry: data.shippingCountry || null,
          customerNotes: data.customerNotes || null,
          items: { create: orderItemsData },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: 'PENDING',
              note: 'Order placed by customer; inventory reserved.',
              changedById: req.user.id,
            },
          },
          payments: {
            create: {
              amount: totalAmount,
              method: data.paymentMethod,
              status: 'UNPAID',
            },
          },
        },
        include: {
          items: true,
          statusHistory: { orderBy: { createdAt: 'desc' } },
          deliveries: true,
        },
      });

      await createNotification({
        type: 'NEW_ORDER',
        severity: 'INFO',
        title: `New Order ${orderNumber}`,
        message: `${data.shippingName} placed an order for $${totalAmount.toFixed(2)} (${orderItemsData.length} line item${orderItemsData.length > 1 ? 's' : ''}).`,
        entityType: 'Order',
        entityId: order.id,
        targetRole: 'SALES_MANAGER',
        tx,
      });

      return order;
    });

    await logAudit({
      userId: req.user.id,
      action: 'ORDER_CREATE',
      entityType: 'Order',
      entityId: created.id,
      details: { orderNumber: created.orderNumber, totalAmount: Number(created.totalAmount) },
      ipAddress: req.ip,
    });

    res.status(201).json({ order: formatOrder(created) });
  })
);

// GET /api/orders/my (Customer's own orders)
router.get(
  '/my',
  authenticate,
  asyncHandler(async (req, res) => {
    const orders = await prisma.order.findMany({
      where: { customerId: req.user.id },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
        deliveries: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ orders: orders.map(formatOrder) });
  })
);

// GET /api/orders/track/:orderNumber (Customer tracks their own order or staff tracks any)
router.get(
  '/track/:orderNumber',
  authenticate,
  asyncHandler(async (req, res) => {
    const order = await prisma.order.findUnique({
      where: { orderNumber: req.params.orderNumber },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
        deliveries: true,
      },
    });
    if (!order) throw new AppError('Order not found.', 404);
    const isStaff = req.user.role.code !== 'CUSTOMER';
    if (!isStaff && order.customerId !== req.user.id) {
      throw new AppError('You are not authorized to view this order.', 403);
    }
    res.json({ order: formatOrder(order) });
  })
);

// GET /api/orders (Admin order management)
router.get(
  '/',
  authenticate,
  requirePermission('orders:read'),
  asyncHandler(async (req, res) => {
    const { status, search, dateFrom, dateTo } = req.query;
    const where = {};
    if (status && status !== 'ALL') where.status = String(status);
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(String(dateFrom));
      if (dateTo) where.createdAt.lte = new Date(String(dateTo));
    }
    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { orderNumber: { contains: q, mode: 'insensitive' } },
        { shippingName: { contains: q, mode: 'insensitive' } },
        { shippingEmail: { contains: q, mode: 'insensitive' } },
      ];
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        customer: { select: { id: true, fullName: true, email: true, phone: true } },
        items: true,
        statusHistory: {
          orderBy: { createdAt: 'desc' },
          include: { changedBy: { select: { fullName: true } } },
        },
        deliveries: true,
        qualityInspections: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ orders: orders.map(formatOrder) });
  })
);

// GET /api/orders/:id (Order details with strict ownership enforcement)
router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new AppError('Invalid order ID.', 400);

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        customer: { select: { id: true, fullName: true, email: true, phone: true } },
        items: true,
        statusHistory: {
          orderBy: { createdAt: 'asc' },
          include: { changedBy: { select: { fullName: true } } },
        },
        deliveries: true,
        qualityInspections: true,
        payments: true,
      },
    });

    if (!order) throw new AppError('Order not found.', 404);
    const isStaff = req.user.role.code !== 'CUSTOMER';
    if (!isStaff && order.customerId !== req.user.id) {
      throw new AppError('You are not authorized to view this order.', 403);
    }

    res.json({ order: formatOrder(order) });
  })
);

// PATCH /api/orders/:id/status (Admin updates status with inventory reservation/release/fulfillment)
router.patch(
  '/:id/status',
  authenticate,
  requirePermission('orders:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = updateOrderStatusSchema.parse(req.body);

    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true, qualityInspections: true },
      });
      if (!order) throw new AppError('Order not found.', 404);

      const prevStatus = order.status;
      const nextStatus = data.status;

      if (prevStatus === 'CANCELLED' && nextStatus !== 'CANCELLED') {
        throw new AppError('Cancelled orders cannot be reopened.', 400);
      }
      if (prevStatus === 'RETURNED' && nextStatus !== 'RETURNED') {
        throw new AppError('Returned orders cannot be changed to another status.', 400);
      }
      if (!isValidOrderTransition(prevStatus, nextStatus)) {
        throw new AppError(
          `Invalid order status transition from ${prevStatus} to ${nextStatus}.`,
          400
        );
      }

      // Inventory transitions
      if (nextStatus === 'CANCELLED' && prevStatus !== 'CANCELLED') {
        if (FULFILLED_STATUSES.has(prevStatus)) {
          throw new AppError('Shipped or delivered orders must be marked as RETURNED instead of CANCELLED.', 400);
        }
        await releaseStockForOrder(tx, order.items, order.orderNumber, req.user.id);
      } else if (
        FULFILLED_STATUSES.has(nextStatus) &&
        !FULFILLED_STATUSES.has(prevStatus)
      ) {
        // Deduct currentStock and reservedStock once when moving into fulfillment
        await fulfillStockForOrder(tx, order.items, order.orderNumber, req.user.id);
      } else if (nextStatus === 'RETURNED' && prevStatus !== 'RETURNED') {
        if (FULFILLED_STATUSES.has(prevStatus)) {
          await returnStockForOrder(tx, order.items, order.orderNumber, req.user.id);
        } else {
          await releaseStockForOrder(tx, order.items, order.orderNumber, req.user.id);
        }
      }

      const saved = await tx.order.update({
        where: { id },
        data: {
          status: nextStatus,
          ...(data.paymentStatus ? { paymentStatus: data.paymentStatus } : {}),
          ...(data.internalNotes !== undefined ? { internalNotes: data.internalNotes } : {}),
          statusHistory: {
            create: {
              fromStatus: prevStatus,
              toStatus: nextStatus,
              note: data.note || `Status updated from ${prevStatus} to ${nextStatus}`,
              changedById: req.user.id,
            },
          },
        },
        include: {
          customer: { select: { id: true, fullName: true, email: true, phone: true } },
          items: true,
          statusHistory: { orderBy: { createdAt: 'desc' } },
          deliveries: true,
        },
      });

      await createNotification({
        type: 'ORDER_STATUS',
        severity: nextStatus === 'CANCELLED' ? 'WARNING' : 'INFO',
        title: `Order ${order.orderNumber} Updated`,
        message: `Your order status changed to ${nextStatus.replace(/_/g, ' ')}.`,
        entityType: 'Order',
        entityId: order.id,
        recipientId: order.customerId,
        tx,
      });

      return saved;
    });

    await logAudit({
      userId: req.user.id,
      action: 'ORDER_STATUS_UPDATE',
      entityType: 'Order',
      entityId: id,
      details: data,
      ipAddress: req.ip,
    });

    res.json({ order: formatOrder(updated) });
  })
);

// POST /api/orders/:id/cancel (Customer cancels their own PENDING order)
router.post(
  '/:id/cancel',
  authenticate,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });
      if (!order) throw new AppError('Order not found.', 404);
      if (order.customerId !== req.user.id && req.user.role.code === 'CUSTOMER') {
        throw new AppError('You are not authorized to cancel this order.', 403);
      }
      if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
        throw new AppError('Only pending or confirmed orders can be cancelled by customer.', 400);
      }

      await releaseStockForOrder(tx, order.items, order.orderNumber, req.user.id);

      return tx.order.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          statusHistory: {
            create: {
              fromStatus: order.status,
              toStatus: 'CANCELLED',
              note: req.body?.reason || 'Cancelled by customer; reserved stock released.',
              changedById: req.user.id,
            },
          },
        },
        include: { items: true, statusHistory: { orderBy: { createdAt: 'desc' } } },
      });
    });

    res.json({ order: formatOrder(updated) });
  })
);

export default router;
