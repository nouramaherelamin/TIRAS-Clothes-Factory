# Architecture Decision Records (ADRs)

## ADR-001: Separate Finished-Product Orders from Custom Manufacturing Requests
- **Decision**: Model finished-goods sales (`Order` + `OrderItem`) separately from bespoke OEM manufacturing (`ManufacturingRequest` → `ManufacturingQuotation` → `ProductionOrder`).
- **Rationale**: Finished goods reserve existing warehouse stock immediately, whereas custom orders require quotation negotiation, material allocation, multi-stage production, and QC gating before fulfillment.

## ADR-002: Pessimistic Row-Level Locking (`SELECT ... FOR UPDATE`) for Inventory
- **Decision**: Lock `Inventory` rows sorted by `variantId` ascending inside Prisma transactions during checkout reservation, cancellation release, fulfillment, return, and stock movements.
- **Rationale**: Prevents concurrent overselling under PostgreSQL's default `READ COMMITTED` isolation while eliminating multi-item lock-ordering deadlocks. Verified via concurrent checkout tests (`[201, 409]`).

## ADR-003: Web Crypto PBKDF2-SHA256 for Cloudflare Workers Free Compatibility
- **Decision**: Use native Web Crypto `PBKDF2-SHA256` (100k iterations) for password hashing while keeping backward-compatible verification for `$2a$`/`$2b$` bcrypt hashes.
- **Rationale**: Pure-JS `bcryptjs` consumes ~250–400 ms CPU time, exceeding Cloudflare Workers Free's 10 ms CPU limit. Native Web Crypto runs in BoringSSL (~0.5 ms CPU) without weakening security.

## ADR-004: Express 5 + `cloudflare:node` `httpServerHandler` + Neon Driver Adapter
- **Decision**: Upgrade Express to 5.x (fixing `iconv-lite@0.4` bundling in `workerd`), bridge Express via `httpServerHandler`, and connect Prisma 6 to Neon via `@prisma/adapter-neon`.
- **Rationale**: Preserves the entire Express REST API codebase for both local Node.js and $0 Cloudflare Workers Free deployment (~1.42 MiB gzipped vs 3 MiB limit).

## ADR-005: Pluggable Media Storage (Cloudflare R2 + Local Disk Dev Fallback)
- **Decision**: Parse uploads in memory with Multer 2.x and persist via `storageService.js` to Cloudflare R2 (`MEDIA_BUCKET`) in Workers or local disk in Node.js dev.
- **Rationale**: Avoids ephemeral filesystem data loss in serverless runtimes while keeping local development zero-config.
