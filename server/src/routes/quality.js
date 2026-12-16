import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { createNotification } from '../services/notificationService.js';
import { logAudit } from '../services/auditService.js';
import { generateCode } from '../utils/codes.js';

const router = express.Router();

const createInspectionSchema = z.object({
  productionOrderId: z.coerce.number().int().positive().optional().nullable(),
  orderId: z.coerce.number().int().positive().optional().nullable(),
  batchCode: z.string().trim().min(2).max(80),
  productName: z.string().trim().min(2).max(180),
  inspectedQuantity: z.coerce.number().int().positive(),
  passedQuantity: z.coerce.number().int().nonnegative(),
  defectQuantity: z.coerce.number().int().nonnegative().default(0),
  defectType: z.string().trim().max(160).optional().nullable(),
  outcome: z.enum(['PASSED', 'FAILED', 'REQUIRES_REWORK']),
  reworkStatus: z.enum(['NONE', 'PENDING', 'IN_PROGRESS', 'COMPLETED']).default('NONE'),
  notes: z.string().trim().max(2000).optional().nullable(),
});

const updateInspectionSchema = z.object({
  outcome: z.enum(['PASSED', 'FAILED', 'REQUIRES_REWORK']).optional(),
  reworkStatus: z.enum(['NONE', 'PENDING', 'IN_PROGRESS', 'COMPLETED']).optional(),
  defectType: z.string().trim().max(160).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

// GET /api/quality
router.get(
  '/',
  authenticate,
  requirePermission('quality:read'),
  asyncHandler(async (req, res) => {
    const { outcome } = req.query;
    const inspections = await prisma.qualityInspection.findMany({
      where: outcome && outcome !== 'ALL' ? { outcome: String(outcome) } : undefined,
      include: {
        inspector: { select: { id: true, fullName: true, email: true } },
        productionOrder: { select: { id: true, productionNumber: true, currentStage: true } },
        order: { select: { id: true, orderNumber: true, status: true } },
      },
      orderBy: { inspectionDate: 'desc' },
    });
    res.json({ inspections });
  })
);

// POST /api/quality
router.post(
  '/',
  authenticate,
  requirePermission('quality:write'),
  asyncHandler(async (req, res) => {
    const data = createInspectionSchema.parse(req.body);

    if (data.passedQuantity + data.defectQuantity > data.inspectedQuantity) {
      throw new AppError(
        'Passed quantity plus defect quantity cannot exceed inspected quantity.',
        400
      );
    }

    const inspectionNumber = generateCode('Z7-QC');
    const reworkStatus =
      data.outcome === 'REQUIRES_REWORK' && data.reworkStatus === 'NONE'
        ? 'PENDING'
        : data.reworkStatus;

    const inspection = await prisma.$transaction(async (tx) => {
      const created = await tx.qualityInspection.create({
        data: {
          inspectionNumber,
          productionOrderId: data.productionOrderId || null,
          orderId: data.orderId || null,
          batchCode: data.batchCode,
          productName: data.productName,
          inspectedQuantity: data.inspectedQuantity,
          passedQuantity: data.passedQuantity,
          defectQuantity: data.defectQuantity,
          defectType: data.defectType || null,
          outcome: data.outcome,
          reworkStatus,
          inspectorId: req.user.id,
          notes: data.notes || null,
        },
        include: {
          inspector: { select: { id: true, fullName: true } },
          productionOrder: { select: { id: true, productionNumber: true } },
          order: { select: { id: true, orderNumber: true } },
        },
      });

      if (data.outcome === 'FAILED' || data.outcome === 'REQUIRES_REWORK') {
        await createNotification({
          type: 'QUALITY_FAILURE',
          severity: data.outcome === 'FAILED' ? 'CRITICAL' : 'WARNING',
          title: `QC ${data.outcome === 'FAILED' ? 'Failed' : 'Rework Required'}: ${inspectionNumber}`,
          message: `Batch ${data.batchCode} (${data.productName}) recorded ${data.defectQuantity} defect(s)${data.defectType ? ` — ${data.defectType}` : ''}.`,
          entityType: 'QualityInspection',
          entityId: created.id,
          dedupKey: `QC_FAIL:${created.id}`,
          targetRole: 'PRODUCTION_MANAGER',
          tx,
        });
      } else if (data.outcome === 'PASSED' && data.orderId) {
        // Advance order from QUALITY_CHECK to READY_FOR_DELIVERY if currently in QUALITY_CHECK
        const order = await tx.order.findUnique({ where: { id: data.orderId } });
        if (order && order.status === 'QUALITY_CHECK') {
          await tx.order.update({
            where: { id: order.id },
            data: {
              status: 'READY_FOR_DELIVERY',
              statusHistory: {
                create: {
                  fromStatus: 'QUALITY_CHECK',
                  toStatus: 'READY_FOR_DELIVERY',
                  note: `Passed QC inspection ${inspectionNumber}`,
                  changedById: req.user.id,
                },
              },
            },
          });
        }
      }

      return created;
    });

    await logAudit({
      userId: req.user.id,
      action: 'QUALITY_INSPECTION_CREATE',
      entityType: 'QualityInspection',
      entityId: inspection.id,
      details: { inspectionNumber, outcome: data.outcome, batchCode: data.batchCode },
      ipAddress: req.ip,
    });

    res.status(201).json({ inspection });
  })
);

// PATCH /api/quality/:id
router.patch(
  '/:id',
  authenticate,
  requirePermission('quality:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = updateInspectionSchema.parse(req.body);

    const inspection = await prisma.qualityInspection.update({
      where: { id },
      data,
      include: {
        inspector: { select: { id: true, fullName: true } },
        productionOrder: { select: { id: true, productionNumber: true } },
        order: { select: { id: true, orderNumber: true } },
      },
    });

    res.json({ inspection });
  })
);

export default router;
