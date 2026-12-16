# Inventory & Finished-Product Order Lifecycle

**Core Invariant**: `Available Stock = Current Stock - Reserved Stock >= 0`

Every stock mutation runs inside a PostgreSQL transaction with `SELECT "id" FROM "Inventory" WHERE ... FOR UPDATE` (sorted by `variantId` ascending to prevent deadlocks).

```mermaid
stateDiagram-v2
    [*] --> PENDING: Checkout (RESERVATION: reservedStock += qty)
    PENDING --> CONFIRMED: Staff Confirms
    CONFIRMED --> PROCESSING: Pick & Pack
    PROCESSING --> QUALITY_CHECK: Pre-Dispatch QC
    QUALITY_CHECK --> READY_FOR_DELIVERY: QC PASSED (auto-advance)
    READY_FOR_DELIVERY --> SHIPPED: Dispatched (FULFILLMENT: current -= qty, reserved -= qty)
    SHIPPED --> DELIVERED: Delivery Confirmed (no double deduction)
    DELIVERED --> RETURNED: Return Approved (RETURN: current += qty)
    PENDING --> CANCELLED: Cancelled (RELEASE: reserved -= qty)
    CONFIRMED --> CANCELLED: Cancelled (RELEASE: reserved -= qty)
    PROCESSING --> CANCELLED: Cancelled (RELEASE: reserved -= qty)
```

## Automated Alerts
- `availableStock <= 0` → Creates deduplicated `OUT_OF_STOCK` (`CRITICAL`) notification (`dedupKey: OUT_OF_STOCK:<variantId>`).
- `0 < availableStock <= minStockLevel` → Creates deduplicated `LOW_STOCK` (`WARNING`) notification (`dedupKey: LOW_STOCK:<variantId>`).
- Replenishing above `minStockLevel` automatically resolves open stock alerts.
