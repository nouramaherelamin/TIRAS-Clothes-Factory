import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { createNotification, resolveNotificationByKey } from './notificationService.js';

export function computeAvailableStock(inv) {
  if (!inv) return 0;
  return Math.max(0, inv.currentStock - inv.reservedStock);
}

export function enrichInventory(inv) {
  const availableStock = inv.currentStock - inv.reservedStock;
  let stockStatus = 'IN_STOCK';
  if (availableStock <= 0) {
    stockStatus = 'OUT_OF_STOCK';
  } else if (availableStock <= inv.minStockLevel) {
    stockStatus = 'LOW_STOCK';
  } else if (inv.currentStock > inv.maxStockLevel) {
    stockStatus = 'OVERSTOCK';
  }
  return {
    ...inv,
    availableStock,
    stockStatus,
  };
}

/**
 * Evaluate stock thresholds and create or resolve deduplicated alerts.
 */
export async function syncStockNotifications(tx, inventory, variantInfo) {
  const available = inventory.currentStock - inventory.reservedStock;
  const label = variantInfo
    ? `${variantInfo.productName} (${variantInfo.sku} — ${variantInfo.size}/${variantInfo.color})`
    : `Variant #${inventory.variantId}`;

  const outKey = `OUT_OF_STOCK:${inventory.variantId}`;
  const lowKey = `LOW_STOCK:${inventory.variantId}`;

  if (available <= 0) {
    await resolveNotificationByKey(lowKey, tx);
    await createNotification({
      type: 'OUT_OF_STOCK',
      severity: 'CRITICAL',
      title: 'Out of Stock Alert',
      message: `${label} has 0 available units (Current: ${inventory.currentStock}, Reserved: ${inventory.reservedStock}).`,
      entityType: 'Inventory',
      entityId: inventory.id,
      dedupKey: outKey,
      targetRole: 'INVENTORY_MANAGER',
      tx,
    });
  } else if (available <= inventory.minStockLevel) {
    await resolveNotificationByKey(outKey, tx);
    await createNotification({
      type: 'LOW_STOCK',
      severity: 'WARNING',
      title: 'Low Stock Alert',
      message: `${label} is below minimum stock level (${available} available vs min ${inventory.minStockLevel}).`,
      entityType: 'Inventory',
      entityId: inventory.id,
      dedupKey: lowKey,
      targetRole: 'INVENTORY_MANAGER',
      tx,
    });
  } else {
    await resolveNotificationByKey(outKey, tx);
    await resolveNotificationByKey(lowKey, tx);
  }
}

/**
 * Execute a stock movement (STOCK_IN, STOCK_OUT, ADJUSTMENT) inside a transaction.
 */
export async function recordStockMovement({
  inventoryId,
  type,
  quantity,
  reason,
  performedById,
  referenceType = 'MANUAL',
  referenceId = null,
}) {
  if (!Number.isInteger(quantity)) {
    throw new AppError('Quantity must be an integer.', 400);
  }
  if ((type === 'STOCK_IN' || type === 'STOCK_OUT') && quantity <= 0) {
    throw new AppError('Quantity must be greater than zero.', 400);
  }
  if (type === 'ADJUSTMENT' && quantity === 0) {
    throw new AppError('Adjustment quantity cannot be zero.', 400);
  }

  return prisma.$transaction(async (tx) => {
    // Acquire row-level lock on inventory record to prevent concurrent race conditions
    await tx.$queryRaw`SELECT "id" FROM "Inventory" WHERE "id" = ${inventoryId} FOR UPDATE`;

    const inv = await tx.inventory.findUnique({
      where: { id: inventoryId },
      include: {
        variant: {
          include: { product: { select: { name: true } } },
        },
      },
    });
    if (!inv) throw new AppError('Inventory record not found.', 404);

    let delta = quantity;
    if (type === 'STOCK_OUT') delta = -Math.abs(quantity);
    if (type === 'STOCK_IN') delta = Math.abs(quantity);

    const newStock = inv.currentStock + delta;
    if (newStock < 0) {
      throw new AppError(
        `Insufficient current stock. Current: ${inv.currentStock}, requested deduction: ${Math.abs(delta)}.`,
        400
      );
    }
    if (newStock < inv.reservedStock) {
      throw new AppError(
        `Cannot reduce stock below reserved units (${inv.reservedStock} units currently reserved for orders).`,
        400
      );
    }

    const updated = await tx.inventory.update({
      where: { id: inv.id },
      data: { currentStock: newStock },
      include: {
        warehouse: true,
        variant: {
          include: {
            product: { include: { category: true } },
          },
        },
      },
    });

    const transaction = await tx.inventoryTransaction.create({
      data: {
        inventoryId: inv.id,
        variantId: inv.variantId,
        type,
        quantityDelta: delta,
        previousStock: inv.currentStock,
        newStock,
        previousReserved: inv.reservedStock,
        newReserved: inv.reservedStock,
        referenceType,
        referenceId: referenceId ? String(referenceId) : null,
        reason: reason || `${type.replace('_', ' ')} movement`,
        performedById,
      },
    });

    await syncStockNotifications(tx, updated, {
      productName: inv.variant.product.name,
      sku: inv.variant.sku,
      size: inv.variant.size,
      color: inv.variant.color,
    });

    return { inventory: enrichInventory(updated), transaction };
  });
}

/**
 * Reserve stock for a list of order items inside an existing Prisma transaction.
 * Locks / validates available stock atomically to prevent overselling.
 */
export async function reserveStockForOrder(tx, items, orderNumber, performedById) {
  // Sort by variantId ascending to guarantee deadlock-free lock ordering
  const sortedItems = [...items].sort((a, b) => a.variantId - b.variantId);

  for (const item of sortedItems) {
    // Pessimistic row-level lock prevents concurrent overselling
    await tx.$queryRaw`SELECT "id" FROM "Inventory" WHERE "variantId" = ${item.variantId} FOR UPDATE`;

    const inv = await tx.inventory.findUnique({
      where: { variantId: item.variantId },
      include: {
        variant: { include: { product: { select: { name: true } } } },
      },
    });
    if (!inv) {
      throw new AppError(`Inventory record missing for variant ${item.variantSku || item.variantId}.`, 400);
    }
    const available = inv.currentStock - inv.reservedStock;
    if (available < item.quantity) {
      throw new AppError(
        `Insufficient stock for ${inv.variant.product.name} (${inv.variant.size} / ${inv.variant.color}). Available: ${available}, Requested: ${item.quantity}.`,
        409
      );
    }

    const newReserved = inv.reservedStock + item.quantity;
    const updated = await tx.inventory.update({
      where: { id: inv.id },
      data: { reservedStock: newReserved },
    });

    await tx.inventoryTransaction.create({
      data: {
        inventoryId: inv.id,
        variantId: inv.variantId,
        type: 'RESERVATION',
        quantityDelta: item.quantity,
        previousStock: inv.currentStock,
        newStock: inv.currentStock,
        previousReserved: inv.reservedStock,
        newReserved,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        reason: `Stock reserved for order ${orderNumber}`,
        performedById,
      },
    });

    await syncStockNotifications(tx, updated, {
      productName: inv.variant.product.name,
      sku: inv.variant.sku,
      size: inv.variant.size,
      color: inv.variant.color,
    });
  }
}

/**
 * Release reserved stock when an unfulfilled order is cancelled.
 */
export async function releaseStockForOrder(tx, orderItems, orderNumber, performedById) {
  const sortedItems = [...orderItems].sort((a, b) => a.variantId - b.variantId);
  for (const item of sortedItems) {
    await tx.$queryRaw`SELECT "id" FROM "Inventory" WHERE "variantId" = ${item.variantId} FOR UPDATE`;
    const inv = await tx.inventory.findUnique({
      where: { variantId: item.variantId },
      include: {
        variant: { include: { product: { select: { name: true } } } },
      },
    });
    if (!inv) continue;

    const releaseQty = Math.min(inv.reservedStock, item.quantity);
    if (releaseQty <= 0) continue;

    const newReserved = inv.reservedStock - releaseQty;
    const updated = await tx.inventory.update({
      where: { id: inv.id },
      data: { reservedStock: newReserved },
    });

    await tx.inventoryTransaction.create({
      data: {
        inventoryId: inv.id,
        variantId: inv.variantId,
        type: 'RELEASE',
        quantityDelta: -releaseQty,
        previousStock: inv.currentStock,
        newStock: inv.currentStock,
        previousReserved: inv.reservedStock,
        newReserved,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        reason: `Reserved stock released on cancellation of order ${orderNumber}`,
        performedById,
      },
    });

    await syncStockNotifications(tx, updated, {
      productName: inv.variant.product.name,
      sku: inv.variant.sku,
      size: inv.variant.size,
      color: inv.variant.color,
    });
  }
}

/**
 * Fulfill order: deduct both currentStock and reservedStock when order is shipped/delivered.
 */
export async function fulfillStockForOrder(tx, orderItems, orderNumber, performedById) {
  const sortedItems = [...orderItems].sort((a, b) => a.variantId - b.variantId);
  for (const item of sortedItems) {
    await tx.$queryRaw`SELECT "id" FROM "Inventory" WHERE "variantId" = ${item.variantId} FOR UPDATE`;
    const inv = await tx.inventory.findUnique({
      where: { variantId: item.variantId },
      include: {
        variant: { include: { product: { select: { name: true } } } },
      },
    });
    if (!inv) continue;

    const newStock = Math.max(0, inv.currentStock - item.quantity);
    const newReserved = Math.max(0, inv.reservedStock - item.quantity);

    const updated = await tx.inventory.update({
      where: { id: inv.id },
      data: { currentStock: newStock, reservedStock: newReserved },
    });

    await tx.inventoryTransaction.create({
      data: {
        inventoryId: inv.id,
        variantId: inv.variantId,
        type: 'FULFILLMENT',
        quantityDelta: -item.quantity,
        previousStock: inv.currentStock,
        newStock,
        previousReserved: inv.reservedStock,
        newReserved,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        reason: `Stock deducted on fulfillment of order ${orderNumber}`,
        performedById,
      },
    });

    await syncStockNotifications(tx, updated, {
      productName: inv.variant.product.name,
      sku: inv.variant.sku,
      size: inv.variant.size,
      color: inv.variant.color,
    });
  }
}

/**
 * Return stock: add units back to currentStock when a delivered/shipped order is returned.
 */
export async function returnStockForOrder(tx, orderItems, orderNumber, performedById) {
  const sortedItems = [...orderItems].sort((a, b) => a.variantId - b.variantId);
  for (const item of sortedItems) {
    await tx.$queryRaw`SELECT "id" FROM "Inventory" WHERE "variantId" = ${item.variantId} FOR UPDATE`;
    const inv = await tx.inventory.findUnique({
      where: { variantId: item.variantId },
      include: {
        variant: { include: { product: { select: { name: true } } } },
      },
    });
    if (!inv) continue;

    const newStock = inv.currentStock + item.quantity;
    const updated = await tx.inventory.update({
      where: { id: inv.id },
      data: { currentStock: newStock },
    });

    await tx.inventoryTransaction.create({
      data: {
        inventoryId: inv.id,
        variantId: inv.variantId,
        type: 'RETURN',
        quantityDelta: item.quantity,
        previousStock: inv.currentStock,
        newStock,
        previousReserved: inv.reservedStock,
        newReserved: inv.reservedStock,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        reason: `Stock returned from order ${orderNumber}`,
        performedById,
      },
    });

    await syncStockNotifications(tx, updated, {
      productName: inv.variant.product.name,
      sku: inv.variant.sku,
      size: inv.variant.size,
      color: inv.variant.color,
    });
  }
}
