import express from 'express';
import { prisma } from '../config/prisma.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { enrichInventory } from '../services/inventoryService.js';

const router = express.Router();

function buildDateFilter(dateFrom, dateTo) {
  if (!dateFrom && !dateTo) return undefined;
  const f = {};
  if (dateFrom) f.gte = new Date(String(dateFrom));
  if (dateTo) {
    const end = new Date(String(dateTo));
    end.setHours(23, 59, 59, 999);
    f.lte = end;
  }
  return f;
}

function toCsv(headers, rows) {
  const esc = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
}

// GET /api/reports/dashboard (Overview KPIs derived strictly from database)
router.get(
  '/dashboard',
  authenticate,
  requirePermission('dashboard:read'),
  asyncHandler(async (req, res) => {
    const dateFilter = buildDateFilter(req.query.dateFrom, req.query.dateTo);

    const [
      totalProducts,
      inventories,
      orders,
      mfgRequests,
      productionOrders,
      inspections,
      deliveries,
      unreadMessages,
      unresolvedAlerts,
    ] = await Promise.all([
      prisma.product.count({ where: { status: { not: 'ARCHIVED' } } }),
      prisma.inventory.findMany({
        include: {
          variant: {
            include: { product: { include: { category: true } } },
          },
        },
      }),
      prisma.order.findMany({
        where: dateFilter ? { createdAt: dateFilter } : undefined,
        include: { items: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.manufacturingRequest.findMany({
        where: dateFilter ? { createdAt: dateFilter } : undefined,
        select: { id: true, status: true, requestedQuantity: true, createdAt: true },
      }),
      prisma.productionOrder.findMany({
        select: {
          id: true,
          status: true,
          currentStage: true,
          plannedEndDate: true,
          targetQuantity: true,
          completedQuantity: true,
        },
      }),
      prisma.qualityInspection.findMany({
        where: dateFilter ? { inspectionDate: dateFilter } : undefined,
        select: { id: true, outcome: true, inspectedQuantity: true, defectQuantity: true },
      }),
      prisma.delivery.findMany({
        where: dateFilter ? { createdAt: dateFilter } : undefined,
        select: { id: true, status: true, estimatedDeliveryDate: true, actualDeliveryDate: true },
      }),
      prisma.message.count({ where: { isRead: false } }),
      prisma.notification.count({ where: { isResolved: false } }),
    ]);

    const enrichedInv = inventories.map(enrichInventory);
    const totalInventoryUnits = enrichedInv.reduce((s, i) => s + i.currentStock, 0);
    const availableStock = enrichedInv.reduce((s, i) => s + i.availableStock, 0);
    const reservedStock = enrichedInv.reduce((s, i) => s + i.reservedStock, 0);
    const lowStockProducts = enrichedInv.filter((i) => i.stockStatus === 'LOW_STOCK').length;
    const outOfStockProducts = enrichedInv.filter((i) => i.stockStatus === 'OUT_OF_STOCK').length;
    const overstockProducts = enrichedInv.filter((i) => i.stockStatus === 'OVERSTOCK').length;

    const validSalesOrders = orders.filter((o) => !['CANCELLED', 'RETURNED'].includes(o.status));
    const totalSales = validSalesOrders.reduce((s, o) => s + Number(o.totalAmount), 0);
    const pendingOrders = orders.filter((o) => ['PENDING', 'CONFIRMED', 'PROCESSING'].includes(o.status)).length;
    const completedOrders = orders.filter((o) => o.status === 'DELIVERED').length;

    const activeProductionOrders = productionOrders.filter(
      (p) => !['COMPLETED', 'CANCELLED'].includes(p.status)
    ).length;
    const now = new Date();
    const delayedProductionOrders = productionOrders.filter(
      (p) =>
        p.status === 'DELAYED' ||
        (p.plannedEndDate &&
          new Date(p.plannedEndDate) < now &&
          !['COMPLETED', 'CANCELLED'].includes(p.status))
    ).length;

    const totalInspectedUnits = inspections.reduce((s, q) => s + q.inspectedQuantity, 0);
    const totalDefectUnits = inspections.reduce((s, q) => s + q.defectQuantity, 0);
    const failedInspections = inspections.filter((q) => q.outcome !== 'PASSED').length;
    const qualityFailureRate =
      inspections.length > 0
        ? Number(((failedInspections / inspections.length) * 100).toFixed(1))
        : 0;

    const deliveredCount = deliveries.filter((d) => d.status === 'DELIVERED').length;
    const onTimeDeliveries = deliveries.filter(
      (d) =>
        d.status === 'DELIVERED' &&
        (!d.estimatedDeliveryDate ||
          !d.actualDeliveryDate ||
          new Date(d.actualDeliveryDate) <= new Date(d.estimatedDeliveryDate))
    ).length;
    const deliveryPerformance =
      deliveredCount > 0 ? Number(((onTimeDeliveries / deliveredCount) * 100).toFixed(1)) : 100;

    // Order status breakdown for real chart
    const orderStatusBreakdown = orders.reduce((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1;
      return acc;
    }, {});

    // Category stock breakdown for real chart
    const categoryInventory = {};
    for (const inv of enrichedInv) {
      const cat = inv.variant.product.category.name;
      if (!categoryInventory[cat]) {
        categoryInventory[cat] = { category: cat, currentStock: 0, availableStock: 0, reservedStock: 0 };
      }
      categoryInventory[cat].currentStock += inv.currentStock;
      categoryInventory[cat].availableStock += inv.availableStock;
      categoryInventory[cat].reservedStock += inv.reservedStock;
    }

    res.json({
      metrics: {
        totalProducts,
        totalInventoryUnits,
        availableStock,
        reservedStock,
        lowStockProducts,
        outOfStockProducts,
        overstockProducts,
        totalOrders: orders.length,
        pendingOrders,
        completedOrders,
        totalSales: Number(totalSales.toFixed(2)),
        manufacturingRequests: mfgRequests.length,
        activeProductionOrders,
        delayedProductionOrders,
        qualityFailureRate,
        totalInspectedUnits,
        totalDefectUnits,
        deliveryPerformance,
        unreadMessages,
        unresolvedAlerts,
      },
      orderStatusBreakdown,
      categoryInventory: Object.values(categoryInventory),
      recentOrders: orders.slice(0, 6).map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        shippingName: o.shippingName,
        status: o.status,
        totalAmount: Number(o.totalAmount),
        createdAt: o.createdAt,
      })),
    });
  })
);

// GET /api/reports/analytics (Full reports suite)
router.get(
  '/analytics',
  authenticate,
  requirePermission('reports:read'),
  asyncHandler(async (req, res) => {
    const dateFilter = buildDateFilter(req.query.dateFrom, req.query.dateTo);
    const categoryFilter = req.query.category && req.query.category !== 'All' ? String(req.query.category) : null;

    const [orders, inventories, movements, mfgRequests, productionOrders, inspections, deliveries] =
      await Promise.all([
        prisma.order.findMany({
          where: dateFilter ? { createdAt: dateFilter } : undefined,
          include: {
            items: {
              include: {
                product: { include: { category: true } },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.inventory.findMany({
          include: {
            warehouse: true,
            variant: { include: { product: { include: { category: true } } } },
          },
        }),
        prisma.inventoryTransaction.findMany({
          where: dateFilter ? { createdAt: dateFilter } : undefined,
          include: {
            variant: { include: { product: { select: { name: true } } } },
            performedBy: { select: { fullName: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 200,
        }),
        prisma.manufacturingRequest.findMany({
          where: dateFilter ? { createdAt: dateFilter } : undefined,
          include: { quotations: true },
        }),
        prisma.productionOrder.findMany({
          include: { materials: true },
        }),
        prisma.qualityInspection.findMany({
          where: dateFilter ? { inspectionDate: dateFilter } : undefined,
        }),
        prisma.delivery.findMany({
          where: dateFilter ? { createdAt: dateFilter } : undefined,
        }),
      ]);

    const enrichedInv = inventories
      .map((i) => ({
        ...enrichInventory(i),
        sku: i.variant.sku,
        productName: i.variant.product.name,
        categoryName: i.variant.product.category.name,
        size: i.variant.size,
        color: i.variant.color,
        costPrice: Number(i.variant.costPrice),
        sellingPrice: Number(i.variant.sellingPrice),
        warehouseName: i.warehouse.name,
      }))
      .filter((i) => !categoryFilter || i.categoryName === categoryFilter);

    // Product & category sales performance
    const productPerfMap = new Map();
    const categoryPerfMap = new Map();
    let totalRevenue = 0;
    let totalCostOfGoods = 0;

    for (const order of orders) {
      if (['CANCELLED', 'RETURNED'].includes(order.status)) continue;
      for (const item of order.items) {
        const catName = item.product?.category?.name || 'Uncategorized';
        if (categoryFilter && catName !== categoryFilter) continue;
        const rev = Number(item.totalPrice);
        const cog = Number(item.costPrice) * item.quantity;
        totalRevenue += rev;
        totalCostOfGoods += cog;

        const pKey = item.productId;
        const pCur = productPerfMap.get(pKey) || {
          productId: pKey,
          productName: item.productName,
          categoryName: catName,
          unitsSold: 0,
          revenue: 0,
          profit: 0,
        };
        pCur.unitsSold += item.quantity;
        pCur.revenue += rev;
        pCur.profit += rev - cog;
        productPerfMap.set(pKey, pCur);

        const cCur = categoryPerfMap.get(catName) || {
          categoryName: catName,
          unitsSold: 0,
          revenue: 0,
          profit: 0,
        };
        cCur.unitsSold += item.quantity;
        cCur.revenue += rev;
        cCur.profit += rev - cog;
        categoryPerfMap.set(catName, cCur);
      }
    }

    const now = new Date();
    const delayedProduction = productionOrders.filter(
      (p) =>
        p.status === 'DELAYED' ||
        (p.plannedEndDate &&
          new Date(p.plannedEndDate) < now &&
          !['COMPLETED', 'CANCELLED'].includes(p.status))
    );

    const lowStock = enrichedInv.filter(
      (i) => i.stockStatus === 'LOW_STOCK' || i.stockStatus === 'OUT_OF_STOCK'
    );
    const overstock = enrichedInv.filter((i) => i.stockStatus === 'OVERSTOCK');

    res.json({
      formulas: {
        availableStock: 'currentStock - reservedStock',
        grossProfit: 'SUM(orderItem.totalPrice - orderItem.costPrice * orderItem.quantity) excluding CANCELLED/RETURNED',
        qualityFailureRate: '(failedOrReworkInspections / totalInspections) * 100',
        onTimeDeliveryRate: '(deliveredOnOrBeforeEstimate / totalDelivered) * 100',
      },
      salesSummary: {
        orderCount: orders.length,
        validOrderCount: orders.filter((o) => !['CANCELLED', 'RETURNED'].includes(o.status)).length,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalCostOfGoods: Number(totalCostOfGoods.toFixed(2)),
        grossProfit: Number((totalRevenue - totalCostOfGoods).toFixed(2)),
      },
      productPerformance: Array.from(productPerfMap.values()).sort((a, b) => b.revenue - a.revenue),
      categoryPerformance: Array.from(categoryPerfMap.values()).sort((a, b) => b.revenue - a.revenue),
      inventorySummary: {
        totalSkus: enrichedInv.length,
        totalUnits: enrichedInv.reduce((s, i) => s + i.currentStock, 0),
        availableUnits: enrichedInv.reduce((s, i) => s + i.availableStock, 0),
        reservedUnits: enrichedInv.reduce((s, i) => s + i.reservedStock, 0),
        stockValueAtCost: Number(
          enrichedInv.reduce((s, i) => s + i.currentStock * i.costPrice, 0).toFixed(2)
        ),
        lowStockCount: lowStock.length,
        overstockCount: overstock.length,
      },
      lowStockItems: lowStock,
      overstockItems: overstock,
      recentMovements: movements.slice(0, 50),
      manufacturingSummary: {
        totalRequests: mfgRequests.length,
        approvedRequests: mfgRequests.filter((r) =>
          ['APPROVED', 'IN_PRODUCTION', 'QUALITY_CHECK', 'COMPLETED', 'DELIVERED'].includes(r.status)
        ).length,
        totalProductionOrders: productionOrders.length,
        completedProductionOrders: productionOrders.filter((p) => p.status === 'COMPLETED').length,
        delayedProductionCount: delayedProduction.length,
        delayedProductionOrders: delayedProduction,
      },
      qualitySummary: {
        totalInspections: inspections.length,
        passed: inspections.filter((i) => i.outcome === 'PASSED').length,
        failed: inspections.filter((i) => i.outcome === 'FAILED').length,
        rework: inspections.filter((i) => i.outcome === 'REQUIRES_REWORK').length,
        totalInspectedUnits: inspections.reduce((s, i) => s + i.inspectedQuantity, 0),
        totalDefectUnits: inspections.reduce((s, i) => s + i.defectQuantity, 0),
      },
      deliverySummary: {
        totalDeliveries: deliveries.length,
        delivered: deliveries.filter((d) => d.status === 'DELIVERED').length,
        inTransit: deliveries.filter((d) => ['DISPATCHED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'].includes(d.status)).length,
        failed: deliveries.filter((d) => d.status === 'FAILED').length,
      },
    });
  })
);

// GET /api/reports/export?type=inventory|sales|movements|low_stock|overstock|quality|deliveries
router.get(
  '/export',
  authenticate,
  requirePermission('reports:read'),
  asyncHandler(async (req, res) => {
    const type = String(req.query.type || 'inventory');
    let csv = '';
    let filename = `z7-report-${type}.csv`;

    if (type === 'inventory' || type === 'low_stock' || type === 'overstock') {
      const invs = await prisma.inventory.findMany({
        include: {
          warehouse: true,
          variant: { include: { product: { include: { category: true } } } },
        },
      });
      let list = invs.map(enrichInventory);
      if (type === 'low_stock') {
        list = list.filter((i) => i.stockStatus === 'LOW_STOCK' || i.stockStatus === 'OUT_OF_STOCK');
      } else if (type === 'overstock') {
        list = list.filter((i) => i.stockStatus === 'OVERSTOCK');
      }
      csv = toCsv(
        ['SKU', 'Product', 'Category', 'Size', 'Color', 'Warehouse', 'Location', 'Current', 'Reserved', 'Available', 'Min', 'Max', 'Status', 'Cost', 'Price'],
        list.map((i) => [
          i.variant.sku,
          i.variant.product.name,
          i.variant.product.category.name,
          i.variant.size,
          i.variant.color,
          i.warehouse.name,
          i.locationCode,
          i.currentStock,
          i.reservedStock,
          i.availableStock,
          i.minStockLevel,
          i.maxStockLevel,
          i.stockStatus,
          Number(i.variant.costPrice),
          Number(i.variant.sellingPrice),
        ])
      );
    } else if (type === 'sales') {
      const orders = await prisma.order.findMany({ orderBy: { createdAt: 'desc' } });
      csv = toCsv(
        ['Order Number', 'Date', 'Customer', 'Email', 'Status', 'Payment Status', 'Subtotal', 'Shipping', 'Total'],
        orders.map((o) => [
          o.orderNumber,
          o.createdAt.toISOString(),
          o.shippingName,
          o.shippingEmail,
          o.status,
          o.paymentStatus,
          Number(o.subtotal),
          Number(o.shippingCost),
          Number(o.totalAmount),
        ])
      );
    } else if (type === 'movements') {
      const txs = await prisma.inventoryTransaction.findMany({
        include: { variant: { include: { product: true } }, performedBy: true },
        orderBy: { createdAt: 'desc' },
        take: 1000,
      });
      csv = toCsv(
        ['Date', 'SKU', 'Product', 'Type', 'Delta', 'Prev Stock', 'New Stock', 'Prev Reserved', 'New Reserved', 'Reference', 'Reason', 'User'],
        txs.map((t) => [
          t.createdAt.toISOString(),
          t.variant.sku,
          t.variant.product.name,
          t.type,
          t.quantityDelta,
          t.previousStock,
          t.newStock,
          t.previousReserved,
          t.newReserved,
          `${t.referenceType || ''} ${t.referenceId || ''}`.trim(),
          t.reason || '',
          t.performedBy?.fullName || 'System',
        ])
      );
    } else if (type === 'quality') {
      const qcs = await prisma.qualityInspection.findMany({
        include: { inspector: true },
        orderBy: { inspectionDate: 'desc' },
      });
      csv = toCsv(
        ['Inspection #', 'Date', 'Batch', 'Product', 'Inspected', 'Passed', 'Defects', 'Defect Type', 'Outcome', 'Rework', 'Inspector'],
        qcs.map((q) => [
          q.inspectionNumber,
          q.inspectionDate.toISOString(),
          q.batchCode,
          q.productName,
          q.inspectedQuantity,
          q.passedQuantity,
          q.defectQuantity,
          q.defectType || '',
          q.outcome,
          q.reworkStatus,
          q.inspector?.fullName || '',
        ])
      );
    } else {
      const deliveries = await prisma.delivery.findMany({
        include: { order: true },
        orderBy: { createdAt: 'desc' },
      });
      csv = toCsv(
        ['Delivery #', 'Order #', 'Recipient', 'Method', 'Carrier', 'Tracking', 'Status', 'Dispatch Date', 'Est Delivery', 'Actual Delivery'],
        deliveries.map((d) => [
          d.deliveryNumber,
          d.order?.orderNumber || '',
          d.recipientName,
          d.deliveryMethod,
          d.carrier || '',
          d.trackingNumber || '',
          d.status,
          d.dispatchDate ? d.dispatchDate.toISOString() : '',
          d.estimatedDeliveryDate ? d.estimatedDeliveryDate.toISOString() : '',
          d.actualDeliveryDate ? d.actualDeliveryDate.toISOString() : '',
        ])
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  })
);

export default router;
