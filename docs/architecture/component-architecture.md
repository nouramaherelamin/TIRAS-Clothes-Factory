# Frontend & Backend Component Architecture

## Frontend (`src/`)
- `src/styles/tokens.css` & `src/index.css` — Centralized design tokens (brand palette, semantic status tokens, typography scale, spacing, radii, elevation, accessible `:focus-visible`).
- `src/components/ui/` — Reusable UI primitives (`PageHeader`, `StatusBadge`, `LoadingState`, `EmptyState`, `ErrorBanner`, `Modal`).
- `src/components/Layout/` — Public `Navbar` (with live search & customer session navigation) and `Footer`.
- `src/components/Admin/` — `AdminLayout` (5-group role-aware sidebar, live alert counter, Demo Mode badge) and `ProtectedRoute`.
- `src/context/` — `AuthContext` (staff RBAC + `can(perm)`), `CustomerAuthContext`, `CartContext` (variant-aware with `maxAvailable` stock enforcement).
- `src/api/client.js` — Single fetch client handling `credentials: 'include'`, JSON/FormData payloads, and normalized `ApiError`.
- `src/App.jsx` — Route-based code splitting via `React.lazy()` + `<Suspense>`, isolating Admin and secondary customer portal bundles from the initial public load.

## Backend (`server/src/`)
- `config/` — `runtime.js` (Node/Workers env abstraction), `env.js`, `prisma.js` (dual local/Neon client proxy), `roles.js` (7-role RBAC permission matrix).
- `middleware/` — `auth.js` (JWT HttpOnly cookie auth + `requireStaff`/`requireRole`/`requirePermission`), `rateLimit.js` (Workers-safe sliding-window limiter), `upload.js` (Multer 2.x memory storage + MIME/size whitelist), `errorHandler.js` (Zod, Prisma, Multer, and `AppError` normalization).
- `services/` — `inventoryService.js`, `notificationService.js`, `auditService.js`, `storageService.js`.
- `shared/` — `workflows.js` (explicit valid state transitions for Orders, Manufacturing Requests, and Production Stages).
- `routes/` — 13 domain route modules mounted under `/api/*`.
