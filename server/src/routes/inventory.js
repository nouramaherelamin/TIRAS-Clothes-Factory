import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import {
  enrichInventory,
  recordStockMovement,
  syncStockNotifications,
} from '../services/inventoryService.js';
import { logAudit } from '../services/auditService.js';

const router = express.Router();

const movementSchema = z.object({
  type: z.enum(['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT']),
  quantity: z.coerce.number().int(),
  reason: z.string().trim().min(2, 'Reason is required').max(300),
});

const updateInventoryMetaSchema = z.object({
  warehouseId: z.coerce.number().int().positive().optional(),
  locationCode: z.string().trim().min(1).max(40).optional(),
  minStockLevel: z.coerce.number().int().nonnegative().optional(),
  maxStockLevel: z.coerce.number().int().positive().optional(),
  costPrice: z.coerce.number().nonnegative().optional(),
  sellingPrice: z.coerce.number().positive().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ARCHIVED']).optional(),
});

// GET /api/inventory/warehouses
router.get(
  '/warehouses',
  authenticate,
  requirePermission('inventory:read'),
  asyncHandler(async (_req, res) => {
    const warehouses = await prisma.warehouse.findMany({
      where: { isActive: true },
      include: { _count: { select: { inventories: true } } },
      orderBy: { id: 'asc' },
    });
    res.json({ warehouses });
  })
);

// GET /api/inventory (List with search, category, status, low/out/overstock filters)
router.get(
  '/',
  authenticate,
  requirePermission('inventory:read'),
  asyncHandler(async (req, res) => {
    const { search, category, stockStatus, warehouseId } = req.query;

    const where = {};
    if (warehouseId) where.warehouseId = Number(warehouseId);

    const records = await prisma.inventory.findMany({
      where,
      include: {
        warehouse: true,
        variant: {
          include: {
            product: {
              include: { category: true },
            },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    let items = records.map((rec) => {
      const enriched = enrichInventory(rec);
      return {
        ...enriched,
        sku: rec.variant.sku,
        size: rec.variant.size,
        color: rec.variant.color,
        material: rec.variant.material || rec.variant.product.material,
        costPrice: Number(rec.variant.costPrice),
        sellingPrice: Number(rec.variant.sellingPrice),
        variantStatus: rec.variant.status,
        productId: rec.variant.productId,
        productName: rec.variant.product.name,
        productStatus: rec.variant.product.status,
        productImage: rec.variant.product.imageUrl,
        categoryName: rec.variant.product.category.name,
        warehouseName: rec.warehouse.name,
      };
    });

    if (category && category !== 'All') {
      const cat = String(category).toLowerCase();
      items = items.filter((i) => i.categoryName.toLowerCase() === cat);
    }

    if (stockStatus && stockStatus !== 'ALL') {
      items = items.filter((i) => i.stockStatus === stockStatus);
    }

    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      items = items.filter(
        (i) =>
          i.sku.toLowerCase().includes(q) ||
          i.productName.toLowerCase().includes(q) ||
          i.color.toLowerCase().includes(q) ||
          i.size.toLowerCase().includes(q) ||
          i.locationCode.toLowerCase().includes(q)
      );
    }

    const summary = {
      totalSkus: items.length,
      totalCurrentStock: items.reduce((s, i) => s + i.currentStock, 0),
      totalReservedStock: items.reduce((s, i) => s + i.reservedStock, 0),
      totalAvailableStock: items.reduce((s, i) => s + i.availableStock, 0),
      lowStockCount: items.filter((i) => i.stockStatus === 'LOW_STOCK').length,
      outOfStockCount: items.filter((i) => i.stockStatus === 'OUT_OF_STOCK').length,
      overstockCount: items.filter((i) => i.stockStatus === 'OVERSTOCK').length,
      totalInventoryValue: items.reduce((s, i) => s + i.currentStock * i.costPrice, 0),
    };

    res.json({ items, summary });
  })
);

// GET /api/inventory/transactions
router.get(
  '/transactions',
  authenticate,
  requirePermission('inventory:read'),
  asyncHandler(async (req, res) => {
    const { variantId, type, limit = 100 } = req.query;
    const where = {};
    if (variantId) where.variantId = Number(variantId);
    if (type && type !== 'ALL') where.type = String(type);

    const transactions = await prisma.inventoryTransaction.findMany({
      where,
      include: {
        variant: {
          include: { product: { select: { name: true } } },
        },
        performedBy: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(500, Number(limit) || 100),
    });

    res.json({ transactions });
  })
);

// POST /api/inventory/:id/movements (STOCK_IN, STOCK_OUT, ADJUSTMENT)
router.post(
  '/:id/movements',
  authenticate,
  requirePermission('inventory:write'),
  asyncHandler(async (req, res) => {
    const inventoryId = Number(req.params.id);
    const data = movementSchema.parse(req.body);

    const result = await recordStockMovement({
      inventoryId,
      type: data.type,
      quantity: data.quantity,
      reason: data.reason,
      performedById: req.user.id,
    });

    await logAudit({
      userId: req.user.id,
      action: `INVENTORY_${data.type}`,
      entityType: 'Inventory',
      entityId: inventoryId,
      details: data,
      ipAddress: req.ip,
    });

    res.status(201).json(result);
  })
);

// PATCH /api/inventory/:id (Update thresholds, warehouse location, variant pricing/status)
router.patch(
  '/:id',
  authenticate,
  requirePermission('inventory:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = updateInventoryMetaSchema.parse(req.body);

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.inventory.findUnique({
        where: { id },
        include: { variant: { include: { product: { select: { name: true } } } } },
      });
      if (!existing) throw new AppError('Inventory record not found.', 404);

      if (
        data.minStockLevel !== undefined &&
        data.maxStockLevel !== undefined &&
        data.maxStockLevel <= data.minStockLevel
      ) {
        throw new AppError('Maximum stock level must be greater than minimum stock level.', 400);
      }

      const inv = await tx.inventory.update({
        where: { id },
        data: {
          ...(data.warehouseId !== undefined ? { warehouseId: data.warehouseId } : {}),
          ...(data.locationCode !== undefined ? { locationCode: data.locationCode } : {}),
          ...(data.minStockLevel !== undefined ? { minStockLevel: data.minStockLevel } : {}),
          ...(data.maxStockLevel !== undefined ? { maxStockLevel: data.maxStockLevel } : {}),
        },
        include: { warehouse: true, variant: { include: { product: true } } },
      });

      if (
        data.costPrice !== undefined ||
        data.sellingPrice !== undefined ||
        data.status !== undefined
      ) {
        await tx.productVariant.update({
          where: { id: existing.variantId },
          data: {
            ...(data.costPrice !== undefined ? { costPrice: data.costPrice } : {}),
            ...(data.sellingPrice !== undefined ? { sellingPrice: data.sellingPrice } : {}),
            ...(data.status !== undefined ? { status: data.status } : {}),
          },
        });
      }

      await syncStockNotifications(tx, inv, {
        productName: existing.variant.product.name,
        sku: existing.variant.sku,
        size: existing.variant.size,
        color: existing.variant.color,
      });

      return inv;
    });

    await logAudit({
      userId: req.user.id,
      action: 'INVENTORY_META_UPDATE',
      entityType: 'Inventory',
      entityId: id,
      details: data,
      ipAddress: req.ip,
    });

    res.json({ inventory: enrichInventory(updated) });
  })
);

export default router;
