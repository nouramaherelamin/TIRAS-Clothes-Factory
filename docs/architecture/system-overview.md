# Z7 Clothes Factory — System Architecture Overview

**Z7 Clothes Factory** is an integrated **Factory Inventory Management & Direct-to-Customer Sales Platform** designed to solve warehouse overstock, improve inventory turnover, increase direct-to-customer sales, and digitize end-to-end garment manufacturing operations.

## High-Level System Diagram

```mermaid
flowchart LR
    subgraph Client["React 19 + Vite SPA (Code-Split)"]
        Store["Public Storefront & Catalog"]
        Portal["Customer Portal (Orders, Tracking, Custom Mfg)"]
        Admin["15-Section Factory Control Center"]
        Demo["Portfolio Demo Entry (/demo)"]
    end

    subgraph Edge["Runtime Host (Node.js Local or Cloudflare Workers Free)"]
        Assets["Static Assets (dist/)"]
        Express["Express 5 REST API (/api/*)"]
        Auth["JWT HttpOnly Cookie + 7-Role RBAC"]
        InvSvc["Transactional Inventory Service (FOR UPDATE)"]
        NotifSvc["Deduplicated Notification & Audit Services"]
        Storage["Pluggable Media Storage (R2 / Local Disk)"]
    end

    subgraph Data["Persistent Layer"]
        PG[("PostgreSQL 16 (Prisma 6 / Neon Adapter)")]
        R2[("Cloudflare R2 Bucket (Optional)")]
    end

    Client -->|"HTTPS / Same-Origin"| Assets
    Client -->|"/api/* (Credentials: include)"| Express
    Express --> Auth
    Express --> InvSvc
    Express --> NotifSvc
    Express --> Storage
    InvSvc --> PG
    NotifSvc --> PG
    Storage --> R2
```

## Architectural Principles
1. **Dual Business Models**: Ready-to-ship warehouse orders (`Order` + `Inventory`) and bespoke OEM manufacturing (`ManufacturingRequest` → `ManufacturingQuotation` → `ProductionOrder`) are modeled as distinct, non-conflated workflows.
2. **Database-First Integrity**: Every inventory movement, order reservation, cancellation release, and fulfillment deduction executes inside a PostgreSQL transaction with pessimistic row-level locking (`SELECT ... FOR UPDATE`).
3. **Dual-Runtime Portability**: The exact same Express 5 API runs natively on local Node.js (`server/src/index.js`) and on Cloudflare Workers Free (`server/src/worker.js` via `cloudflare:node` `httpServerHandler` + `@prisma/adapter-neon`).
4. **Zero-Trust Authorization**: Permissions are enforced server-side per endpoint across 7 roles; frontend route visibility is strictly a UX enhancement.
