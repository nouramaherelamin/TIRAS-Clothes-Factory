# Database Entity-Relationship Diagram (ERD)

The Z7 Clothes Factory PostgreSQL schema (`server/prisma/schema.prisma`) consists of **26 normalized relational models**.

```mermaid
erDiagram
    Role ||--o{ User : assigns
    User ||--o| CustomerProfile : has
    User ||--o{ Order : places
    User ||--o{ ManufacturingRequest : submits
    User ||--o{ AuditLog : triggers
    User ||--o{ Notification : receives

    Category ||--o{ Product : categorizes
    Product ||--o{ ProductImage : has
    Product ||--o{ ProductVariant : defines
    Warehouse ||--o{ Inventory : stores
    ProductVariant ||--|| Inventory : tracks
    Inventory ||--o{ InventoryTransaction : logs

    Order ||--o{ OrderItem : contains
    ProductVariant ||--o{ OrderItem : referenced_by
    Order ||--o{ OrderStatusHistory : tracks
    Order ||--o{ Payment : settles
    Order ||--o{ QualityInspection : inspected_by
    Order ||--o{ Delivery : shipped_via

    ManufacturingRequest ||--o{ ManufacturingRequestImage : attaches
    ManufacturingRequest ||--o{ ManufacturingQuotation : quoted_by
    ManufacturingRequest ||--o{ ProductionOrder : spawns

    ProductionOrder ||--o{ ProductionStageLog : progresses
    ProductionOrder ||--o{ MaterialRecord : consumes
    ProductionOrder ||--o{ QualityInspection : gated_by
    ProductionOrder ||--o{ Delivery : delivered_via
```

## Key Integrity Decisions
- **Variant-Level Inventory**: `Inventory` has a `1:1` unique foreign key on `ProductVariant.id` so every size/color combination tracks independent `currentStock`, `reservedStock`, `minStockLevel`, and `maxStockLevel`.
- **Auditable Ledger**: Stock quantities are never silently overwritten; every change writes an immutable `InventoryTransaction` capturing `previousStock`, `newStock`, `previousReserved`, `newReserved`, `type`, `reason`, and `performedById`.
- **Safe Archiving**: Products and variants use `status = ARCHIVED` rather than hard deletion so historical `OrderItem` records remain intact.
