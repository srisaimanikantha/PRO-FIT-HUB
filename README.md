<div align="center">

# 💪 PRO-FIT HUB

### BUILD YOUR BODY. UPGRADE YOUR PERFORMANCE.

A frontend portfolio e-commerce app for fitness supplements, gym apparel, footwear and equipment, built for the Indian market.

![Version](https://img.shields.io/badge/version-2.0.0-ff7a1a?style=for-the-badge)
![React](https://img.shields.io/badge/React-18.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5.4.21-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-6.30.6-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.169.0-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![Backend](https://img.shields.io/badge/backend-none-8a2be2?style=for-the-badge)
![Storage](https://img.shields.io/badge/storage-localStorage-gold?style=for-the-badge)

**`132 products` · `7 categories` · `33 brands` · `₹ INR pricing`**

</div>

---

## 📑 Table of Contents

- [Overview](#-overview)
- [Tech Stack](#-tech-stack)
- [Key Features](#-key-features)
- [Quick Start](#-quick-start)
- [Environment Variables](#-environment-variables)
- [Project Structure](#-project-structure)
- [Routes](#-routes)
- [Demo Accounts & Coupons](#-demo-accounts--coupons)
- [Client-Side Data (`localStorage`)](#-client-side-data-localstorage)
- [Image & Asset Pipeline](#-image--asset-pipeline)
- [Deployment](#-deployment)
- [Portfolio Disclaimer](#-portfolio-disclaimer)

---

## 🔥 Overview

**PRO-FIT HUB** (`srisaimanikantha/PRO-FIT-HUB`, `v2.0.0`) is a frontend-only fitness e-commerce web application covering supplements, gym apparel, footwear and equipment. It runs **entirely in the browser** with `localStorage` persistence and no backend.

Highlights:

- 🛒 Full shopping flow: browse → quick view → cart → coupons → checkout → invoice
- 🎬 CSS 3D animations, a custom velocity-aware desktop cursor and lazy-loaded Three.js WebGL product viewing
- 🤖 Dual AI shopping assistants that work **offline by default**, with optional serverless proxy support
- 🧾 GST-style invoicing and customer order cancellation with automatic stock restoration
- 🛡️ Role-protected Admin Dashboard for catalog, orders and users
- 📱 Responsive from `320px` phones up to `4K` TVs, including keyboard D-pad spatial focus navigation

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React `18.3.1`, React Router DOM `6.30.6`, Context API + Hooks, HTML5, CSS3 |
| **Styling** | Vanilla CSS with `tokens.css` design tokens and mobile-first `responsive.css` (`320px` → `4K`), keyboard D-pad spatial focus navigation |
| **Build & Tooling** | Vite `5.4.21`, `@vitejs/plugin-react` `4.7.0` |
| **Icons** | `lucide-react` `0.460.0`, wrapped uniformly in `src/components/Icon.jsx` |
| **3D & Motion** | CSS 3D transforms and keyframes, `IntersectionObserver`, custom mouse parallax (`Hero.jsx`), lazy-loaded `three` `0.169.0`, `@react-three/fiber` `8.18.0`, `@react-three/drei` `9.122.0` |
| **Image Tooling** | `sharp` `0.35.6` (CLI scripts for `800x800` WebP conversion and background-removed hero cutouts) |
| **Hosting** | Static SPA rewrites via `vercel.json` and `public/_redirects` |

> **No backend. No Tailwind. No Bootstrap.**

---

## ✨ Key Features

<details open>
<summary><b>1. Hero Experience</b> (<code>Hero.jsx</code>)</summary>

<br>

| Component | Description |
|---|---|
| `ArenaBackground.jsx` | Dual volumetric spotlight beams (purple and orange), opacity-cycling radial aura (`purple → orange → cyan`), gold dust particles, glossy arena floor, desktop cursor spotlight/trail and a text-readability scrim |
| `FeaturedSpotlight.jsx` | 3.5s auto-rotating centerpiece cycling through 6 category best-sellers: `PROTEIN`, `CREATINE`, `PRE-WORKOUT`, `SHOES`, `CLOTHING`, `EQUIPMENT`. Uses transparent WebP hero cutouts (glossy circular disc fallback), glowing circular platform, mirrored reflection, synced info tag (`₹` price, discount badge, `SHOP` CTA), dot controls and floating corner satellites (`4` desktop / `3` tablet / `2` mobile) |
| `PowerRoll.jsx` | Dual opposite-direction infinite marquees (`PROTEIN POWER` and `CREATINE POWER`) synced live with `StoreContext` |

</details>

<details open>
<summary><b>2. Storefront & Catalog</b> (<code>Home.jsx</code>, <code>Shop.jsx</code>, <code>ProductDetails.jsx</code>)</summary>

<br>

- **7 Categories** in a 3D tilt Bento Grid (`CategoryCard.jsx`): Protein, Performance, Health, Clothing, Shoes, Equipment, Accessories, plus a Shop All CTA
- **33 Fitness Brands** in a 3D gradient Brand Showcase (`BrandShowcase.jsx`) with group tabs, spotlight cards, top-3 product chips and "+N more" filtering
- **132 Catalog Products** (`src/data/products.js`) with search, category / brand / price / dietary filters, sort controls, quick view, wishlist and a Mini-Cart Drawer
- **3D Product Viewer** (`Product3DViewer.jsx` + optional `ProductGLBCanvas.jsx`):
  - Drag-to-rotate, zoom, auto-rotate toggle and angle snaps
  - Optional WebGL rendering of `/public/models/<slug>.glb`
  - Falls back cleanly to CSS 3D drag-to-rotate multi-angle viewing when no `.glb` exists

</details>

<details open>
<summary><b>3. Custom Power Cursor</b> (<code>PowerCursor.jsx</code>)</summary>

<br>

Active on **desktop fine-pointer devices only** (`(hover: hover) and (pointer: fine)`):

- Velocity-stretching glass ring and spark comet trail
- Click shockwaves
- Magnetic pull on **Add to Cart** buttons
- `data-cursor` context morphing: `VIEW`, `DRAG`, `PAUSE`, wishlist heart and a disabled state
- Auto-hidden inside inputs and selects

</details>

<details open>
<summary><b>4. Dual AI Assistant System</b> (<code>src/ai/</code>)</summary>

<br>

| Assistant | Files | Scope & Behavior |
|---|---|---|
| **Product-Scoped AI** | `productAssistant.js`, `aiProvider.js` | Lives on `/product/:id`. Answers strictly from the active product's JSON (ingredients, nutrition, usage, pricing, FAQs) with **zero cross-product leakage** and non-medical supplement disclaimers. Runs offline via `LocalProvider`, or through an optional serverless proxy (`VITE_AI_ENDPOINT`) |
| **Site-Wide Shopping AI** | `siteAssistant.js`, `siteAiProvider.js`, `SiteChatWidget.jsx` | Floating chat widget on `/` and `/shop`. Handles budget queries, category/goal recommendations, coupon help and order lookup, with clickable embedded product cards (`View` / `Add to cart`). Optional proxy via `VITE_SITE_AI_ENDPOINT` |

</details>

<details open>
<summary><b>5. Checkout, Orders, Cancellation & Invoices</b></summary>

<br>

- **Cart & Promo Coupons** (`src/data/coupons.js`): `FIT500`, `WELCOME10`, `BEAST15`, `GEAR200`
- **Simulated Checkout** (`/checkout`):
  - **UPI**: ID validation or app chips
  - **Credit / Debit Card**: Luhn check and future-expiry check. The full card number and CVV are **never persisted**; only the masked last-4 and card type are stored
  - **Net Banking**
  - **Cash on Delivery**
- **Thank-You Page** (`/order-success/:orderId`): 3D spinning gold/green checkmark coin, confetti bursts, PRO Points summary, live delivery timeline stepper, and copyable Order ID / TXN ID
- **Invoice** (`/invoice/:orderId`): printable GST-style receipt view
- **Profile & Order Cancellation** (`/profile`):
  - Filterable Order History: `All`, `Active`, `Delivered`, `Cancelled`
  - Expandable status timeline
  - Modal cancellation for `confirmed` / `processing` orders, which **automatically restores product stock**

</details>

<details open>
<summary><b>6. Role-Based Auth & Admin Dashboard</b> (<code>AuthContext.jsx</code>, <code>AdminDashboard.jsx</code>)</summary>

<br>

Protected `/admin` route with:

- Clickable KPI stat cards
- Product catalog table with a **missing-image filter**
- `AdminProductEditModal.jsx` with custom base64 image upload
- Delete confirmation with a **6-second Undo toast**
- Quick stock and price controls
- Order status workflow (`AdminViewOrderModal.jsx`)
- User management (`AdminUserDrawer.jsx`)

</details>

---

## 🚀 Quick Start

**Prerequisites:** Node.js 18+ and npm.

```bash
# 1. Clone the repository
git clone https://github.com/srisaimanikantha/PRO-FIT-HUB.git
cd PRO-FIT-HUB

# 2. Install dependencies
npm install

# 3. Start the dev server
npm run dev
```

Open the URL printed by Vite (typically `http://localhost:5173`).

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run check-images` | Audit missing product photos and regenerate `IMAGE_CHECKLIST.md` (`scripts/check-images.js`) |
| `npm run import-images` | Fuzzy-match raw files from `incoming-images/`, convert to `800x800` WebP via `sharp`, move originals to `incoming-images/done/` (`scripts/import-images.js`) |
| `npm run make-cutouts` | Remove light/white backgrounds using `sharp` edge flood-fill and write transparent WebPs to `public/images/hero-cutouts/` (`scripts/make-cutouts.js`) |

---

## 🔐 Environment Variables

Both variables are **optional**. Without them, both AI assistants run fully offline using their local providers.

Create a `.env` file in the project root:

```env
# Optional: serverless proxy for the product-scoped AI (/product/:id)
VITE_AI_ENDPOINT=https://your-proxy.example.com/api/product-ai

# Optional: serverless proxy for the site-wide shopping AI (/ and /shop)
VITE_SITE_AI_ENDPOINT=https://your-proxy.example.com/api/site-ai
```

| Variable | Used By | Default Behavior When Unset |
|---|---|---|
| `VITE_AI_ENDPOINT` | `src/ai/aiProvider.js` | Falls back to `LocalProvider` (offline, product-JSON only) |
| `VITE_SITE_AI_ENDPOINT` | `src/ai/siteAiProvider.js` | Falls back to the offline local site assistant |

> ⚠️ **Never put secret API keys in `VITE_*` variables.** Vite embeds them in the client bundle. Keep provider keys inside your serverless proxy.

---

## 🗂️ Project Structure

> Representative layout based on the files referenced in this project.

```text
PRO-FIT-HUB/
├── incoming-images/              # Drop raw product photos here (done/ holds processed originals)
├── public/
│   ├── _redirects                # SPA rewrite (Netlify-style hosts)
│   ├── images/
│   │   ├── products/             # 131 square 800x800 WebP photos (+ CREDITS.md, IMAGE_CHECKLIST.md)
│   │   └── hero-cutouts/         # 112 transparent hero cutouts (+ manifest.json)
│   └── models/                   # Optional <slug>.glb 3D product models
├── scripts/
│   ├── check-images.js           # Audit missing photos, regenerate checklist
│   ├── import-images.js          # Fuzzy-match + convert to 800x800 WebP
│   └── make-cutouts.js           # Background removal → transparent WebP
├── src/
│   ├── ai/
│   │   ├── productAssistant.js   # Product-scoped assistant logic
│   │   ├── aiProvider.js         # LocalProvider / proxy provider (VITE_AI_ENDPOINT)
│   │   ├── siteAssistant.js      # Site-wide shopping assistant logic
│   │   └── siteAiProvider.js     # Local / proxy provider (VITE_SITE_AI_ENDPOINT)
│   ├── components/
│   │   ├── Icon.jsx              # lucide-react wrapper
│   │   ├── Hero.jsx
│   │   ├── ArenaBackground.jsx
│   │   ├── FeaturedSpotlight.jsx
│   │   ├── PowerRoll.jsx
│   │   ├── CategoryCard.jsx
│   │   ├── BrandShowcase.jsx
│   │   ├── Product3DViewer.jsx
│   │   ├── ProductGLBCanvas.jsx  # Lazy-loaded Three.js canvas
│   │   ├── ProductImage.jsx      # Image with gradient fallback
│   │   ├── PowerCursor.jsx
│   │   ├── SiteChatWidget.jsx
│   │   ├── TopBar.jsx
│   │   ├── AdminProductEditModal.jsx
│   │   ├── AdminViewOrderModal.jsx
│   │   └── AdminUserDrawer.jsx
│   ├── context/
│   │   ├── AuthContext.jsx       # Users + session + role guards
│   │   └── StoreContext.jsx      # Products, cart, wishlist, orders, coupons
│   ├── data/
│   │   ├── products.js           # 132-product catalog
│   │   └── coupons.js            # Promo codes
│   ├── pages/
│   │   ├── Home.jsx
│   │   ├── Shop.jsx
│   │   ├── ProductDetails.jsx
│   │   ├── AdminDashboard.jsx
│   │   └── ...                   # Cart, Checkout, OrderSuccess, Invoice, Login, Register, Profile
│   ├── styles/
│   │   ├── tokens.css            # Design tokens
│   │   └── responsive.css        # Mobile-first 320px → 4K
│   ├── App.jsx                   # Route table
│   └── main.jsx
├── index.html
├── package.json
├── vercel.json                   # SPA rewrite (Vercel)
└── vite.config.js
```

---

## 🧭 Routes

Defined in `src/App.jsx`:

| Route | Page | Access |
|---|---|---|
| `/` | Home (hero, categories, brands, site AI widget) | Public |
| `/shop` | Shop catalog with search, filters, sort, quick view | Public |
| `/product/:id` | Product details, 3D viewer, product-scoped AI | Public |
| `/cart` | Cart and promo coupons | Public |
| `/checkout` | Simulated checkout (UPI / Card / Net Banking / COD) | Public |
| `/order-success/:orderId` | Thank-you page and delivery timeline | Public |
| `/invoice/:orderId` | Printable invoice | Public |
| `/login` | Sign in | Public |
| `/register` | Create account | Public |
| `/profile` | Order history, timeline and cancellation | 🔒 Protected (signed-in) |
| `/admin` | Admin Dashboard | 🛡️ Admin Protected |
| `*` | Fallback (not found) | Public |

---

## 🔑 Demo Accounts & Coupons

### Demo Accounts

| Role | Email | Password | Redirects To |
|---|---|---|---|
| **Admin** | `Mani@admin.com` | `admin123` | `/admin` |
| **User** | `Mani@user.com` | `user123` | `/` |

> These credentials are published here for demo purposes only. They are not hard-wired into any UI.

### Promo Coupons

| Code | Defined In |
|---|---|
| `FIT500` | `src/data/coupons.js` |
| `WELCOME10` | `src/data/coupons.js` |
| `BEAST15` | `src/data/coupons.js` |
| `GEAR200` | `src/data/coupons.js` |

---

## 💾 Client-Side Data (`localStorage`)

All persistence is browser-local. Clearing site data resets the app to its seeded state.

| Source | Keys |
|---|---|
| `AuthContext.jsx` | `pfh_v2_users`, `pfh_v2_current_user` |
| `StoreContext.jsx` | `pfh_v2_products`, `pfh_v2_coupons`, `pfh_v2_cart`, `pfh_v2_wishlist`, `pfh_v2_orders`, `pfh_v2_orders_v3_migrated`, `pfh_v2_orders_v4_migrated`, `pfh_v2_applied_coupon`, `pfh_v2_dark_sections`, `pfh_v2_newsletter` |
| `TopBar.jsx` | `pfh_v2_topbar_dismissed` |

<details>
<summary>Reset all app data</summary>

<br>

Run in the browser console:

```js
Object.keys(localStorage)
  .filter((k) => k.startsWith('pfh_v2_'))
  .forEach((k) => localStorage.removeItem(k));
location.reload();
```

</details>

---

## 🖼️ Image & Asset Pipeline

| Asset | Location | Current Count |
|---|---|---|
| Square `800x800` WebP product photos | `public/images/products/` (+ `CREDITS.md`, `IMAGE_CHECKLIST.md`) | **131** |
| Transparent hero cutouts | `public/images/hero-cutouts/` (+ `manifest.json`) | **112** |
| Optional 3D models | `public/models/<slug>.glb` | Optional |

Products without a photo render a clean gradient fallback through `ProductImage.jsx`.

**Typical workflow for adding product photos:**

```bash
# 1. Drop raw images into incoming-images/
# 2. Convert and match them to products
npm run import-images

# 3. Generate transparent cutouts for the hero spotlight
npm run make-cutouts

# 4. See what's still missing
npm run check-images
```

---

## 🌐 Deployment

PRO-FIT HUB is a static SPA and deploys to any static host.

```bash
npm run build     # outputs to dist/
```

- **Vercel:** `vercel.json` already contains the SPA rewrite
- **Netlify / Cloudflare Pages:** `public/_redirects` handles client-side routing
- If you use the optional AI proxies, deploy them separately and set `VITE_AI_ENDPOINT` / `VITE_SITE_AI_ENDPOINT` at build time

---

## ⚠️ Portfolio Disclaimer

**PRO-FIT HUB is a portfolio / demonstration project and not a real store.**

- All **brand names, product listings, prices, discounts and nutrition details** are simulated sample data
- **Payments are simulated.** No real transactions are processed and no payment gateway is connected. Card numbers and CVVs are never persisted
- **Orders, invoices, authentication and admin features** are frontend-only flows backed by browser `localStorage`. There is no server, database or real security. Do not enter real credentials or personal data
- **Supplement information** is not medical advice. Consult a qualified professional before starting any supplement or training program
- Brand names and trademarks belong to their respective owners and are used for demonstration only. See `public/images/products/CREDITS.md` for image credits

---

<div align="center">

**PRO-FIT HUB: YOUR FITNESS. YOUR POWER. YOUR STORE.**

</div>
