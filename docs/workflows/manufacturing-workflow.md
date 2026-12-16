# Custom Manufacturing, Production & Quality Control Workflow

Custom manufacturing requests are strictly separated from ready-to-ship warehouse orders.

```mermaid
flowchart LR
    R1["SUBMITTED"] --> R2["UNDER_REVIEW"]
    R2 --> R3["AWAITING_CUSTOMER_APPROVAL (Quotation Sent)"]
    R3 -->|"Customer Declines"| R4["REJECTED"]
    R3 -->|"Customer Accepts"| R5["APPROVED"]
    R5 -->|"Convert to Production"| P1["ProductionOrder: PLANNING"]
    P1 --> P2["MATERIAL_PREPARATION -> CUTTING -> SEWING -> FINISHING"]
    P2 --> P3["QUALITY_INSPECTION"]
    P3 -->|"QC FAILED / REQUIRES_REWORK"| P2
    P3 -->|"QC PASSED (Required Gate)"| P4["COMPLETED"]
    P4 --> D1["Delivery -> DELIVERED (Syncs Mfg Request)"]
```

## Enforced Domain Rules
- Only `APPROVED` requests can be converted into a `ProductionOrder`.
- A `ProductionOrder` **cannot** be marked `COMPLETED` unless at least one linked `QualityInspection` has `outcome = PASSED` (enforced server-side with HTTP `400`).
- Marking a linked `Delivery` as `DELIVERED` automatically updates the parent `ManufacturingRequest` to `DELIVERED`.
