import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { createNotification } from '../services/notificationService.js';
import { logAudit } from '../services/auditService.js';
import { generateCode } from '../utils/codes.js';

const router = express.Router();

const STAGES = [
  'PLANNING',
  'MATERIAL_PREPARATION',
  'CUTTING',
  'SEWING',
  'FINISHING',
  'QUALITY_INSPECTION',
  'COMPLETED',
];

const createProductionSchema = z.object({
  manufacturingRequestId: z.coerce.number().int().positive().optional().nullable(),
  productId: z.coerce.number().int().positive().optional().nullable(),
  productName: z.string().trim().min(2).max(180),
  targetQuantity: z.coerce.number().int().positive(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).default('NORMAL'),
  startDate: z.string().optional().nullable(),
  plannedEndDate: z.string().optional().nullable(),
  estimatedCost: z.coerce.number().nonnegative().optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

const updateProductionSchema = z.object({
  currentStage: z.enum(STAGES).optional(),
  status: z.enum(['SCHEDULED', 'IN_PROGRESS', 'DELAYED', 'ON_HOLD', 'COMPLETED', 'CANCELLED']).optional(),
  completedQuantity: z.coerce.number().int().nonnegative().optional(),
  actualCost: z.coerce.number().nonnegative().optional().nullable(),
  plannedEndDate: z.string().optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
  stageNote: z.string().trim().max(500).optional().nullable(),
});

const materialSchema = z.object({
  materialName: z.string().trim().min(2).max(160),
  unit: z.string().trim().min(1).max(40).default('meters'),
  requiredQty: z.coerce.number().positive(),
  consumedQty: z.coerce.number().nonnegative().default(0),
  unitCost: z.coerce.number().nonnegative().optional().nullable(),
  supplier: z.string().trim().max(160).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

// GET /api/production
router.get(
  '/',
  authenticate,
  requirePermission('production:read'),
  asyncHandler(async (req, res) => {
    const { status, stage, delayedOnly } = req.query;
    const where = {};
    if (status && status !== 'ALL') where.status = String(status);
    if (stage && stage !== 'ALL') where.currentStage = String(stage);

    const orders = await prisma.productionOrder.findMany({
      where,
      include: {
        manufacturingRequest: {
          select: { id: true, requestNumber: true, customer: { select: { fullName: true } } },
        },
        product: { select: { id: true, name: true, skuPrefix: true } },
        assignedTo: { select: { id: true, fullName: true } },
        stageLogs: { orderBy: { createdAt: 'asc' } },
        materials: { orderBy: { createdAt: 'asc' } },
        qualityInspections: { orderBy: { inspectionDate: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const now = new Date();
    let enriched = orders.map((po) => {
      const isDelayed =
        po.status === 'DELAYED' ||
        (po.plannedEndDate &&
          new Date(po.plannedEndDate) < now &&
          !['COMPLETED', 'CANCELLED'].includes(po.status));
      const stageIndex = STAGES.indexOf(po.currentStage);
      const progressPercent =
        po.currentStage === 'COMPLETED'
          ? 100
          : Math.round((stageIndex / (STAGES.length - 1)) * 100);
      return {
        ...po,
        estimatedCost: po.estimatedCost ? Number(po.estimatedCost) : null,
        actualCost: po.actualCost ? Number(po.actualCost) : null,
        isDelayed,
        progressPercent,
        materials: po.materials.map((m) => ({
          ...m,
          requiredQty: Number(m.requiredQty),
          consumedQty: Number(m.consumedQty),
          unitCost: m.unitCost ? Number(m.unitCost) : null,
        })),
      };
    });

    if (delayedOnly === 'true') {
      enriched = enriched.filter((o) => o.isDelayed);
    }

    res.json({ productionOrders: enriched, stages: STAGES });
  })
);

// POST /api/production
router.post(
  '/',
  authenticate,
  requirePermission('production:write'),
  asyncHandler(async (req, res) => {
    const data = createProductionSchema.parse(req.body);
    const productionNumber = generateCode('Z7-PRD');

    const po = await prisma.productionOrder.create({
      data: {
        productionNumber,
        manufacturingRequestId: data.manufacturingRequestId || null,
        productId: data.productId || null,
        productName: data.productName,
        targetQuantity: data.targetQuantity,
        completedQuantity: 0,
        currentStage: 'PLANNING',
        priority: data.priority,
        status: 'SCHEDULED',
        startDate: data.startDate ? new Date(data.startDate) : new Date(),
        plannedEndDate: data.plannedEndDate ? new Date(data.plannedEndDate) : null,
        estimatedCost: data.estimatedCost ?? null,
        notes: data.notes || null,
        assignedToId: req.user.id,
        stageLogs: {
          create: {
            stage: 'PLANNING',
            status: 'IN_PROGRESS',
            startedAt: new Date(),
            notes: 'Production order initialized.',
            updatedById: req.user.id,
          },
        },
      },
      include: { stageLogs: true, materials: true },
    });

    await logAudit({
      userId: req.user.id,
      action: 'PRODUCTION_CREATE',
      entityType: 'ProductionOrder',
      entityId: po.id,
      details: { productionNumber, productName: po.productName, targetQuantity: po.targetQuantity },
      ipAddress: req.ip,
    });

    res.status(201).json({ productionOrder: po });
  })
);

// PATCH /api/production/:id
router.patch(
  '/:id',
  authenticate,
  requirePermission('production:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = updateProductionSchema.parse(req.body);

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.productionOrder.findUnique({
        where: { id },
        include: { qualityInspections: true },
      });
      if (!existing) throw new AppError('Production order not found.', 404);

      if (data.completedQuantity !== undefined && data.completedQuantity > existing.targetQuantity) {
        throw new AppError('Completed quantity cannot exceed target quantity.', 400);
      }

      // Gate completion on passed QC if moving to COMPLETED
      const isCompleting = data.currentStage === 'COMPLETED' || data.status === 'COMPLETED';
      if (isCompleting) {
        const hasPassedQc = existing.qualityInspections.some((q) => q.outcome === 'PASSED');
        if (!hasPassedQc) {
          throw new AppError(
            'Production order cannot be marked COMPLETED without a PASSED quality inspection record.',
            400
          );
        }
      }

      const nextStatus =
        data.status ||
        (data.currentStage === 'COMPLETED' ? 'COMPLETED' : existing.status === 'SCHEDULED' ? 'IN_PROGRESS' : existing.status);

      const po = await tx.productionOrder.update({
        where: { id },
        data: {
          ...(data.currentStage ? { currentStage: data.currentStage } : {}),
          status: nextStatus,
          ...(data.completedQuantity !== undefined ? { completedQuantity: data.completedQuantity } : {}),
          ...(data.actualCost !== undefined ? { actualCost: data.actualCost } : {}),
          ...(data.plannedEndDate !== undefined
            ? { plannedEndDate: data.plannedEndDate ? new Date(data.plannedEndDate) : null }
            : {}),
          ...(data.notes !== undefined ? { notes: data.notes } : {}),
          ...(nextStatus === 'COMPLETED' ? { actualEndDate: new Date() } : {}),
        },
        include: { stageLogs: true, materials: true, qualityInspections: true },
      });

      if (data.currentStage && data.currentStage !== existing.currentStage) {
        await tx.productionStageLog.create({
          data: {
            productionOrderId: id,
            stage: data.currentStage,
            status: data.currentStage === 'COMPLETED' ? 'COMPLETED' : 'IN_PROGRESS',
            startedAt: new Date(),
            completedAt: data.currentStage === 'COMPLETED' ? new Date() : null,
            notes: data.stageNote || `Advanced from ${existing.currentStage} to ${data.currentStage}`,
            updatedById: req.user.id,
          },
        });
      }

      if (existing.manufacturingRequestId) {
        if (data.currentStage === 'QUALITY_INSPECTION') {
          await tx.manufacturingRequest.update({
            where: { id: existing.manufacturingRequestId },
            data: { status: 'QUALITY_CHECK' },
          });
        } else if (nextStatus === 'COMPLETED') {
          await tx.manufacturingRequest.update({
            where: { id: existing.manufacturingRequestId },
            data: { status: 'COMPLETED' },
          });
        }
      }

      if (nextStatus === 'DELAYED') {
        await createNotification({
          type: 'PRODUCTION_DELAY',
          severity: 'WARNING',
          title: `Production Delayed: ${existing.productionNumber}`,
          message: `Production order for ${existing.productName} is marked DELAYED at stage ${po.currentStage}.`,
          entityType: 'ProductionOrder',
          entityId: id,
          dedupKey: `PROD_DELAY:${id}`,
          targetRole: 'PRODUCTION_MANAGER',
          tx,
        });
      }

      return po;
    });

    res.json({ productionOrder: updated });
  })
);

// POST /api/production/:id/materials
router.post(
  '/:id/materials',
  authenticate,
  requirePermission('production:write'),
  asyncHandler(async (req, res) => {
    const productionOrderId = Number(req.params.id);
    const data = materialSchema.parse(req.body);

    const material = await prisma.materialRecord.create({
      data: {
        productionOrderId,
        materialName: data.materialName,
        unit: data.unit,
        requiredQty: data.requiredQty,
        consumedQty: data.consumedQty,
        unitCost: data.unitCost ?? null,
        supplier: data.supplier || null,
        notes: data.notes || null,
      },
    });

    res.status(201).json({
      material: {
        ...material,
        requiredQty: Number(material.requiredQty),
        consumedQty: Number(material.consumedQty),
        unitCost: material.unitCost ? Number(material.unitCost) : null,
      },
    });
  })
);

// PATCH /api/production/materials/:materialId
router.patch(
  '/materials/:materialId',
  authenticate,
  requirePermission('production:write'),
  asyncHandler(async (req, res) => {
    const materialId = Number(req.params.materialId);
    const schema = z.object({
      consumedQty: z.coerce.number().nonnegative().optional(),
      unitCost: z.coerce.number().nonnegative().optional().nullable(),
      notes: z.string().trim().max(500).optional().nullable(),
    });
    const data = schema.parse(req.body);

    const material = await prisma.materialRecord.update({
      where: { id: materialId },
      data,
    });

    res.json({
      material: {
        ...material,
        requiredQty: Number(material.requiredQty),
        consumedQty: Number(material.consumedQty),
        unitCost: material.unitCost ? Number(material.unitCost) : null,
      },
    });
  })
);

export default router;
