# Authorization & 7-Role RBAC Matrix

All permissions are enforced server-side via `authenticate`, `requireStaff`, `requireRole`, and `requirePermission` middleware (`server/src/middleware/auth.js`).

| Role | Dashboard & Reports | Inventory & Products | Orders & Customers | Mfg. Requests | Production | Quality Control | Deliveries | Users, Content & Settings |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **SUPER_ADMIN** | Full | Full | Full | Full | Full | Full | Full | Full |
| **INVENTORY_MANAGER** | Read | Full | — | — | — | — | — | — |
| **SALES_MANAGER** | Read | Read | Full (+Messages) | Full | — | — | — | — |
| **PRODUCTION_MANAGER** | Read | Inv Read | — | Full | Full | Read | — | — |
| **QUALITY_INSPECTOR** | Read | — | Orders Read | — | Read | Full | — | — |
| **DELIVERY_MANAGER** | Read | — | Orders Read/Write | — | — | — | Full | — |
| **CUSTOMER** | — | Public Catalog | Own Orders Only | Own Requests Only | — | — | — | — |
