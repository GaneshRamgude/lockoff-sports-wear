# LOCKOFF Sportswear — Full-Stack E-Commerce & Super Admin CMS

**Tagline:** LOCK IN. STAND OUT.  
**Brand Message:** Unlock your potential. Lock in your progress.  
**Base:** Andheri West, Mumbai (Online-first)

Built strictly from the **LOCKOFF Website Development Blueprint (16 pages)** and **LOCKOFF Final Marketing Presentation (13 pages)**, using the exact extracted original presentation logo (`/public/assets/lockoff-logo.png`) and the six illustrative product assets (`/public/assets/products/*.png`).

---

## Key Capabilities Implemented

### 1. Customer Storefront & Signature Experiences
- **Dynamic Theme Engine:** Jet Black `#080808`, Electric Orange `#FF5100`, Neon Lime `#B6FF00`, White `#FFFFFF`, Charcoal `#242424`, Anton/Oswald/Barlow Condensed + Inter/Poppins typography, section reordering & visibility controlled from Super Admin.
- **Catalogue (`/shop`, `/product/[slug]`):** Seeded with the 6 illustrative products from presentation p.9 (`Performance T-shirt` ₹999, `Sports Bra` ₹1,299, `Gym Leggings` ₹1,799, `Compression Top` ₹2,999, `Premium Leggings` ₹3,499, `Training Jacket` ₹4,999). Unknown inventory starts at `0`, unverified fabric specs stay in draft until verified by admin.
- **Tools:** Interactive **Fit Finder** (`/fit-finder`), **Starter Kit Builder** (`/starter-kit`), **Shop the Look** outfit bundles, **30-Day Consistency Challenge** (`/challenge`), **Community & Shoppable Reels** (`/community`), **Blog** (`/blog`), **Indian PIN Delivery & COD Checker**, **Restock Alerts**, **Genuine Reviews**, and **Catalogue-grounded AI Assistant**.

### 2. Registration, Authentication & Customer Dashboard
- **3-Step Registration (`/register`):** Personal details, skippable Indian delivery address (with 6-digit PIN auto-lookup), optional fit preferences, separate marketing consent records (versioned & timestamped), and dynamic fields controlled by the Admin Registration Field Builder.
- **Auth (`/login`, `/forgot-password`):** Email/password (`scrypt` salted hash), Mobile OTP (test mode + MSG91-ready), Google OAuth ready, database-backed HTTP-only sessions, Logout all devices, optional customer MFA, mandatory Admin MFA.
- **Customer Dashboard (`/account`):** Profile & preferences, multi-address manager, order lifecycle tracking (`/track`), printable GST invoices (`/account/orders/[id]/invoice`), cancellations/returns, wishlist, LOCKOFF Rewards & referrals, support tickets, and account deletion requests.

### 3. Cart, Checkout, Payments & Fulfilment
- **Sliding Bag Drawer & `/cart`:** Guest & registered persistent cart (automatically merges guest cart on login), save for later, coupon validation (`WELCOME10`), free shipping threshold progress bar.
- **Atomic & Idempotent Checkout (`/checkout`):** Server-side pricing & GST calculation, idempotency key deduplication, atomic stock decrement inside database transactions (prevents overselling), Razorpay/Cashfree test-mode verification & HMAC webhook (`/api/payments/webhook`), COD rules & fees.

### 4. Super Admin CMS (`/admin/login` & `/admin`)
- **Mandatory Admin MFA + 9 RBAC Roles:** `SUPER_ADMIN`, `PRODUCT_MANAGER`, `INVENTORY_MANAGER`, `ORDER_MANAGER`, `MARKETING_MANAGER`, `CONTENT_EDITOR`, `CUSTOMER_SUPPORT`, `FINANCE_MANAGER`, `ANALYST`.
- **Full Admin Modules:** Overview & Phase 5 Launch Gates, Business Settings & Store Modes (`COMING_SOON`, `MAINTENANCE_TEST`, `LIVE`), Product Editor + Bulk CSV Import/Export, Variant Inventory + Movement Ledger + 1-click QA Test Stock Seeder, Size Chart Editor, Visual Theme Editor (Draft/Publish/Rollback), Media Library (reference-checked delete), Policies & Pages Rich-Text CMS (with version history), Marketing CMS, Registration Field Builder, Customer Search & Audited Loyalty Adjustments, Orders/Shiprocket Test Labels/Returns, Payment & Shipping Settings (encrypted secrets), Feature Flags (dependency-checked), and Immutable Audit Logs.

---

## Quick Start (Local Development)

```bash
npm install
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

Open `http://localhost:3000`.

### Initial Seeded Accounts (Change before Production!)
- **Owner Super Admin:** `admin@lockoff.in` / `LockoffAdmin@2026` (Test MFA code: `123456`)
- **Sample Customer:** `aarav@lockoff.in` / `LockoffUser@2026`

---

## Switching to PostgreSQL / Supabase for Production
1. Copy `.env.example` to `.env` and fill in `DATABASE_URL` (PostgreSQL/Supabase), `AUTH_SESSION_SECRET`, `ENCRYPTION_KEY`, Razorpay/Cashfree, Shiprocket, Resend, MSG91, and Google OAuth credentials.
2. Push the PostgreSQL schema & RLS policies:
   ```bash
   npx prisma db push --schema=prisma/schema.postgres.prisma
   npx prisma generate --schema=prisma/schema.postgres.prisma
   npx tsx prisma/seed.ts
   ```
3. Run `prisma/postgres-rls.sql` on your Supabase/PostgreSQL database.
4. Complete all Phase 5 Launch Gates in `/admin` before switching Store Mode from `MAINTENANCE_TEST` to `LIVE`.
