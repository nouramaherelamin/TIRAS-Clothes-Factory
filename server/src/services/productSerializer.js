import { z } from 'zod';
import { enrichInventory } from './inventoryService.js';

export const variantCreateSchema = z.object({
  sku: z.string().trim().min(2).max(64).toUpperCase(),
  size: z.string().trim().min(1).max(32),
  color: z.string().trim().min(1).max(48),
  material: z.string().trim().max(120).optional().nullable(),
  costPrice: z.coerce.number().nonnegative(),
  sellingPrice: z.coerce.number().positive(),
  initialStock: z.coerce.number().int().nonnegative().default(0),
  minStockLevel: z.coerce.number().int().nonnegative().default(10),
  maxStockLevel: z.coerce.number().int().positive().default(200),
  warehouseId: z.coerce.number().int().positive().optional(),
  locationCode: z.string().trim().max(40).optional(),
});

export const productCreateSchema = z.object({
  name: z.string().trim().min(2).max(160),
  skuPrefix: z.string().trim().min(2).max(32).toUpperCase(),
  description: z.string().trim().min(5).max(4000),
  categoryId: z.coerce.number().int().positive(),
  material: z.string().trim().max(160).optional().nullable(),
  baseCostPrice: z.coerce.number().nonnegative(),
  baseSellingPrice: z.coerce.number().positive(),
  status: z.enum(['ACTIVE', 'DRAFT', 'ARCHIVED']).optional(),
  featured: z.boolean().optional(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  specifications: z.record(z.any()).optional().nullable(),
  variants: z.array(variantCreateSchema).optional(),
});

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional().nullable(),
  sortOrder: z.coerce.number().int().optional(),
});

export function formatProduct(p) {
  const variants = (p.variants || []).map((v) => ({
    ...v,
    costPrice: Number(v.costPrice),
    sellingPrice: Number(v.sellingPrice),
    inventory: v.inventory ? enrichInventory(v.inventory) : null,
  }));

  const totalCurrentStock = variants.reduce((s, v) => s + (v.inventory?.currentStock || 0), 0);
  const totalReservedStock = variants.reduce((s, v) => s + (v.inventory?.reservedStock || 0), 0);
  const totalAvailableStock = variants.reduce((s, v) => s + (v.inventory?.availableStock || 0), 0);

  const sizes = [...new Set(variants.filter((v) => v.status === 'ACTIVE').map((v) => v.size))];
  const colors = [...new Set(variants.filter((v) => v.status === 'ACTIVE').map((v) => v.color))];

  return {
    ...p,
    baseCostPrice: Number(p.baseCostPrice),
    baseSellingPrice: Number(p.baseSellingPrice),
    categoryName: p.category?.name || '',
    variants,
    sizes,
    colors,
    totalCurrentStock,
    totalReservedStock,
    totalAvailableStock,
    inStock: totalAvailableStock > 0,
  };
}
