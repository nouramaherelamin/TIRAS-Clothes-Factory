# Z7 Clothes Factory — Free Cloud Deployment Guide
## Cloudflare Workers Free + Neon PostgreSQL Free ($0/month)

This guide covers deploying **Z7 Clothes Factory** (React + Vite frontend + Express 5 API + Prisma 6 + PostgreSQL) on **$0 Free Plans** using **Cloudflare Workers** (`*.workers.dev`) and **Neon PostgreSQL**.

---

## 1. Architecture Overview

- **Frontend (React + Vite)**: Built into `dist/` and served at the edge via Cloudflare Workers Static Assets (`not_found_handling: "single-page-application"`). Static asset requests are free and do not count against Workers Free request quotas.
- **Backend (Express 5)**: Runs inside the same Cloudflare Worker under `/api/*` and `/uploads/*` via `nodejs_compat` and `httpServerHandler` from `cloudflare:node` ([server/src/worker.js](./server/src/worker.js)).
- **Database (Neon PostgreSQL Free)**: Connected over serverless HTTP/WebSocket via `@prisma/adapter-neon` and `@neondatabase/serverless` ([server/src/config/prisma.js](./server/src/config/prisma.js)).
- **Authentication**: Native Web Crypto `PBKDF2-SHA256` (100,000 iterations, ~0.5 ms CPU time — stays well under Workers Free's 10 ms CPU cap, while remaining backward-compatible with legacy bcrypt hashes) + JWT stored in `HttpOnly; Secure; SameSite=Lax` same-origin cookies on `*.workers.dev`.
- **Image Uploads**: Multer 2.x with `memoryStorage()` + pluggable [storageService.js](./server/src/services/storageService.js) targeting **Cloudflare R2** (`MEDIA_BUCKET`) in production and local disk in Node.js dev.

---

## 2. Free-Tier Limits & Operational Notes

### Cloudflare Workers Free ($0/month)
- **Requests**: 100,000 Worker requests/day (resets daily UTC). Static asset requests (`dist/`) are unlimited and free.
- **CPU Time**: 10 ms CPU time per Worker invocation (waiting on Neon network I/O does not count toward CPU time; native Web Crypto PBKDF2 runs outside JS CPU limits).
- **Bundle Size**: 3 MiB compressed limit (current Z7 bundle is **~1.42 MiB gzipped** — well within limit).
- **Subdomain**: Free `https://z7-clothes-factory.<your-subdomain>.workers.dev` with automatic HTTPS.
- **Rate Limiting Note**: Workers in-memory rate limiting is per isolate; for strict global rate limiting across regions, Cloudflare WAF free rules can be added in the Cloudflare dashboard.

### Neon PostgreSQL Free ($0/month)
- **Storage**: 0.5 GB (512 MB) per project.
- **Compute**: 100 CU-hours/month (autoscaling up to 2 CU, scale-to-zero after 5 minutes of inactivity).
- **Cold Starts**: After 5 minutes of inactivity, the first database query wakes the Neon compute (~300–800 ms latency).
- **Service Interruption Risk**: If monthly CU-hours or storage limits are exceeded on the Free plan, Neon suspends compute until the next billing cycle or upgrade.

### Cloudflare R2 Free Tier (Optional — for Permanent Product & Manufacturing Image Uploads)
- **Free Quota**: 10 GB storage/month, 1 million Class A operations (writes)/month, 10 million Class B operations (reads)/month, $0 egress.
- **Important Requirement**: Cloudflare requires a payment method (card/PayPal) on file to activate R2, even when usage stays 100% within the $0 free tier.
- **Without R2**: All 29 original Z7 product & editorial images (bundled in Vite `dist/`) work with zero R2 setup; only new runtime image uploads return `503` until `MEDIA_BUCKET` is bound.

---

## 3. Step-by-Step Setup (Requires Your Accounts & Approval)

### Step A — Create Neon Free PostgreSQL Database
1. Sign up at [https://neon.tech](https://neon.tech) (Free Plan — no credit card required).
2. Create a new project (e.g., `z7-clothes-factory`, PostgreSQL 16, region closest to your users).
3. In the Neon Dashboard → **Connection Details**, copy **two** connection strings:
   - **Pooled connection string** (`-pooler` hostname, `?sslmode=require`) → used for `DATABASE_URL` in Cloudflare Workers.
   - **Direct connection string** (non-pooler hostname, `?sslmode=require`) → used when running `prisma migrate deploy`.

### Step B — Apply Existing Prisma Migrations & Seed Neon Database
Run these commands from your local machine (preserving your local database untouched):

```powershell
# 1. Apply migrations to Neon using the DIRECT connection string
$env:DATABASE_URL="postgresql://USER:PASSWORD@ep-your-project.region.aws.neon.tech/neondb?sslmode=require"
cd server
npx prisma migrate deploy

# 2. Seed initial roles, warehouses, 29 Z7 products, variants, services, blog, settings, and Super Admin
$env:SEED_ADMIN_EMAIL="admin@z7factory.com"
$env:SEED_ADMIN_PASSWORD="SetYourStrongAdminPasswordHere!"
npm run db:seed
cd ..
```

### Step C — Authenticate Wrangler with Your Cloudflare Account
1. Sign up at [https://dash.cloudflare.com](https://dash.cloudflare.com) (Free Plan — no credit card required for Workers).
2. Log in via Wrangler:
```powershell
npx wrangler login
```

### Step D — Configure Cloudflare Worker Secrets
Never put secrets in `wrangler.jsonc` or git. Set them using `wrangler secret put`:

```powershell
# 1. Neon POOLED connection string
npx wrangler secret put DATABASE_URL

# 2. Strong random JWT secret (32+ characters)
npx wrangler secret put JWT_SECRET

# 3. Your workers.dev URL (e.g. https://z7-clothes-factory.<your-subdomain>.workers.dev)
npx wrangler secret put CORS_ORIGIN
```

### Step E — (Optional) Enable Cloudflare R2 for Persistent Image Uploads
1. Enable R2 in Cloudflare Dashboard (free tier: 10 GB/mo).
2. Create the bucket:
```powershell
npx wrangler r2 bucket create z7-clothes-factory-media
```
3. Uncomment the `r2_buckets` block in [wrangler.jsonc](./wrangler.jsonc).

### Step F — Local Workers Test (Optional Before Deploying)
Copy `.dev.vars.example` to `.dev.vars`, fill in your Neon `DATABASE_URL` and `JWT_SECRET`, then run:
```powershell
npm run build
npm run dev:worker
```
Open `http://localhost:8787` to verify frontend + `/api/*` running in local Cloudflare `workerd`.

### Step G — Deploy to Free `*.workers.dev`
```powershell
npm run deploy:worker
```
Wrangler will build `dist/`, upload static assets, deploy the Express Worker, and print your live URL:
`https://z7-clothes-factory.<your-subdomain>.workers.dev`
