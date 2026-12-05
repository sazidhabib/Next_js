# E-Commerce Platform Architecture & Design Specification

- **Date**: 2026-12-05
- **Status**: Validated Design
- **Target Workspace**: `d:\Github\glossory_type` (Next.js 16.2.9, React 19.2.4, TypeScript 5, Tailwind CSS 4)

---

## 1. Understanding Summary

- **What Is Being Built**: A single-store **D2C e-commerce platform** built on the existing Next.js 16 + TypeScript + Tailwind CSS 4 starter, backed by **PostgreSQL** and deployed via **Docker Compose on a self-hosted VPS**.
- **Why It Exists**: To launch a live online store starting with **women's beauty products** and **multivitamins**, architected from day one to expand smoothly into adjacent lifestyle and daily-needs categories (skincare, haircare, wellness, mother & baby, organic/grocery essentials) with category-specific product attributes.
- **Who It Is For**:
  - **Shoppers in Bangladesh**: Mobile-first customers browsing products, checking out as guests or registered users in **BDT (৳)** with **Cash on Delivery (COD)** or local digital payments (**SSLCommerz / bKash / Nagad**), and tracking order status.
  - **Store Admins**: Operators managing categories, dynamic category attributes, products/variants, inventory, expiry dates, and order fulfillment through a built-in **Admin Panel**.
- **V1 Core Scope**:
  - **Storefront**: Home page, nested category browsing, attribute-driven filtering, full-text search, product detail pages (variants, ingredients, usage, expiry awareness), persistent cart, single-page BD checkout (Inside/Outside Dhaka shipping), public order tracking, and customer accounts.
  - **Built-in Admin Panel**: Overview dashboard (sales, low-stock & expiring-soon alerts), Category & Attribute Studio, Product & Variant Manager, and Orders & Shipping management.
- **Key Constraints**:
  - Single-VPS Docker hosting for predictable flat monthly cost and full infrastructure control.
  - Bangladesh market requirements: BDT currency (`price_paisa` integer storage), BD mobile phone validation (`01[3-9]XXXXXXXX`), Inside/Outside Dhaka delivery zones, and COD verification/abuse controls.
  - Beauty & wellness domain needs: variant axes (shade, size, capsule count), structured product info (ingredients, dosage/how to use, safety disclaimers), and batch/expiry tracking.
- **Explicit Non-Goals (Deferred Past V1)**:
  - Multi-vendor marketplace, commissions, or third-party dropshipping.
  - International shipping or multi-currency pricing.
  - Automated courier booking APIs (Pathao/Steadfast/RedX — abstracted via a `CourierAdapter` boundary for V2).
  - Customer reviews/ratings, loyalty/referral points, flash-sale engines, routine/bundle builders, and native iOS/Android mobile apps.

---

## 2. Non-Functional Requirements & Explicit Assumptions

- **Scale**: Launch target of ~50–500 products, 2–10 categories, and up to ~5,000 monthly orders, served comfortably on a single mid-tier VPS (2–4 vCPU, 4–8 GB RAM).
- **Performance**: Mobile-first storefront optimized for Bangladesh 4G networks (`< 2s` initial page load target via React Server Components, selective caching, compressed WebP/JPEG images, and indexed PostgreSQL queries).
- **Security & Privacy**:
  - Automatic HTTPS via Caddy reverse proxy.
  - Argon2id password hashing and database-backed HTTP-only session cookies.
  - Strict `ADMIN` vs. `CUSTOMER` role-based access control (RBAC) enforced on all Admin actions and API endpoints.
  - Zod schema validation on all inputs and parameterized Drizzle ORM queries.
  - Server-side price, shipping, and stock validation; no raw payment card/wallet credentials stored on the application server.
  - COD abuse protection via IP/phone rate limiting, phone blocklisting, and dual-key order tracking.
- **Reliability & Availability**:
  - Docker Compose restart policies (`unless-stopped`) and `/api/health` container healthchecks.
  - ACID PostgreSQL transactions with row-level locking (`SELECT ... FOR UPDATE`) for stock integrity.
  - Strictly idempotent payment webhook (IPN) handling.
  - Automated daily `pg_dump` backups synced off-VPS (e.g., Cloudflare R2 / S3).
- **Maintenance & Ownership**: Maintained by a solo developer or small team — favoring a cohesive Modular Monolith over distributed services.
- **Explicit Defaults & Assumptions**:
  - **Language**: English-only UI for V1, structured cleanly for future Bangla (`bn`) i18n.
  - **Media Storage**: S3-compatible storage adapter configured via environment variables so deployments can use either a local VPS **MinIO** container or **Cloudflare R2**.
  - **Online Payment Gateway**: **COD + SSLCommerz** (covering bKash, Nagad, Rocket, and local cards in one integration) behind a `PaymentAdapter` interface, allowing direct bKash/Nagad merchant APIs to be added later without changing checkout core.
  - **Compliance Disclaimers**: Multivitamins and beauty products display ingredient lists, usage/dosage directions, expiry/shelf-life information, and standard wellness disclaimers (not medical advice).

---

## 3. Decision Log

| # | Decision | Alternatives Considered | Why Chosen |
|---|---|---|---|
| D1 | Single-store D2C model | Multi-vendor marketplace, dropshipping, prototype | Direct control over beauty/supplement authenticity, inventory, and customer trust |
| D2 | Bangladesh market (BDT ৳), COD + local digital payments (SSLCommerz/bKash/Nagad) | International/Stripe, COD-only | Matches target shoppers and Inside/Outside Dhaka delivery reality |
| D3 | Flexible category expansion across adjacent lifestyle & daily-needs verticals | Beauty-only fixed schema, generic unstructured catalog | Supports starting with beauty + multivitamins and adding skincare, baby care, organic essentials cleanly |
| D4 | V1 = Core Storefront + Built-in Admin Panel | Guest-only MVP, full-featured launch with reviews/loyalty, headless SaaS | Delivers a complete sellable store without bloating V1 |
| D5 | Self-hosted VPS via Docker + PostgreSQL | Managed serverless (Vercel/Neon), separate cloud backend | Flat predictable cost and full infrastructure control |
| D6 | Defaults: English-only V1 (i18n-ready) + S3-compatible media adapter | Bilingual V1; hard-coded local disk paths | Keeps V1 fast to ship while avoiding lock-in for Bangla or R2/MinIO later |
| D7 | Modular Monolith in Next.js 16 + PostgreSQL | Medusa v2 headless engine, decoupled NestJS/Express API | Lower VPS overhead, shared TypeScript types, faster solo/small-team iteration |
| D8 | Drizzle ORM + Zod validation | Prisma ORM, raw SQL without typed schema | Smaller Docker build footprint and explicit SQL transaction/row-lock control |
| D9 | DB-backed HTTP-only sessions + Caddy reverse proxy | Stateless JWTs, manual Nginx + Certbot | Immediate session revocation, RBAC safety, and zero-config automatic HTTPS |
| D10 | Hybrid schema (`product_attribute_values` + JSONB `rich_sections_json`) | Pure JSONB documents, rigid per-category SQL tables | Fast indexed sidebar filtering alongside zero-migration category expansion |
| D11 | Integer currency (`price_paisa` = BDT × 100) + optional `batch_number` / `expiry_date` | Floating-point prices, no expiry tracking | Prevents rounding bugs and supports beauty/supplement shelf-life governance |
| D12 | Server-side SSLCommerz IPN + Validation API + 15-min `reserved_qty` hold | Trusting browser redirect callbacks, immediate permanent deduction on click | Prevents spoofed payment confirmations and handles dropped mobile 4G redirects |
| D13 | Immutable `order_items` snapshots + pluggable `PaymentAdapter` & `CourierAdapter` | Live foreign-key references for order prices, hardcoded gateway/courier logic | Keeps past invoices accurate when catalog changes and isolates V2 gateway/courier integrations |
| D14 | Single-page BD checkout + auto-rendered Admin attribute forms | Multi-step wizard checkout, hardcoded category forms | Reduces mobile checkout drop-off and makes new categories work end-to-end without UI code edits |
| D15 | Dual-key `/track` (`order_number + phone`) + rate-limited COD + expiry-gated sellability | Order-ID-only tracking, mandatory SMS OTP at launch | Protects customer privacy and prevents fake/expired orders without V1 SMS OTP costs |
| D16 | Vitest unit + real-PostgreSQL integration tests + focused Playwright E2E smoke suite | Mocked DB-only unit tests, heavy UI snapshot tests | Verifies the highest-risk money, concurrency, and webhook paths reliably |

---

## 4. System Architecture & Deployment Stack

The project is structured as a **Clean Modular Monolith** inside the existing Next.js 16 repository.

```mermaid
flowchart LR
  User["Shopper / Admin Browser"] --> Caddy["Caddy Reverse Proxy (Auto HTTPS)"]
  Caddy --> Next["Next.js 16 Modular Monolith"]
  Next --> DB[("PostgreSQL 16 (Drizzle ORM)")]
  Next --> Media["Media Adapter (MinIO / Cloudflare R2)"]
  Next --> Pay["Payment Adapter (SSLCommerz / COD)"]
```

### Application Structure

- **Route Groups (`app/`)**:
  - `app/(storefront)/`: Mobile-first customer pages using React Server Components and selective caching for fast 4G loads and SEO.
  - `app/(admin)/admin/`: Protected Admin Dashboard routes gated by server-side `ADMIN` session checks.
  - `app/api/`: External integration endpoints only — payment callbacks (`/api/payments/sslcommerz/ipn`, `success`, `fail`, `cancel`), authenticated image uploads (`/api/media/upload`), and `/api/health`.
- **Domain Modules (`src/modules/`)**:
  - `catalog`: Categories, brands, attribute definitions, products, variants, and search/filter queries.
  - `inventory`: Stock availability, `SELECT ... FOR UPDATE` reservations, deductions, restocks, and expiry alerts.
  - `cart`: Guest (`cart_token`) and authenticated (`user_id`) carts and login merge logic.
  - `checkout`: Server-side validation, BD phone rules, shipping calculation, and atomic order creation.
  - `orders`: Order lifecycle state machine, event timeline, invoice/packing slip data, and dual-key tracking.
  - `payments`: `PaymentAdapter` interface with `CodPaymentAdapter` and `SslCommerzPaymentAdapter`.
  - `shipping`: `shipping_zones` management and V2-ready `CourierAdapter` interface.
  - `auth`: Argon2id hashing, DB-backed HTTP-only sessions, and RBAC guards.
  - `media`: S3-compatible client supporting both MinIO (local VPS) and Cloudflare R2.
- **Boundary Rule**: UI components and Route Handlers/Server Actions interact strictly through module service functions validated with **Zod**; UI layers never issue raw database queries.

### Single-VPS Docker Compose Stack

- `web`: Next.js 16 standalone production container (`output: "standalone"`), exposing `/api/health`.
- `db`: PostgreSQL 16 with a persistent named volume (`pg_data`) and automated daily `pg_dump` backups synced to off-VPS object storage.
- `caddy`: Automatic Let's Encrypt HTTPS, HTTP/2/3 termination, gzip/zstd compression, and reverse proxy to `web`.
- `minio` *(optional profile)*: Local S3-compatible object storage if Cloudflare R2 is not used externally.

---

## 5. Extensible Catalog & Category Data Model

To launch with **women's beauty** and **multivitamins** and expand into adjacent categories (skincare, haircare, mother & baby, organic/grocery essentials) with **zero database migrations**, the catalog uses a **Hybrid Relational + Dynamic Attribute Schema**:

### Core Tables & Columns

- **`categories`**
  - `id`, `parent_id` (self-referencing FK for unlimited nesting), `slug` (unique), `name`, `description`, `banner_image`, `sort_order`, `is_active`, `created_at`
- **`brands`**
  - `id`, `slug` (unique), `name`, `logo_url`, `is_active`
- **`attribute_definitions`**
  - `id`, `code` (unique, e.g., `skin_type`, `form`, `weight_g`), `label`, `data_type` (`select | multi_select | boolean | number | text`), `options_json` (allowed choices for select types), `is_filterable`, `is_variant_axis`
- **`category_attributes`**
  - `category_id` (FK -> `categories.id`), `attribute_id` (FK -> `attribute_definitions.id`), `is_required`, `sort_order`
  - Child categories automatically inherit attributes assigned to ancestor categories.
- **`products`**
  - `id`, `slug` (unique), `name`, `brand_id`, `primary_category_id`, `status` (`DRAFT | ACTIVE | ARCHIVED`), `short_summary`, `media_json` (ordered image keys/alts), `rich_sections_json` (structured tabs such as *Key Ingredients*, *How to Use*, *Supplement Facts*, *Safety Disclaimer*), `created_at`, `updated_at`
- **`product_variants`**
  - `id`, `product_id`, `sku` (unique), `price_paisa` (integer BDT × 100), `compare_at_paisa` (nullable integer), `option_values_json` (e.g., `{"shade": "Rose Nude"}` or `{"count": "60 Capsules"}`), `stock_qty`, `reserved_qty`, `low_stock_threshold`, `batch_number` (nullable), `expiry_date` (nullable), `is_active`
- **`product_attribute_values`**
  - `product_id`, `attribute_id`, `value` (normalized text/number representation)
  - Composite index on `(attribute_id, value)` for sub-millisecond storefront sidebar filtering across any category.

### Category Expansion Examples (Zero Code / Zero Migration)

| Category | Inherited / Assigned Attributes (`category_attributes`) | Variant Axes (`option_values_json`) | Structured `rich_sections_json` Tabs |
|---|---|---|---|
| **Beauty → Skincare / Makeup** | `skin_type` (Dry/Oily/Combination), `paraben_free` (boolean), `concern` | `shade`, `volume_ml` | Key Ingredients, How to Use, Skin Patch Disclaimer |
| **Wellness → Multivitamins** | `form` (Tablets/Gummies/Capsules), `target_benefit` (Hair/Skin/Immunity), `age_group` | `pack_count` (30 / 60 / 90) | Supplement Facts, Dosage & Timing, Medical Disclaimer |
| **Future: Organic & Grocery** | `organic_certified` (boolean), `dietary_tag` (Sugar-Free/Gluten-Free), `origin` | `weight_g` (250g / 500g / 1kg) | Nutritional Profile, Storage Instructions |
| **Future: Mother & Baby** | `age_range` (0–6m / 6–12m), `fragrance_free` (boolean) | `pack_size` | Safety & Usage Guide, Ingredients |

---

## 6. Cart, Checkout, Payments & Order Flow

### Cart Persistence (`carts` & `cart_items`)
- Guests receive an HTTP-only `cart_token` cookie mapped to a `carts` row; authenticated customers map via `user_id`.
- On sign-in, guest `cart_items` merge automatically into the customer's active cart (capping quantities against available stock).
- Cart and checkout always read authoritative `price_paisa` and sellable stock (`stock_qty - reserved_qty`) from PostgreSQL — client-submitted prices are never trusted.

### Bangladesh Shipping & Courier Boundary (`shipping_zones`)
- Supports **Guest Checkout** and **Logged-In Saved Addresses** with strict Bangladesh mobile validation (`01[3-9]XXXXXXXX`) and District/Area selection.
- `shipping_zones` stores admin-configurable flat rates (seeded with **Inside Dhaka** and **Outside Dhaka**) plus an optional free-delivery order subtotal threshold.
- Orders record `courier_name` and `tracking_code` (entered manually by Admin in V1) behind a `CourierAdapter` interface ready for automated Pathao, Steadfast, or RedX APIs in V2.

### Transactional Checkout & Payment Adapter (`payments`)
- **`PaymentAdapter` Interface**: `initiatePayment(order)`, `verifyIpn(payload)`, `refundPayment(...)` with V1 implementations for **COD** and **SSLCommerz** (supporting bKash, Nagad, Rocket, and cards).
- **Cash on Delivery (COD) Flow**:
  1. Inside a single PostgreSQL transaction, lock variant rows (`SELECT ... FOR UPDATE`), verify each variant is `is_active`, non-expired, and has `stock_qty - reserved_qty >= qty`.
  2. Decrement `stock_qty`, create `orders` (`status = PENDING_CONFIRMATION`, `payment_method = COD`), snapshot `order_items`, and record an initial `order_events` entry.
- **Online Payment (SSLCommerz) Flow**:
  1. Inside a PostgreSQL transaction, lock variant rows, verify sellable stock, increment `reserved_qty` (15-minute hold), and create `orders` (`status = PENDING_PAYMENT`, `payment_method = SSLCOMMERZ`).
  2. Redirect shopper to the SSLCommerz checkout URL.
  3. On server-side **IPN webhook**, verify the payload against the **SSLCommerz Validation API**, confirm exact `total_paisa` and `BDT` currency match, insert/confirm `payments` (`gateway_txn_id` unique), decrement both `stock_qty` and `reserved_qty`, and transition the order to `CONFIRMED`.

### Order Snapshots & State Machine (`orders`, `order_items`, `order_events`)
- `order_items` snapshots `product_name`, `variant_label`, `sku`, `unit_price_paisa`, and `qty` so future product edits or deletions never alter historical invoices.
- **Order States**:
  - `PENDING_PAYMENT` -> `CONFIRMED` (or `CANCELLED` on payment failure / 15-min timeout, releasing `reserved_qty`)
  - `PENDING_CONFIRMATION` (COD) -> `CONFIRMED` (Admin confirms order) or `CANCELLED` (restores `stock_qty`)
  - `CONFIRMED` -> `PACKED` -> `SHIPPED` (attaches `courier_name` + `tracking_code`) -> `DELIVERED`
  - `DELIVERED` / `SHIPPED` -> `RETURNED` (restores `stock_qty` when restockable)

---

## 7. Storefront & Built-in Admin Panel Components

### Mobile-First Storefront (`app/(storefront)/`)
- **Home (`/`)**: Dynamic top-level category showcase (updates automatically as new categories are added), featured collections (*Beauty Bestsellers*, *Women's Multivitamins*), and Bangladesh trust badges (*100% Authentic*, *Cash on Delivery*, *Dhaka & Nationwide Delivery*).
- **Category & Search (`/c/[...slug]`, `/search`)**: Breadcrumbs, subcategory chips, PostgreSQL full-text search, price sorting, and a **data-driven filter sidebar** generated automatically from `category_attributes` for the active category.
- **Product Detail (`/p/[slug]`)**: Image gallery, interactive variant selector (shade/size/capsule count) with live BDT price & stock status, sticky mobile *Add to Cart / Buy Now* bar, and structured accordion tabs (*Ingredients*, *How to Use*, *Supplement Facts*, *Safety Disclaimer*).
- **Cart, Checkout, Tracking & Account (`/cart`, `/checkout`, `/track`, `/account`)**:
  - Slide-over cart drawer + dedicated `/cart` page.
  - Streamlined single-page BD checkout: Contact & Address -> Inside/Outside Dhaka Shipping -> COD or SSLCommerz.
  - Public `/track` lookup using `order_number` + phone number.
  - Customer `/account` for saved addresses and past order history.

### Built-in Admin Panel (`app/(admin)/admin/`)
- **Overview (`/admin`)**: Daily/monthly order counts, COD vs. Online revenue split, **Low-Stock Alerts** (`stock_qty <= low_stock_threshold`), and **Expiring-Soon Alerts** (variants within 60 days of `expiry_date`).
- **Category & Attribute Studio (`/admin/categories`, `/admin/attributes`)**: Create/reorder nested categories, define reusable attributes (`select`, `multi_select`, `boolean`, `number`, `text`), and link attributes to categories.
- **Product & Variant Manager (`/admin/products`)**: Auto-renders dynamic attribute inputs based on the selected `primary_category_id`, manages SKUs, `price_paisa`, stock, `batch_number`, `expiry_date`, and S3/MinIO image uploads.
- **Orders & Shipping (`/admin/orders`, `/admin/shipping`)**: Filter orders by status/payment method, confirm COD orders, transition statuses with courier tracking codes, generate printable packing slips/invoices, and edit Inside/Outside Dhaka shipping rates.

---

## 8. Security, Error Handling, Edge Cases & Testing Strategy

### Security & COD Abuse Prevention
- **Access Control & Validation**: Every Admin Server Action and API route enforces `session.user.role === "ADMIN"`, validates inputs with Zod, and uses Drizzle parameterized queries.
- **Upload Safety**: Media uploads validate allowed MIME types (`image/webp`, `image/jpeg`, `image/png`), enforce a 5 MB max file size, and store objects under randomized UUID keys.
- **COD Protection**: Checkout rate-limits submissions by IP and BD phone number, checks an Admin-managed phone blocklist, and requires **both** `order_number` and matching phone number on `/track` to prevent order enumeration.
- **Payment Integrity**: SSLCommerz IPN verifies transaction authenticity via SSLCommerz's Validation API and asserts exact `amount` (`total_paisa`) and `currency === "BDT"` before confirming.

### Edge Cases & Failure Recovery
- **Concurrent Overselling**: Row-level locks (`SELECT ... FOR UPDATE`) prevent two shoppers from buying the last unit simultaneously; shortages return an explicit per-item conflict message to the cart/checkout UI.
- **Webhook Retries & Drops**: Unique constraint on `payments.gateway_txn_id` plus state-machine transition guards make IPN retries idempotent; if the browser redirect fails on mobile 4G, the server-to-server IPN still confirms the order.
- **Abandoned Online Checkouts**: A lightweight scheduled task running every 5 minutes finds `PENDING_PAYMENT` orders older than 15 minutes, marks them `CANCELLED`, and decrements `reserved_qty`.
- **Expired Products**: Variants with `expiry_date <= CURRENT_DATE` are automatically excluded from checkout sellability and flagged in Admin alerts.
- **Backups & Monitoring**: Daily `pg_dump` backups synced off-VPS + `/api/health` wired to Docker healthchecks.

### Testing Strategy
- **Unit & Integration Tests (Vitest + Test PostgreSQL)**:
  - BDT `price_paisa` and Inside/Outside Dhaka shipping calculations (including free-shipping thresholds).
  - Dynamic category attribute inheritance and indexed filter queries across Beauty, Multivitamins, and newly added test categories.
  - Concurrency tests verifying `SELECT ... FOR UPDATE` prevents overselling on the last item in stock.
  - Reservation expiration job releasing `reserved_qty` after 15 minutes.
  - SSLCommerz IPN idempotency and amount-mismatch rejection.
- **End-to-End Tests (Playwright)**:
  - Mobile & desktop smoke journeys: Browse Category -> Filter by Dynamic Attribute -> Select Variant -> Add to Cart -> Complete COD Checkout -> Admin Confirm & Ship -> Public `/track` Verification.

---

## 9. High-Level V1 Implementation Phases

1. **Phase 1 — Foundation & Auth**: Docker Compose (`web`, `db`, `caddy`), Drizzle PostgreSQL schema & initial migrations, seed script, Argon2id + DB session auth & RBAC, `/api/health`.
2. **Phase 2 — Admin Catalog & Media**: `MediaAdapter` (MinIO/R2), Admin Category & Attribute Studio, dynamic Product & Variant CRUD (with `batch_number` & `expiry_date`).
3. **Phase 3 — Storefront Discovery**: Mobile-first Home, nested `/c/[...slug]` with data-driven attribute filters, full-text `/search`, and `/p/[slug]` variant & accordion UI.
4. **Phase 4 — Cart, Checkout, Payments & Orders**: Persistent cart + login merge, BD single-page checkout, `shipping_zones`, COD transactional flow, `SslCommerzPaymentAdapter` + IPN validation, `/track`, and Admin Order/Invoice workflow.
5. **Phase 5 — Hardening & Verification**: COD rate limiting/blocklist, 5-minute reservation expiry worker, Low-Stock & 60-day Expiry alerts, Vitest integration suite, Playwright E2E smoke tests, and VPS off-site `pg_dump` backup script.
