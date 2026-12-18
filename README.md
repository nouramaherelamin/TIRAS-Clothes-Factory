<div align="center">
  <img src="./src/assets/images/Logo.png" alt="TIRAZ Clothes Factory" width="210" />

  <h1>TIRAZ — Factory Inventory Management &amp; Direct-to-Customer Sales Platform</h1>

  <p>
    <strong>Full-stack apparel manufacturing ERP, transactional warehouse inventory engine, and direct-to-customer e-commerce platform.</strong>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19.2-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-8.3-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Express-5.3-000000?style=flat-square&logo=express&logoColor=white" alt="Express 5" />
    <img src="https://img.shields.io/badge/Prisma-6.5-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma 6" />
    <img src="https://img.shields.io/badge/PostgreSQL-14%2B-316192?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
    <img src="https://img.shields.io/badge/Cloudflare_Workers-Ready-F38020?style=flat-square&logo=cloudflareworkers&logoColor=white" alt="Cloudflare Workers Ready" />
  </p>

  <p>
    <a href="#project-overview">Overview</a> •
    <a href="#key-features">Key Features</a> •
    <a href="#application-screenshots">Screenshots</a> •
    <a href="#system-architecture">Architecture</a> •
    <a href="#installation-and-setup">Setup</a> •
    <a href="#documentation-suite">Docs</a>
  </p>
</div>

---

## Project Overview

**TIRAZ** is an integrated, production-oriented full-stack web application built for an apparel manufacturing factory. It unifies two distinct operational models inside a single database-backed platform:

1. **Direct-to-Customer Ready-to-Ship Sales** — Customers browse live factory warehouse inventory with SKU-level size and color variants, add items to cart, and place orders backed by transactional PostgreSQL stock reservation.
2. **Custom OEM / Private-Label Manufacturing** — Fashion brands and B2B buyers submit bespoke garment briefs with reference images, receive and approve formal quotations, and track production runs through factory floor stages, mandatory quality control (QC) inspection gates, and final delivery dispatch.

Behind the storefront sits a **15-section Factory Control Center** secured by **7-role server-side Role-Based Access Control (RBAC)**, an auditable inventory ledger, deduplicated operational alerts, analytics dashboards, CSV exports, and an isolated **Interactive Portfolio Demo Mode** (`/demo`).

> **Note on Internal Identifiers:** The public brand identity across the storefront, portals, and UI is **TIRAZ**, while internal package names, database seed records, and order/manufacturing code prefixes (`z7-clothes-factory`, `Z7-ORD-*`, `Z7-MFG-*`) are intentionally preserved for schema and migration stability.

---

## Problem Statement & Objectives

Garment factories often struggle with fragmented spreadsheets, oversold warehouse stock, slow inventory turnover, and disconnected communication between sales, production floors, quality inspectors, and dispatch teams.

**Core Engineering Objectives:**
- **Eliminate Overselling & Stock Drift:** Enforce `Available Stock = Current Stock - Reserved Stock` inside ACID PostgreSQL transactions using pessimistic row-level locking (`SELECT ... FOR UPDATE`).
- **Separate Stock Sales from Bespoke Production:** Model ready-to-ship warehouse orders separately from multi-stage OEM manufacturing so each workflow follows strict, non-conflated business rules.
- **Enforce Operational Accountability:** Gate production completion on a passed `QualityInspection`, validate every status transition server-side, and log critical actions in an immutable `AuditLog`.
- **Support Both Local & Serverless Runtimes:** Run the same Express 5 + Prisma 6 backend on local Node.js as well as on Cloudflare Workers (`cloudflare:node`) with Neon serverless PostgreSQL.

---

## Key Features

### Public Storefront & Customer Portal
- **Live Warehouse Catalog (`/shop`, `/product/:id`):** Category filtering, search, SKU/size/color variant selection, and real-time available stock status (`IN_STOCK`, `LOW_STOCK`, `OUT_OF_STOCK`).
- **Transactional Cart & Checkout (`/cart`, `/checkout`):** Server-validated pricing and atomic stock reservation on checkout.
- **Customer Workspace (`/account`, `/orders`, `/track-order`):** Strict per-customer data isolation for order history, status timelines, public/authenticated order tracking, and profile/password management.
- **Custom OEM Manufacturing Portal (`/custom-manufacturing`):** Submit garment briefs with validated reference image uploads (Multer 2.x, 5 MB limit, MIME allowlist), review formal quotations, and approve or decline quotes online.
- **Dedicated Split-Screen Auth Portals (`/login`, `/register`, `/admin/login`):** Editorial TIRAZ brand panels with accessible form validation, password visibility toggles, and zero hardcoded credentials.

### 15-Section Factory Control Center (`/admin`)
- **Executive Dashboard & Analytics (`AdminDashboard`, `AdminReports`):** Real-time KPIs, revenue/stock health metrics, and on-demand CSV exports (`sales`, `inventory`, `movements`, `low_stock`, `overstock`, `quality`, `deliveries`).
- **Warehouse & Inventory Engine (`AdminInventory`, `AdminProducts`):** Multi-warehouse variant inventory, manual stock movements (`STOCK_IN`, `STOCK_OUT`, `ADJUSTMENT`), immutable `InventoryTransaction` ledger, and product/variant/image management.
- **Order & Fulfillment Management (`AdminOrders`, `AdminDeliveries`):** State-machine-guarded order transitions, cancellation stock release, return restocking, and delivery scheduling with tracking numbers.
- **Manufacturing, Floor Production & QC (`AdminManufacturing`, `AdminProduction`, `AdminQuality`):** Quotation creation, one-click conversion of approved requests into `ProductionOrder` runs, 7-stage floor tracking, material allocation, defect/rework logging, and mandatory QC pass gating.
- **Governance, Alerts & CMS (`AdminAlerts`, `AdminCustomers`, `AdminMessages`, `AdminContent`, `AdminUsers`, `AdminSettings`):** Deduplicated low-stock/out-of-stock notifications, customer directory, contact inbox, services & blog CMS, RBAC user management, and system audit logs.

### Interactive Portfolio Demo Mode (`/demo`)
- **Customer Demo (`CUSTOMER`):** Isolated demo account with sample orders and custom manufacturing briefs.
- **Staff Demo (`INVENTORY_MANAGER` — Read-Only):** Inspect live metrics, inventory, alerts, and reports while all mutations (`POST`/`PATCH`/`PUT`/`DELETE`) and Super Admin routes remain strictly blocked (`403`) server-side.
- **Safe Reset (`POST /api/demo/reset`):** Resets only isolated demo records and releases demo reserved stock without affecting real records. Disabled by default in production unless `ENABLE_DEMO_MODE=true` is explicitly configured.

---

## Application Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <strong>TIRAZ Client Portal — Sign In</strong><br />
      <sub>Split-screen brand layout with isolated Customer Demo access</sub><br /><br />
      <img src="./docs/screenshots/tiraz-client-login.png" alt="TIRAZ Client Login Portal" width="100%" />
    </td>
    <td colspan="2" align="center">
      <strong>TIRAZ Factory Control Center — Staff Sign In</strong><br />
      <sub>Dedicated staff authentication portal with read-only Staff Demo access and server-enforced RBAC</sub><br /><br />
      <img src="./docs/screenshots/tiraz-staff-login.png" alt="TIRAZ Factory Staff Login Portal" width="75%" />
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <strong>TIRAZ Homepage — Design Showcase</strong><br />
      <sub>A complete visual concept of the TIRAZ clothing factory website, featuring premium collections, advanced manufacturing, leather craftsmanship, quality testing, core services, and brand storytelling.</sub><br /><br />
      <img src="./docs/screenshots/TIRAZ-Homepage-Design-Concept.png" alt="TIRAZ Factory Staff Login Portal" width="75%" />
    </td>
  </tr>
</table>

---

## Technology Stack

| Layer | Technologies & Libraries | Purpose |
| --- | --- | --- |
| **Frontend** | React 19.2, Vite 8.3, React Router 7.18 | Code-split SPA (`React.lazy`) with fast HMR and optimized production bundles |
| **UI & Styling** | Bootstrap 5.3, React Bootstrap 2.10, React Icons 5.7, Custom CSS Tokens | Responsive grid, unified TIRAZ design tokens, and pure-CSS reduced-motion animations |
| **Backend API** | Node.js 20+, Express 5.3, Zod 3.24, Helmet 8.1, Multer 2.5 | Modular REST API with schema validation, security headers, and memory-buffered uploads |
| **Database & ORM** | PostgreSQL 14+, Prisma 6.5, `@prisma/adapter-neon` | Normalized 28-model relational schema, versioned migrations, and serverless DB pooling |
| **Security & Auth** | `jsonwebtoken` 9.0, `cookie-parser`, Web Crypto `PBKDF2-SHA256`, `bcryptjs` | `HttpOnly` `SameSite=Lax` JWT cookies, Workers-safe password hashing, and 7-role RBAC |
| **Edge / Deployment** | Cloudflare Workers (`wrangler` 4, `cloudflare:node`), Cloudflare R2 (optional) | Single-worker SPA + Express API runtime with pluggable R2/local media storage |
| **Testing & QA** | `node:test`, `supertest` 7.0, `oxlint` 1.81 | Automated unit, RBAC, security, and full PostgreSQL E2E workflow tests |

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["React 19 + Vite 8 SPA (Code-Split)"]
        Store["Public Storefront & Catalog"]
        Portal["Customer Portal (Orders, Tracking, Custom Mfg)"]
        Admin["15-Section Factory Control Center"]
        Demo["Portfolio Demo Hub (/demo)"]
    end

    subgraph Runtime["Dual Runtime (Node.js Local or Cloudflare Workers)"]
        Assets["Static Assets (dist/)"]
        Express["Express 5 REST API (/api/*)"]
        Auth["HttpOnly JWT + 7-Role RBAC + Rate Limiter"]
        InvSvc["Transactional Inventory Engine (FOR UPDATE)"]
        WfGuard["Workflow State Guards & QC Gate"]
        NotifSvc["Deduplicated Alerts & Audit Service"]
        Storage["Pluggable Media Storage (R2 / Local Disk)"]
    end

    subgraph Persistence["Data & Storage Layer"]
        PG[("PostgreSQL (Prisma 6 / 28 Models)")]
        R2[("Cloudflare R2 / Local Uploads")]
    end

    Client -->|"HTTPS / Same-Origin"| Assets
    Client -->|"/api/* (Credentials: include)"| Express
    Express --> Auth
    Auth --> InvSvc
    Auth --> WfGuard
    Auth --> NotifSvc
    Auth --> Storage
    InvSvc --> PG
    WfGuard --> PG
    NotifSvc --> PG
    Storage --> R2
```

### Role-Based Access Control (7 Roles)

| Role | Scope & Server-Enforced Permissions |
| --- | --- |
| `SUPER_ADMIN` | Full system access (`*`), user/role management, CMS content, settings, and audit logs |
| `INVENTORY_MANAGER` | Warehouses, stock movements, products/variants, stock alerts, and reports |
| `SALES_MANAGER` | Customer orders, manufacturing requests/quotations, customer directory, messages, and reports |
| `PRODUCTION_MANAGER` | Manufacturing requests, production orders, floor stages, material records, and reports |
| `QUALITY_INSPECTOR` | Quality inspections, defect logging, rework status, batch approval, and reports |
| `DELIVERY_MANAGER` | Delivery scheduling, dispatch, tracking numbers, and delivery completion |
| `CUSTOMER` | Strictly isolated access to own profile, orders, order tracking, and custom manufacturing requests |

---

## Core Operational Workflows

### 1. Finished-Goods Inventory & Order Lifecycle
- **Formula:** `Available Stock = Current Stock - Reserved Stock`
- **Checkout (`POST /api/orders`):** Acquires row-level locks (`SELECT ... FOR UPDATE`) sorted by `variantId` ascending inside a Prisma transaction, validates `availableStock >= requestedQty`, increments `reservedStock`, records a `RESERVATION` ledger entry, and triggers deduplicated `LOW_STOCK` / `OUT_OF_STOCK` alerts.
- **Cancellation (`POST /api/orders/:id/cancel`):** Releases `reservedStock` (`RELEASE` entry) and auto-resolves stock alerts when availability recovers.
- **Fulfillment (`SHIPPED` / `DELIVERED`):** Deducts both `currentStock` and `reservedStock` (`FULFILLMENT` entry).
- **Returns (`RETURNED`):** Restocks `currentStock` (`RETURN` entry).

### 2. Custom OEM Manufacturing & QC-Gated Production
1. **Brief Submission:** Customer submits custom specs + reference images (`POST /api/manufacturing`).
2. **Quotation:** Sales/Production staff issues a formal price & lead-time quotation (`POST /api/manufacturing/:id/quotations`).
3. **Client Decision:** Customer approves or declines the quote (`POST /api/manufacturing/:id/quotations/:qid/respond`).
4. **Production Conversion:** Approved requests convert into a `ProductionOrder` (`POST /api/manufacturing/:id/convert-to-production`) tracked across:
   `PLANNING → MATERIAL_PREPARATION → CUTTING → SEWING → FINISHING → QUALITY_INSPECTION → COMPLETED`
5. **QC Gate:** Production completion requires a `PASSED` `QualityInspection` record (`POST /api/quality`).
6. **Dispatch:** Approved batches are scheduled and tracked via `Delivery` (`POST /api/deliveries`).

---

## Project Structure

```text
TIRAS-Clothes-Factory-main/
├── src/                               # React 19 + Vite 8 Frontend
│   ├── api/client.js                  # Centralized fetch client (HttpOnly cookies + FormData)
│   ├── assets/                        # Brand logos (Logo.png, L.svg) & product imagery
│   ├── components/
│   │   ├── Admin/                     # AdminLayout, ProtectedRoute
│   │   ├── Auth/                      # AuthSplitLayout, InteractiveDemoCard
│   │   ├── Home/                      # Storefront landing sections
│   │   ├── Layout/                    # Navbar, Footer
│   │   └── ui/                        # Modal, PageHeader, StateBlocks, StatusBadge
│   ├── context/                       # AuthContext (Staff), CustomerAuthContext, CartContext
│   ├── pages/                         # Storefront, Customer Portal, Tracking, DemoAccess
│   │   └── admin/                     # 15 Factory Control Center pages + AdminLogin
│   ├── styles/                        # Design tokens (tokens.css) & split-auth styles (auth.css)
│   └── utils/productImages.js         # Local & /uploads image resolver
├── server/                            # Node.js + Express 5 + Prisma 6 Backend
│   ├── prisma/
│   │   ├── schema.prisma              # Normalized 28-model, 16-enum PostgreSQL schema
│   │   ├── migrations/                # Versioned SQL migrations
│   │   └── seed.js                    # Idempotent seed (roles, warehouses, 29 products, CMS)
│   ├── src/
│   │   ├── app.js                     # Express 5 app factory, Helmet, CORS, rate limiters, routes
│   │   ├── index.js                   # Local Node.js HTTP server entry
│   │   ├── worker.js                  # Cloudflare Workers entry (cloudflare:node + ASSETS)
│   │   ├── config/                    # env.js, prisma.js, roles.js, runtime.js
│   │   ├── middleware/                # auth.js, errorHandler.js, rateLimit.js, upload.js
│   │   ├── routes/                    # 13 modular REST routers (auth, products, inventory, etc.)
│   │   ├── services/                  # inventoryService, notificationService, auditService, storageService, productSerializer
│   │   ├── shared/workflows.js        # Explicit order & manufacturing transition state machines
│   │   └── utils/                     # password.js (PBKDF2 + bcrypt), codes.js
│   └── tests/                         # api.test.js (12 unit/security tests) & e2e.db.test.js (4 DB E2E suites)
├── docs/                              # Architecture, ERD, API Reference, Workflows, ADRs & Screenshots
├── DEPLOYMENT_CLOUDFLARE_NEON.md      # Step-by-step Cloudflare Workers + Neon deployment guide
├── vite.config.js                     # Vite 8 config with /api & /uploads dev proxy
└── wrangler.jsonc                     # Cloudflare Workers + Static Assets configuration
```

---

## Technical Implementation Highlights

### REST API Modules (`server/src/routes/`)

| Module | Base Path | Key Capabilities |
| --- | --- | --- |
| **Auth** | `/api/auth` | Registration, Customer & Staff login, logout, session lookup (`/me`), profile & password updates |
| **Products** | `/api/products` | Catalog CRUD, categories, SKU/size/color variants, multi-image uploads |
| **Inventory** | `/api/inventory` | Warehouse stock views, stock movements, threshold updates, transaction ledger |
| **Orders** | `/api/orders` | Transactional checkout, customer order history, order tracking, status updates, cancellations |
| **Manufacturing** | `/api/manufacturing` | Custom OEM requests, reference images, quotations, client approval, production conversion |
| **Production** | `/api/production` | Production orders, 7-stage floor updates, material allocation records |
| **Quality Control** | `/api/quality` | Inspection records, defect counts, rework tracking, pass/fail batch gating |
| **Deliveries** | `/api/deliveries` | Shipment scheduling, carrier/tracking updates, delivery completion |
| **Reports** | `/api/reports` | Executive KPIs, analytics aggregations, and 7 CSV export types |
| **Notifications** | `/api/notifications` | Deduplicated stock/workflow alerts, read/resolve actions |
| **Content & Users** | `/api/content`, `/api/users` | Contact messages, services/blog CMS, site settings, audit logs, staff/customer management |
| **Demo Mode** | `/api/demo` | Demo availability status, credential-free persona login, safe isolated demo reset |

### Database Design (`server/prisma/schema.prisma`)
- **28 Normalized Models & 16 Enums** covering Identity & RBAC (`Role`, `User`, `CustomerProfile`), Catalog & Inventory (`Category`, `Product`, `ProductImage`, `ProductVariant`, `Warehouse`, `Inventory`, `InventoryTransaction`), Commerce (`Order`, `OrderItem`, `OrderStatusHistory`, `Payment`), Custom Manufacturing & Production (`ManufacturingRequest`, `ManufacturingRequestImage`, `ManufacturingQuotation`, `ProductionOrder`, `ProductionStageLog`, `MaterialRecord`), Quality & Logistics (`QualityInspection`, `Delivery`), and Operations (`Notification`, `Message`, `ServiceItem`, `BlogPost`, `WebsiteSetting`, `AuditLog`).

---

## Installation and Setup

### Prerequisites
- **Node.js** 20+
- **PostgreSQL** 14+ (local installation, Docker, Neon, or Prisma's built-in local Postgres via `npx prisma dev`)

### 1. Install Dependencies

```bash
# Install frontend dependencies (repository root)
npm install

# Install backend dependencies
npm --prefix server install
```

### 2. Configure Environment Variables

Copy the example templates and provide your local values (never commit `.env` files):

```bash
# Backend environment
cp server/.env.example server/.env

# Frontend environment (optional — Vite proxies /api and /uploads to http://localhost:4000 in dev)
cp .env.example .env.local
```

Key variables in `server/.env`:

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (e.g. `postgresql://USER:PASS@localhost:5432/z7_clothes_factory?schema=public`) |
| `JWT_SECRET` | Random secret (32+ characters) used to sign authentication tokens |
| `PORT` | Backend API port (default: `4000`) |
| `CORS_ORIGIN` | Comma-separated allowed frontend origins (default: `http://localhost:5173,http://127.0.0.1:5173`) |
| `COOKIE_SECURE` | `false` for local HTTP development; enforced `true` in production HTTPS |
| `ENABLE_DEMO_MODE` | Portfolio Demo Mode (`true` in dev by default; defaults to `false` in production) |
| `UPLOAD_DIR` | Local upload directory relative to `server/` (default: `uploads`) |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Initial Super Admin credentials used by `npm run db:seed` only if the admin account does not yet exist |

### 3. Initialize PostgreSQL, Migrations & Seed Data

If you do not have a standalone PostgreSQL server running locally, you can start Prisma's built-in local Postgres server:

```bash
cd server && npx prisma dev -n z7-factory --db-port 51214
```

Then generate the Prisma client, apply migrations, and seed the database:

```bash
# Generate Prisma Client
npm run db:generate

# Apply SQL migrations
npm --prefix server run db:migrate:deploy

# Seed 7 RBAC roles, warehouses, categories, 29 apparel products + variants, inventory, services & blog
npm run db:seed
```

---

## Usage Instructions

### Run in Local Development (Two Terminals)

```bash
# Terminal 1 — Express 5 Backend API (http://localhost:4000)
npm run dev:server

# Terminal 2 — Vite 8 React Frontend (http://localhost:5173)
npm run dev
```

### Build & Run Production Bundle Locally

```bash
npm run build
npm run start:server
```

### Verification & Automated Test Suite

```bash
# Run backend unit, security, RBAC & PostgreSQL E2E tests (16 tests)
npm run test:server

# Verify frontend production build & linter
npm run build
npm run lint

# Optional: dry-run Cloudflare Workers bundle (requires Wrangler)
npm run deploy:worker:dry
```

> **Deployment Status:** The application is fully verified locally across PostgreSQL E2E tests, production Vite builds, `oxlint`, and `wrangler deploy --dry-run`. For cloud deployment instructions using Cloudflare Workers Free + Neon Free PostgreSQL (+ optional R2), see [DEPLOYMENT_CLOUDFLARE_NEON.md](./DEPLOYMENT_CLOUDFLARE_NEON.md).

---

## Challenges & Technical Decisions

Key engineering decisions are documented in full in [docs/decisions/architecture-decision-records.md](./docs/decisions/architecture-decision-records.md):

1. **Preventing Concurrent Overselling Without Deadlocks (ADR-002):** Under PostgreSQL's default `READ COMMITTED` isolation, concurrent checkouts can oversell the last units in stock. Locking `Inventory` rows via `SELECT ... FOR UPDATE` in ascending `variantId` order inside Prisma transactions eliminates both race conditions and multi-item deadlocks (verified in `server/tests/e2e.db.test.js`).
2. **Serverless CPU-Safe Password Hashing (ADR-003):** Pure-JS `bcryptjs` exceeds Cloudflare Workers' 10 ms CPU budget. Switching new hashes to native Web Crypto `PBKDF2-SHA256` (100k iterations, ~0.5 ms CPU in BoringSSL/OpenSSL) while retaining backward-compatible verification for `$2a$`/`$2b$` hashes maintains strong security across both runtimes.
3. **Dual-Runtime Express 5 Portability (ADR-004):** Bridging Express 5 via `cloudflare:node` `httpServerHandler` and connecting Prisma 6 via `@prisma/adapter-neon` enables the exact same backend codebase to run locally on Node.js and on Cloudflare Workers without rewriting routes.
4. **Pluggable Media Storage (ADR-005):** Multer 2.x memory storage combined with `storageService.js` persists uploaded product and manufacturing images to Cloudflare R2 in serverless environments while keeping zero-config local disk storage in development.

---

## Documentation Suite

| Category | Documents |
| --- | --- |
| **Architecture** | [System Overview](./docs/architecture/system-overview.md) · [Component Architecture](./docs/architecture/component-architecture.md) · [Deployment Architecture](./docs/architecture/deployment-architecture.md) |
| **Database & API** | [Database ERD](./docs/database/erd.md) · [Data Dictionary](./docs/database/data-dictionary.md) · [REST API Reference](./docs/api/api-reference.md) |
| **Workflows** | [Customer Workflow](./docs/workflows/customer-workflow.md) · [Inventory & Order Lifecycle](./docs/workflows/inventory-workflow.md) · [Manufacturing & QC Workflow](./docs/workflows/manufacturing-workflow.md) |
| **Security & Decisions** | [Authentication](./docs/security/authentication.md) · [7-Role RBAC Matrix](./docs/security/authorization.md) · [Architecture Decision Records](./docs/decisions/architecture-decision-records.md) |
| **Reports & Guides** | [Cloudflare + Neon Deployment Guide](./DEPLOYMENT_CLOUDFLARE_NEON.md) · [TIRAZ Brand & Auth Redesign](./docs/TIRAZ_BRAND_AUTH_REDESIGN.md) · [Final Release Readiness](./docs/FINAL_RELEASE_READINESS.md) |

---

## My Role & Contributions

Designed and engineered end-to-end as a full-stack software engineering portfolio project:
- **Database & Domain Modeling:** Architected the normalized 28-model PostgreSQL schema, versioned Prisma migrations, and idempotent catalog/RBAC seed pipeline.
- **Backend & Security Engineering:** Built the 13-module Express 5 REST API, pessimistic-locking transactional inventory service, state-transition workflow guards, QC gate enforcement, 7-role RBAC matrix, `HttpOnly` JWT authentication, PBKDF2-SHA256 hashing, and isolated Portfolio Demo Mode.
- **Frontend Architecture & UI/UX:** Developed the code-split React 19 storefront, customer portal, 15-section Factory Control Center, and luxury split-screen TIRAZ authentication experience.
- **Verification & Technical Documentation:** Implemented 16 automated backend unit and PostgreSQL E2E tests (`node:test` + `supertest`) and authored the full architecture, ERD, API, security, and ADR documentation suite.

---

## Future Improvements

- **Distributed Rate Limiting:** Replace the per-isolate in-memory rate limiter with Cloudflare Rate Limiting Rules or KV/Durable Objects for multi-region serverless deployments.
- **Third-Party Shipping & Payment Gateways:** Integrate live carrier tracking webhooks and online payment providers alongside the existing `Payment` and `Delivery` models.
- **Live Cloud Deployment & CI/CD:** Publish to Cloudflare Workers + Neon PostgreSQL + R2 with automated GitHub Actions pipelines for lint, build, and database E2E checks.

---

## Author & Contact
<div align="center">
  
**Noura Maher Elamin**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Profile-0A66C2?style=for-the-badge\&logo=linkedin\&logoColor=white)](https://www.linkedin.com/in/nouramaherelamin/)
[![GitHub](https://img.shields.io/badge/GitHub-Profile-181717?style=for-the-badge\&logo=github\&logoColor=white)](https://github.com/nouramaherelamin)

---

## License

© 2026 TIRAZ. All rights reserved. No open-source license file is currently attached to this repository; please contact the author regarding reuse or licensing inquiries.
