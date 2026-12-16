import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, optionalAuth, requirePermission } from '../middleware/auth.js';
import { createImageUploader } from '../middleware/upload.js';
import { saveUploadedImage } from '../services/storageService.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { logAudit } from '../services/auditService.js';
import {
  categoryCreateSchema,
  formatProduct,
  productCreateSchema,
  variantCreateSchema,
} from '../services/productSerializer.js';
import { slugify } from '../utils/codes.js';

const router = express.Router();
const productUpload = createImageUploader('products');

// GET /api/products/categories
router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      include: { _count: { select: { products: true } } },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    res.json({ categories });
  })
);

// POST /api/products/categories
router.post(
  '/categories',
  authenticate,
  requirePermission('products:write'),
  asyncHandler(async (req, res) => {
    const data = categoryCreateSchema.parse(req.body);
    const category = await prisma.category.create({
      data: {
        name: data.name,
        slug: slugify(data.name),
        description: data.description || null,
        sortOrder: data.sortOrder ?? 0,
      },
    });
    res.status(201).json({ category });
  })
);

// GET /api/products (Public catalog + Admin list with filtering)
router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const {
      category,
      search,
      size,
      color,
      minPrice,
      maxPrice,
      inStock,
      featured,
      status,
      includeArchived,
    } = req.query;

    const isStaff = req.user && req.user.role.code !== 'CUSTOMER';
    const where = {};

    if (!isStaff) {
      where.status = 'ACTIVE';
    } else if (status) {
      where.status = String(status);
    } else if (includeArchived !== 'true') {
      where.status = { not: 'ARCHIVED' };
    }

    if (category && category !== 'All') {
      where.category = {
        OR: [
          { name: { equals: String(category), mode: 'insensitive' } },
          { slug: { equals: String(category), mode: 'insensitive' } },
        ],
      };
    }

    if (featured === 'true') {
      where.featured = true;
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { skuPrefix: { contains: q, mode: 'insensitive' } },
        { material: { contains: q, mode: 'insensitive' } },
        { category: { name: { contains: q, mode: 'insensitive' } } },
      ];
    }

    if (minPrice !== undefined && minPrice !== '') {
      where.baseSellingPrice = {
        ...(where.baseSellingPrice || {}),
        gte: Number(minPrice),
      };
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      where.baseSellingPrice = {
        ...(where.baseSellingPrice || {}),
        lte: Number(maxPrice),
      };
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        variants: {
          where: isStaff ? undefined : { status: 'ACTIVE' },
          include: {
            inventory: { include: { warehouse: true } },
          },
          orderBy: [{ size: 'asc' }, { color: 'asc' }],
        },
      },
      orderBy: [{ featured: 'desc' }, { id: 'asc' }],
    });

    let formatted = products.map(formatProduct);

    if (size) {
      const s = String(size).toLowerCase();
      formatted = formatted.filter((p) =>
        p.variants.some((v) => v.size.toLowerCase() === s)
      );
    }
    if (color) {
      const c = String(color).toLowerCase();
      formatted = formatted.filter((p) =>
        p.variants.some((v) => v.color.toLowerCase().includes(c))
      );
    }
    if (inStock === 'true') {
      formatted = formatted.filter((p) => p.totalAvailableStock > 0);
    }

    res.json({ products: formatted });
  })
);

// GET /api/products/:id
router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      throw new AppError('Invalid product ID.', 400);
    }

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        variants: {
          include: {
            inventory: { include: { warehouse: true } },
          },
          orderBy: [{ size: 'asc' }, { color: 'asc' }],
        },
      },
    });

    if (!product) throw new AppError('Product not found.', 404);
    res.json({ product: formatProduct(product) });
  })
);

// POST /api/products (Create product + optional initial variants & inventory)
router.post(
  '/',
  authenticate,
  requirePermission('products:write'),
  asyncHandler(async (req, res) => {
    const data = productCreateSchema.parse(req.body);
    const defaultWarehouse = await prisma.warehouse.findFirst({ where: { isActive: true } });
    if (!defaultWarehouse) {
      throw new AppError('No active warehouse found. Please create a warehouse first.', 400);
    }

    const slug = `${slugify(data.name)}-${data.skuPrefix.toLowerCase()}`;

    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          name: data.name,
          skuPrefix: data.skuPrefix,
          slug,
          description: data.description,
          categoryId: data.categoryId,
          material: data.material || null,
          baseCostPrice: data.baseCostPrice,
          baseSellingPrice: data.baseSellingPrice,
          status: data.status || 'ACTIVE',
          featured: Boolean(data.featured),
          imageUrl: data.imageUrl || null,
          specifications: data.specifications || undefined,
        },
      });

      if (data.imageUrl) {
        await tx.productImage.create({
          data: {
            productId: product.id,
            url: data.imageUrl,
            altText: data.name,
            isPrimary: true,
          },
        });
      }

      const variantsToCreate =
        data.variants && data.variants.length > 0
          ? data.variants
          : [
              {
                sku: `${data.skuPrefix}-M-STD`,
                size: 'M',
                color: 'Standard',
                material: data.material || null,
                costPrice: data.baseCostPrice,
                sellingPrice: data.baseSellingPrice,
                initialStock: 0,
                minStockLevel: 10,
                maxStockLevel: 200,
              },
            ];

      for (const v of variantsToCreate) {
        const variant = await tx.productVariant.create({
          data: {
            productId: product.id,
            sku: v.sku,
            size: v.size,
            color: v.color,
            material: v.material || data.material || null,
            costPrice: v.costPrice,
            sellingPrice: v.sellingPrice,
          },
        });

        const inv = await tx.inventory.create({
          data: {
            variantId: variant.id,
            warehouseId: v.warehouseId || defaultWarehouse.id,
            locationCode: v.locationCode || 'A-01',
            currentStock: v.initialStock || 0,
            reservedStock: 0,
            minStockLevel: v.minStockLevel ?? 10,
            maxStockLevel: v.maxStockLevel ?? 200,
          },
        });

        if (v.initialStock > 0) {
          await tx.inventoryTransaction.create({
            data: {
              inventoryId: inv.id,
              variantId: variant.id,
              type: 'STOCK_IN',
              quantityDelta: v.initialStock,
              previousStock: 0,
              newStock: v.initialStock,
              previousReserved: 0,
              newReserved: 0,
              referenceType: 'PRODUCT_INIT',
              referenceId: String(product.id),
              reason: 'Initial stock on product creation',
              performedById: req.user.id,
            },
          });
        }
      }

      return tx.product.findUnique({
        where: { id: product.id },
        include: {
          category: true,
          images: true,
          variants: { include: { inventory: { include: { warehouse: true } } } },
        },
      });
    });

    await logAudit({
      userId: req.user.id,
      action: 'PRODUCT_CREATE',
      entityType: 'Product',
      entityId: created.id,
      details: { name: created.name, skuPrefix: created.skuPrefix },
      ipAddress: req.ip,
    });

    res.status(201).json({ product: formatProduct(created) });
  })
);

// PATCH /api/products/:id
router.patch(
  '/:id',
  authenticate,
  requirePermission('products:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const schema = z.object({
      name: z.string().trim().min(2).max(160).optional(),
      description: z.string().trim().min(5).max(4000).optional(),
      categoryId: z.coerce.number().int().positive().optional(),
      material: z.string().trim().max(160).optional().nullable(),
      baseCostPrice: z.coerce.number().nonnegative().optional(),
      baseSellingPrice: z.coerce.number().positive().optional(),
      status: z.enum(['ACTIVE', 'DRAFT', 'ARCHIVED']).optional(),
      featured: z.boolean().optional(),
      imageUrl: z.string().trim().max(500).optional().nullable(),
      specifications: z.record(z.any()).optional().nullable(),
    });
    const data = schema.parse(req.body);

    const updated = await prisma.product.update({
      where: { id },
      data,
      include: {
        category: true,
        images: true,
        variants: { include: { inventory: { include: { warehouse: true } } } },
      },
    });

    await logAudit({
      userId: req.user.id,
      action: 'PRODUCT_UPDATE',
      entityType: 'Product',
      entityId: id,
      details: data,
      ipAddress: req.ip,
    });

    res.json({ product: formatProduct(updated) });
  })
);

// DELETE /api/products/:id (Safe archive)
router.delete(
  '/:id',
  authenticate,
  requirePermission('products:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const archived = await prisma.product.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    });
    await logAudit({
      userId: req.user.id,
      action: 'PRODUCT_ARCHIVE',
      entityType: 'Product',
      entityId: id,
      ipAddress: req.ip,
    });
    res.json({ success: true, product: archived });
  })
);

// POST /api/products/:id/variants
router.post(
  '/:id/variants',
  authenticate,
  requirePermission('products:write'),
  asyncHandler(async (req, res) => {
    const productId = Number(req.params.id);
    const data = variantCreateSchema.parse(req.body);
    const defaultWarehouse = await prisma.warehouse.findFirst({ where: { isActive: true } });
    if (!defaultWarehouse) throw new AppError('No active warehouse found.', 400);

    const variant = await prisma.$transaction(async (tx) => {
      const created = await tx.productVariant.create({
        data: {
          productId,
          sku: data.sku,
          size: data.size,
          color: data.color,
          material: data.material || null,
          costPrice: data.costPrice,
          sellingPrice: data.sellingPrice,
        },
      });
      const inv = await tx.inventory.create({
        data: {
          variantId: created.id,
          warehouseId: data.warehouseId || defaultWarehouse.id,
          locationCode: data.locationCode || 'A-01',
          currentStock: data.initialStock,
          reservedStock: 0,
          minStockLevel: data.minStockLevel,
          maxStockLevel: data.maxStockLevel,
        },
      });
      if (data.initialStock > 0) {
        await tx.inventoryTransaction.create({
          data: {
            inventoryId: inv.id,
            variantId: created.id,
            type: 'STOCK_IN',
            quantityDelta: data.initialStock,
            previousStock: 0,
            newStock: data.initialStock,
            previousReserved: 0,
            newReserved: 0,
            referenceType: 'VARIANT_INIT',
            referenceId: String(created.id),
            reason: 'Initial stock on variant creation',
            performedById: req.user.id,
          },
        });
      }
      return tx.productVariant.findUnique({
        where: { id: created.id },
        include: { inventory: { include: { warehouse: true } } },
      });
    });

    res.status(201).json({
      variant: {
        ...variant,
        costPrice: Number(variant.costPrice),
        sellingPrice: Number(variant.sellingPrice),
        inventory: variant.inventory ? enrichInventory(variant.inventory) : null,
      },
    });
  })
);

// POST /api/products/:id/images (Multipart image upload)
router.post(
  '/:id/images',
  authenticate,
  requirePermission('products:write'),
  productUpload.array('images', 6),
  asyncHandler(async (req, res) => {
    const productId = Number(req.params.id);
    if (!req.files || req.files.length === 0) {
      throw new AppError('At least one image file is required.', 400);
    }

    const existingCount = await prisma.productImage.count({ where: { productId } });
    const createdImages = [];

    for (let i = 0; i < req.files.length; i++) {
      const saved = await saveUploadedImage({
        buffer: req.files[i].buffer,
        mimeType: req.files[i].mimetype,
        subfolder: 'products',
      });
      const img = await prisma.productImage.create({
        data: {
          productId,
          url: saved.url,
          altText: req.body.altText || req.files[i].originalname,
          sortOrder: existingCount + i,
          isPrimary: existingCount === 0 && i === 0,
        },
      });
      createdImages.push(img);
    }

    if (existingCount === 0 && createdImages[0]) {
      await prisma.product.update({
        where: { id: productId },
        data: { imageUrl: createdImages[0].url },
      });
    }

    res.status(201).json({ images: createdImages });
  })
);

export default router;
