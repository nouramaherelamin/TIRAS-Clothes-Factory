# REST API Reference (`/api/*`)

All endpoints return JSON (`application/json`) except CSV report downloads (`text/csv`). Protected endpoints accept an `HttpOnly` cookie (`z7_auth_token`) or `Authorization: Bearer <token>`.

## Authentication & Demo
- `POST /api/auth/register` — Register customer account (`CUSTOMER` role).
- `POST /api/auth/login` — Customer/general login.
- `POST /api/auth/admin/login` — Staff-only login (rejects `CUSTOMER` with `403`).
- `POST /api/auth/logout` — Clear auth cookie.
- `GET /api/auth/session` — Silent session probe (`200 { user: null }` when signed out).
- `GET /api/auth/me` — Strictly authenticated user profile (`401` when signed out).
- `PATCH /api/auth/profile` / `PATCH /api/auth/password` — Update customer profile or password.
- `GET /api/demo/status` / `POST /api/demo/login` / `POST /api/demo/reset` — Isolated portfolio demo mode.

## Products & Inventory
- `GET /api/products`, `GET /api/products/:id`, `GET /api/products/categories` — Public catalog + filters (`category`, `search`, `size`, `color`, `minPrice`, `maxPrice`, `inStock`, `featured`).
- `POST /api/products`, `PATCH /api/products/:id`, `DELETE /api/products/:id` (archive), `POST /api/products/:id/variants`, `POST /api/products/:id/images` — Requires `products:write`.
- `GET /api/inventory`, `GET /api/inventory/warehouses`, `GET /api/inventory/transactions` — Requires `inventory:read`.
- `POST /api/inventory/:id/movements` (`STOCK_IN`, `STOCK_OUT`, `ADJUSTMENT`), `PATCH /api/inventory/:id` — Requires `inventory:write`.

## Orders, Manufacturing, Production, QC & Delivery
- `POST /api/orders`, `GET /api/orders/my`, `GET /api/orders/track/:orderNumber`, `POST /api/orders/:id/cancel` — Customer-isolated endpoints.
- `GET /api/orders`, `GET /api/orders/:id`, `PATCH /api/orders/:id/status` — Requires `orders:read` / `orders:write`.
- `POST /api/manufacturing` (multipart `referenceImages`), `GET /api/manufacturing/my`, `POST /api/manufacturing/:id/quotations/:qid/respond` — Customer custom manufacturing.
- `GET /api/manufacturing`, `PATCH /api/manufacturing/:id/status`, `POST /api/manufacturing/:id/quotations`, `POST /api/manufacturing/:id/convert-to-production` — Requires `manufacturing:read`/`write` or `production:write`.
- `GET/POST /api/production`, `PATCH /api/production/:id`, `POST /api/production/:id/materials`, `PATCH /api/production/materials/:materialId` — Requires `production:read`/`write`.
- `GET/POST /api/quality`, `PATCH /api/quality/:id` — Requires `quality:read`/`write`.
- `GET/POST /api/deliveries`, `PATCH /api/deliveries/:id` — Requires `deliveries:read`/`write`.

## Reports, Notifications, Content & Admin
- `GET /api/reports/dashboard`, `GET /api/reports/analytics`, `GET /api/reports/export?type=sales|inventory|movements|low_stock|overstock|quality|deliveries` — Requires `dashboard:read` / `reports:read`.
- `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/:id/resolve`, `POST /api/notifications/read-all`.
- `POST/GET/PATCH/DELETE /api/content/messages`, `/api/content/services`, `/api/content/blog`, `GET/PUT /api/content/settings`, `GET /api/content/audit-logs`.
- `GET/POST/PATCH /api/users`, `GET /api/users/roles`, `GET /api/users/customers`.
