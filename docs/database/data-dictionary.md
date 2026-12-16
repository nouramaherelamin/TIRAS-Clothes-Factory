# Database Data Dictionary

| Model | Purpose | Key Constraints & Indexes |
| --- | --- | --- |
| `Role` | 7 RBAC roles + JSON permission array | Unique `code` (`RoleCode` enum) |
| `User` | Unified staff & customer accounts | Unique `email`, FK `roleId`, indexed `roleId` |
| `CustomerProfile` | Company & default shipping address | Unique `userId` (`onDelete: Cascade`) |
| `Category` | Product catalog taxonomy | Unique `name`, `slug` |
| `Product` | Master garment record | Unique `skuPrefix`, `slug`; indexed `categoryId`, `status`, `featured` |
| `ProductVariant` | Sellable Size/Color SKU | Unique `sku`, composite unique `[productId, size, color]` |
| `Warehouse` | Physical storage locations | Unique `code` |
| `Inventory` | Live stock levels per variant | Unique `variantId`; `availableStock = currentStock - reservedStock` |
| `InventoryTransaction` | Immutable stock movement ledger | Indexed `inventoryId`, `variantId`, `type`, `createdAt` |
| `Order` / `OrderItem` / `OrderStatusHistory` / `Payment` | Finished-goods direct sales | Unique `orderNumber`; indexed `customerId`, `status`, `createdAt` |
| `ManufacturingRequest` / `ManufacturingRequestImage` / `ManufacturingQuotation` | Custom OEM manufacturing requests & versioned quotes | Unique `requestNumber`; indexed `customerId`, `status` |
| `ProductionOrder` / `ProductionStageLog` / `MaterialRecord` | Factory floor execution & material consumption | Unique `productionNumber`; indexed `status`, `currentStage` |
| `QualityInspection` | QC pass/fail/rework records | Unique `inspectionNumber`; links to `productionOrderId` or `orderId` |
| `Delivery` | Dispatch & manual tracking | Unique `deliveryNumber`; links to `orderId` or `productionOrderId` |
| `Notification` | Deduplicated event alerts | Indexed `recipientId`, `isRead`, `[dedupKey, isResolved]` |
| `Message`, `ServiceItem`, `BlogPost`, `WebsiteSetting`, `AuditLog` | Inquiries, CMS content, settings, security audit trail | Unique `BlogPost.slug`, `WebsiteSetting.key` |
