# Deployment Architecture (Local & $0 Cloud Free Tier)

## Supported Environments

| Environment | Frontend | Backend | Database | Media Storage |
| --- | --- | --- | --- | --- |
| **Local Development** | Vite Dev Server (`localhost:5173+`, proxies `/api` & `/uploads`) | Node.js Express 5 (`localhost:4000`) | Local PostgreSQL or `prisma dev` (`localhost:51214`) | Local disk (`server/uploads/`) |
| **Cloudflare Workers Free ($0)** | Workers Static Assets (`dist/`, SPA fallback) | Express 5 via `cloudflare:node` `httpServerHandler` (`wrangler.jsonc`) | Neon PostgreSQL Free via `@prisma/adapter-neon` | Cloudflare R2 Free (`MEDIA_BUCKET`, optional) |

See [DEPLOYMENT_CLOUDFLARE_NEON.md](../../DEPLOYMENT_CLOUDFLARE_NEON.md) for step-by-step free-tier setup, limits, and secret configuration commands.
