# TIRAZ — Brand Identity Restoration & Authentication Redesign

**Date**: December 2026  
**Official Brand Identity**: **TIRAZ**

---

## 1. Brand Assets Restored

- **Primary Wordmark (`src/assets/images/Logo.png`)**: Restored the original transparent PNG **TIRAZ** serif wordmark with the crimson tailoring needle & thread motif across Navbar, Footer, Admin Control Center sidebar, Customer Login, Customer Registration, and Staff Login.
- **Browser Favicon (`public/favicon.svg`)**: Restored directly from the official `src/assets/L.svg` TIRAZ needle monogram.
- **Atelier Textile Backdrop (`src/assets/images/P1.jpg`)**: Subtle right-edge luminosity-blended tailoring texture layered behind the dark burgundy-chocolate brand panel in the authentication split-screen layout.
- **Cleanup**: Removed the unapproved `src/assets/images/z7-logo.svg` file and restored all public-facing page titles, meta tags, copy, copyright, and demo hub headings to **TIRAZ** without altering internal database schemas, API routes, or backend identifiers.

---

## 2. Color Palette & Typography

| Token / Element | Value | Usage |
| --- | --- | --- |
| Deep Burgundy-Chocolate | `#2B0C10` → `#1D0709` → `#130406` | Brand panel luxury atelier gradient |
| Primary TIRAZ Burgundy | `#5A0F14` / `#651218` | Primary CTA buttons, eyebrows, card left accents, focus rings |
| Antique Gold Accent | `#C8A26A` / `#DFC08E` | Italic serif headline accent, hairline dividers, card borders, icons |
| Warm Ivory Silk | `#F5EFE6` / `#F1E9DD` | Right authentication panel silk-highlight background |
| Cream Card Surface | `#FCF9F4` | Centered authentication card with `1px solid rgba(196,162,110,0.5)` |
| Editorial Serif Display | `var(--font-serif, 'Playfair Display', Georgia, serif)` | Split-panel hero headlines & card titles |
| Clean UI Sans / Body | `var(--font-sans)`, `var(--font-body)` | Labels, feature descriptions, buttons, form controls |

---

## 3. Updated Components & Pages

- `src/styles/auth.css` — TIRAZ split-screen layout, responsive tablet/mobile grids, frosted burgundy-espresso feature cards, gold-bordered ivory auth card, interactive demo card, and CSS animations with `prefers-reduced-motion` support.
- `src/components/Auth/AuthSplitLayout.jsx` — Shared `AuthSplitLayout` and `InteractiveDemoCard` (queries `GET /api/demo/status` and triggers server-side `POST /api/demo/login` without hardcoded credentials).
- `src/pages/CustomerLogin.jsx` — TIRAZ Client Portal (`Crafted with Precision. Made for Your Brand.`), 4 client feature cards, 3-column capability strip, password visibility toggle, validation, and **Customer Demo Account** (`ISOLATED DEMO`).
- `src/pages/admin/AdminLogin.jsx` — TIRAZ Factory Control Center (`Precision Behind Every Production.`), 4 operational feature cards, 3-column capability strip, and **Staff Demo Account** (`LIMITED READ-ONLY DEMO`).
- `src/pages/CustomerRegister.jsx` — TIRAZ Client Registration (`Start Your Partnership with TIRAZ.`), preserving existing 4 fields (`fullName`, `email`, `password`, `confirmPassword`) with dual password toggles and validation.
- Storefront & Admin Brand Restoration: `index.html`, `public/favicon.svg`, `src/App.jsx`, `Navbar.jsx`, `Footer.jsx`, `AdminLayout.jsx`, `CTA.jsx`, `About.jsx`, `Shop.jsx`, `Services.jsx`, `Portfolio.jsx`, `ProductDetails.jsx`, `Contact.jsx`, `Checkout.jsx`, `CustomManufacturing.jsx`, `NotFound.jsx`, `DemoAccess.jsx`, `AdminDashboard.jsx`, `AdminSettings.jsx`.

---

## 4. Animations & Motion Design

All animations are pure CSS keyframes and transitions (zero extra runtime library overhead) and respect `@media (prefers-reduced-motion: reduce)`:

- **Page & Panel Entrance**: `tirazFadeIn` (full shell), `tirazSlideInLeft` (brand panel), `tirazFadeUp` (auth card).
- **Staggered Feature Cards**: 4 feature cards animate sequentially (`80ms`, `150ms`, `220ms`, `290ms` delays) with subtle horizontal hover lift and gold border highlight.
- **Decorative Atelier Motion**: Slow, subtle `tirazThreadDrift` (20s alternate) on the lightweight SVG tailoring thread curves.
- **Interactive Feedback**: Smooth input focus glow, eye-toggle scale feedback, `tirazSpin` loading indicator inside buttons during authentication, `tirazAlertIn` error appearance, and subtle Demo Card hover lift.

---

## 5. Verified Screenshots (Desktop 1440×900 & Mobile 390×844)

All 6 views were captured and visually inspected in live headless Chrome with `0px` horizontal overflow:

- Customer Login Desktop & Mobile (`dual_auth_customer_login_desktop.png`, `dual_auth_customer_login_mobile.png`)
- Staff Login Desktop & Mobile (`dual_auth_staff_login_desktop.png`, `dual_auth_staff_login_mobile.png`)
- Customer Registration Desktop & Mobile (`dual_auth_register_desktop.png`, `dual_auth_register_mobile.png`)

---

## 6. Test & Security Verification Results

| Verification Suite | Result | Details |
| --- | --- | --- |
| `npm run build` | **PASS** (`805ms`, 0 errors) | Clean Vite production build with code-split `AuthSplitLayout` chunk |
| `npm run lint` | **PASS** (`0 errors`, 22 existing advisories) | Zero new warnings introduced |
| `npm run test:server` | **16 / 16 PASS** (`9.85s`) | Backend unit tests + full PostgreSQL E2E workflows |
| Live Chrome Dual Auth E2E | **16 / 16 PASS** | `/admin` redirect guard, invalid login errors, password toggle, Customer Demo → `/account` + reload persistence, Staff Demo → `/admin` + `DEMO MODE (LIMITED)` badge + `403` on `/api/users` & mutations, logout, registration validation, `0px` mobile/desktop overflow |
| Live Chrome Demo Security Suite | **11 / 11 PASS** | Customer data isolation, Staff Demo read-only enforcement, safe `POST /api/demo/reset` |

---

## 7. Remaining Limitations

- Internal technical identifiers (such as `demo.customer@z7factory.com`, `demo.staff@z7factory.com`, and `Z7-ORD-*` / `Z7-MFG-*` code prefixes in the backend database/seed) were intentionally preserved per instructions not to alter internal models, routes, or business logic.
- `InteractiveDemoCard` automatically hides when `ENABLE_DEMO_MODE` is disabled in production (`NODE_ENV=production` defaults to disabled unless explicitly enabled).
