import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { createImageUploader } from '../middleware/upload.js';
import { saveUploadedImage } from '../services/storageService.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { createNotification } from '../services/notificationService.js';
import { logAudit } from '../services/auditService.js';
import { generateCode } from '../utils/codes.js';

const router = express.Router();
const mfgUpload = createImageUploader('manufacturing');

const createRequestSchema = z.object({
  productType: z.string().trim().min(2).max(120),
  designDescription: z.string().trim().min(10).max(4000),
  fabricPreference: z.string().trim().max(200).optional().nullable(),
  sizes: z.string().trim().min(1).max(200),
  colors: z.string().trim().min(1).max(200),
  requestedQuantity: z.coerce.number().int().positive('Requested quantity must be positive'),
  specifications: z.string().trim().max(2000).optional().nullable(),
  preferredDeliveryDate: z.string().optional().nullable(),
  customerNotes: z.string().trim().max(1000).optional().nullable(),
});

const quotationSchema = z.object({
  unitCost: z.coerce.number().positive(),
  estimatedDays: z.coerce.number().int().positive(),
  estimatedCompletionDate: z.string().optional().nullable(),
  breakdownNotes: z.string().trim().max(2000).optional().nullable(),
  validUntil: z.string().optional().nullable(),
});

const statusUpdateSchema = z.object({
  status: z.enum([
    'SUBMITTED',
    'UNDER_REVIEW',
    'QUOTATION_SENT',
    'AWAITING_CUSTOMER_APPROVAL',
    'APPROVED',
    'REJECTED',
    'IN_PRODUCTION',
    'QUALITY_CHECK',
    'COMPLETED',
    'DELIVERED',
    'CANCELLED',
  ]),
  adminNotes: z.string().trim().max(2000).optional().nullable(),
});

// POST /api/manufacturing (Customer submits custom manufacturing request with optional reference images)
router.post(
  '/',
  authenticate,
  mfgUpload.array('referenceImages', 6),
  asyncHandler(async (req, res) => {
    const data = createRequestSchema.parse(req.body);
    const requestNumber = generateCode('Z7-MFG');

    const images = [];
    for (const f of req.files || []) {
      const saved = await saveUploadedImage({
        buffer: f.buffer,
        mimeType: f.mimetype,
        subfolder: 'manufacturing',
      });
      images.push({
        url: saved.url,
        originalName: f.originalname,
      });
    }

    const request = await prisma.manufacturingRequest.create({
      data: {
        requestNumber,
        customerId: req.user.id,
        productType: data.productType,
        designDescription: data.designDescription,
        fabricPreference: data.fabricPreference || null,
        sizes: data.sizes,
        colors: data.colors,
        requestedQuantity: data.requestedQuantity,
        specifications: data.specifications || null,
        preferredDeliveryDate: data.preferredDeliveryDate
          ? new Date(data.preferredDeliveryDate)
          : null,
        customerNotes: data.customerNotes || null,
        status: 'SUBMITTED',
        referenceImages: images.length > 0 ? { create: images } : undefined,
      },
      include: {
        referenceImages: true,
        quotations: true,
      },
    });

    await createNotification({
      type: 'NEW_MANUFACTURING_REQUEST',
      severity: 'INFO',
      title: `New Manufacturing Request ${requestNumber}`,
      message: `${req.user.fullName} requested custom manufacturing for ${data.requestedQuantity} × ${data.productType}.`,
      entityType: 'ManufacturingRequest',
      entityId: request.id,
      targetRole: 'PRODUCTION_MANAGER',
    });

    await logAudit({
      userId: req.user.id,
      action: 'MFG_REQUEST_CREATE',
      entityType: 'ManufacturingRequest',
      entityId: request.id,
      details: { requestNumber, productType: data.productType, qty: data.requestedQuantity },
      ipAddress: req.ip,
    });

    res.status(201).json({ request });
  })
);

// GET /api/manufacturing/my (Customer's own requests)
router.get(
  '/my',
  authenticate,
  asyncHandler(async (req, res) => {
    const requests = await prisma.manufacturingRequest.findMany({
      where: { customerId: req.user.id },
      include: {
        referenceImages: true,
        quotations: { orderBy: { version: 'desc' } },
        productionOrders: {
          select: {
            id: true,
            productionNumber: true,
            currentStage: true,
            status: true,
            completedQuantity: true,
            targetQuantity: true,
            plannedEndDate: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ requests });
  })
);

// GET /api/manufacturing (Admin list all requests)
router.get(
  '/',
  authenticate,
  requirePermission('manufacturing:read'),
  asyncHandler(async (req, res) => {
    const { status, search } = req.query;
    const where = {};
    if (status && status !== 'ALL') where.status = String(status);
    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { requestNumber: { contains: q, mode: 'insensitive' } },
        { productType: { contains: q, mode: 'insensitive' } },
        { customer: { fullName: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const requests = await prisma.manufacturingRequest.findMany({
      where,
      include: {
        customer: { select: { id: true, fullName: true, email: true, phone: true } },
        referenceImages: true,
        quotations: { orderBy: { version: 'desc' } },
        productionOrders: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ requests });
  })
);

// PATCH /api/manufacturing/:id/status (Admin updates status / notes)
router.patch(
  '/:id/status',
  authenticate,
  requirePermission('manufacturing:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = statusUpdateSchema.parse(req.body);

    const request = await prisma.manufacturingRequest.update({
      where: { id },
      data: {
        status: data.status,
        ...(data.adminNotes !== undefined ? { adminNotes: data.adminNotes } : {}),
      },
      include: {
        customer: { select: { id: true, fullName: true, email: true } },
        referenceImages: true,
        quotations: { orderBy: { version: 'desc' } },
      },
    });

    await createNotification({
      type: 'MANUFACTURING_STATUS',
      severity: 'INFO',
      title: `Request ${request.requestNumber} Updated`,
      message: `Your custom manufacturing request is now ${data.status.replace(/_/g, ' ')}.`,
      entityType: 'ManufacturingRequest',
      entityId: request.id,
      recipientId: request.customerId,
    });

    res.json({ request });
  })
);

// POST /api/manufacturing/:id/quotations (Admin prepares & sends quotation)
router.post(
  '/:id/quotations',
  authenticate,
  requirePermission('manufacturing:write'),
  asyncHandler(async (req, res) => {
    const requestId = Number(req.params.id);
    const data = quotationSchema.parse(req.body);

    const result = await prisma.$transaction(async (tx) => {
      const mfg = await tx.manufacturingRequest.findUnique({
        where: { id: requestId },
        include: { quotations: true },
      });
      if (!mfg) throw new AppError('Manufacturing request not found.', 404);

      const nextVersion = (mfg.quotations.length || 0) + 1;
      const totalEstimatedCost = Number((data.unitCost * mfg.requestedQuantity).toFixed(2));

      const quotation = await tx.manufacturingQuotation.create({
        data: {
          requestId,
          version: nextVersion,
          unitCost: data.unitCost,
          totalEstimatedCost,
          estimatedDays: data.estimatedDays,
          estimatedCompletionDate: data.estimatedCompletionDate
            ? new Date(data.estimatedCompletionDate)
            : null,
          breakdownNotes: data.breakdownNotes || null,
          validUntil: data.validUntil ? new Date(data.validUntil) : null,
          status: 'SENT',
          createdById: req.user.id,
        },
      });

      const updatedRequest = await tx.manufacturingRequest.update({
        where: { id: requestId },
        data: { status: 'AWAITING_CUSTOMER_APPROVAL' },
        include: {
          customer: { select: { id: true, fullName: true, email: true } },
          referenceImages: true,
          quotations: { orderBy: { version: 'desc' } },
        },
      });

      await createNotification({
        type: 'QUOTATION_SENT',
        severity: 'INFO',
        title: `Quotation Ready for ${mfg.requestNumber}`,
        message: `A quotation of $${totalEstimatedCost.toFixed(2)} (${data.estimatedDays} days) is awaiting your approval.`,
        entityType: 'ManufacturingRequest',
        entityId: requestId,
        recipientId: mfg.customerId,
        tx,
      });

      return { quotation, request: updatedRequest };
    });

    res.status(201).json(result);
  })
);

// POST /api/manufacturing/:id/quotations/:quotationId/respond (Customer accepts or rejects quotation)
router.post(
  '/:id/quotations/:quotationId/respond',
  authenticate,
  asyncHandler(async (req, res) => {
    const requestId = Number(req.params.id);
    const quotationId = Number(req.params.quotationId);
    const schema = z.object({
      action: z.enum(['ACCEPT', 'REJECT']),
      comment: z.string().trim().max(1000).optional().nullable(),
    });
    const data = schema.parse(req.body);

    const result = await prisma.$transaction(async (tx) => {
      const mfg = await tx.manufacturingRequest.findUnique({ where: { id: requestId } });
      if (!mfg) throw new AppError('Manufacturing request not found.', 404);
      if (mfg.customerId !== req.user.id && req.user.role.code === 'CUSTOMER') {
        throw new AppError('Not authorized to respond to this quotation.', 403);
      }

      const quotation = await tx.manufacturingQuotation.update({
        where: { id: quotationId },
        data: {
          status: data.action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED',
          respondedAt: new Date(),
          customerComment: data.comment || null,
        },
      });

      const newReqStatus = data.action === 'ACCEPT' ? 'APPROVED' : 'REJECTED';
      const updatedRequest = await tx.manufacturingRequest.update({
        where: { id: requestId },
        data: { status: newReqStatus },
        include: {
          referenceImages: true,
          quotations: { orderBy: { version: 'desc' } },
        },
      });

      await createNotification({
        type: 'QUOTATION_RESPONSE',
        severity: data.action === 'ACCEPT' ? 'INFO' : 'WARNING',
        title: `Quotation ${data.action === 'ACCEPT' ? 'Approved' : 'Rejected'} (${mfg.requestNumber})`,
        message: `${req.user.fullName} ${data.action === 'ACCEPT' ? 'accepted' : 'rejected'} Quotation v${quotation.version}.`,
        entityType: 'ManufacturingRequest',
        entityId: requestId,
        targetRole: 'PRODUCTION_MANAGER',
        tx,
      });

      return { quotation, request: updatedRequest };
    });

    res.json(result);
  })
);

// POST /api/manufacturing/:id/convert-to-production (Admin converts APPROVED request into ProductionOrder)
router.post(
  '/:id/convert-to-production',
  authenticate,
  requirePermission('production:write'),
  asyncHandler(async (req, res) => {
    const requestId = Number(req.params.id);
    const schema = z.object({
      plannedEndDate: z.string().optional().nullable(),
      priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).default('NORMAL'),
      notes: z.string().trim().max(2000).optional().nullable(),
    });
    const data = schema.parse(req.body || {});

    const productionOrder = await prisma.$transaction(async (tx) => {
      const mfg = await tx.manufacturingRequest.findUnique({
        where: { id: requestId },
        include: { quotations: { where: { status: 'ACCEPTED' }, orderBy: { version: 'desc' } } },
      });
      if (!mfg) throw new AppError('Manufacturing request not found.', 404);
      if (mfg.status !== 'APPROVED') {
        throw new AppError('Only APPROVED manufacturing requests can be converted into production orders.', 400);
      }

      const acceptedQuote = mfg.quotations[0];
      const productionNumber = generateCode('Z7-PRD');

      const prod = await tx.productionOrder.create({
        data: {
          productionNumber,
          manufacturingRequestId: mfg.id,
          productName: `${mfg.productType} (${mfg.requestNumber})`,
          targetQuantity: mfg.requestedQuantity,
          completedQuantity: 0,
          currentStage: 'PLANNING',
          priority: data.priority,
          status: 'IN_PROGRESS',
          startDate: new Date(),
          plannedEndDate: data.plannedEndDate
            ? new Date(data.plannedEndDate)
            : acceptedQuote?.estimatedCompletionDate || mfg.preferredDeliveryDate || null,
          estimatedCost: acceptedQuote?.totalEstimatedCost || null,
          notes: data.notes || mfg.specifications || null,
          assignedToId: req.user.id,
          stageLogs: {
            create: {
              stage: 'PLANNING',
              status: 'IN_PROGRESS',
              startedAt: new Date(),
              notes: `Created from approved manufacturing request ${mfg.requestNumber}`,
              updatedById: req.user.id,
            },
          },
        },
        include: { stageLogs: true, materials: true },
      });

      await tx.manufacturingRequest.update({
        where: { id: mfg.id },
        data: { status: 'IN_PRODUCTION' },
      });

      await createNotification({
        type: 'PRODUCTION_STARTED',
        severity: 'INFO',
        title: `Production Started (${mfg.requestNumber})`,
        message: `Your custom order has entered production as ${productionNumber}.`,
        entityType: 'ProductionOrder',
        entityId: prod.id,
        recipientId: mfg.customerId,
        tx,
      });

      return prod;
    });

    res.status(201).json({ productionOrder });
  })
);

export default router;
