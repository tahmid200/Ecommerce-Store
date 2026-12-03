# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Status

Storefront (name: Gabdhury) with a homepage, a product detail page (`/products/[slug]`) and listing pages `/new-arrivals`, `/women`, `/men`, `/bags` and `/shoes` (all built on `src/components/product-listing.tsx`). Products, categories and stock are read from Postgres via Drizzle. Email/password auth (`/sign-in`, `/sign-up`) and a per-user cart (`/cart`, add-to-bag on the product page) exist; carts require sign-in (no guest cart). There are no orders, payments, reviews, wishlists, variants or admin UI yet, and links such as `/categories/[slug]` don't have routes.

## Commands

```bash
npm run dev          # next dev
npm run build        # next build
npm run lint         # eslint (flat config, eslint.config.mjs)
npm run typecheck    # tsc --noEmit
npm run db:generate  # drizzle-kit generate (migrations -> ./drizzle)
npm run db:migrate   # drizzle-kit migrate
npm run db:push      # drizzle-kit push (sync schema directly, no migration files)
npm run db:studio    # drizzle-kit studio
npm run db:seed      # idempotent sample catalog (tsx --env-file=.env.local src/db/seed.ts); resets sample stock
```

`next build` needs a reachable `DATABASE_URL`, because `generateStaticParams` queries the DB.

No test runner is configured. Setup: copy `.env.example` to `.env.local` and fill in `DATABASE_URL` (Neon connection string), `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL`.

## Next.js 16 warning

`AGENTS.md` (written by `next dev`) says this Next.js version has breaking changes versus common training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing Next code. `next.config.ts` enables `cacheComponents` and `partialPrefetching`, which change caching and data-fetching behavior. Note that route-handler/layout types such as `LayoutProps<"/">` are generated globals.

## Architecture

Next.js App Router, TypeScript (strict, `@/*` -> `src/*`), Tailwind v4, Better Auth, Drizzle ORM on Neon Postgres.

The pieces chain together as follows:

- `src/db/index.ts` creates the single `db` handle: `neon(DATABASE_URL)` -> `drizzle-orm/neon-http`. It reads the env var at import time, so a missing `DATABASE_URL` fails on module load.
- `src/lib/auth.ts` builds the Better Auth server instance (`auth`) on `db` via `drizzleAdapter(db, { provider: "pg" })`, plus the `nextCookies()` plugin (needed so server actions can set cookies).
- `src/app/api/auth/[...all]/route.ts` exposes `auth` over HTTP at `/api/auth/*` with `toNextJsHandler(auth)`.
- `src/lib/auth-client.ts` is the browser-side `authClient` (better-auth/react). It talks to that route and is not yet imported anywhere.
- `drizzle.config.ts` points drizzle-kit at `src/db/schema.ts` and loads `.env.local` then `.env`. Migrations are versioned SQL in `./drizzle` (use `db:generate` then `db:migrate`, not `db:push`).

### Catalog data

- Schema (`src/db/schema.ts`): `categories` 1-N `products` 1-1 `inventory`. Money is `price_cents` (integer, USD). `products.department` is `women` | `men` | `unisex` (CHECK-constrained); `/women` and `/men` show their own plus unisex products via `getDepartmentProducts`. Stock lives only in `inventory` (`quantity`, `low_stock_threshold`); stock state (in/low/sold-out) is derived in code, never stored.
- `src/lib/catalog.ts` is the only place storefront code queries the catalog. Pages and components never import `db` directly. It returns plain view types (`ProductSummary`, `ProductDetail`, `CategoryTile`) with `price` in dollars.
- Caching (`cacheComponents` is on): catalog reads use `"use cache"` + `cacheLife("hours")` + `cacheTag("catalog")`. `getInventory` is deliberately uncached and must be called inside `<Suspense>` (see `PurchaseBlock` in `products/[slug]/page.tsx`). After any catalog mutation call `updateTag("catalog")`.
- Homepage "Featured collections" tiles are categories with `is_featured = true` plus an image.
- `src/data/content.ts` holds only static, non-DB content (hero, stories, services, nav links, `formatPrice`). Sample catalog rows live in `src/db/seed-data.ts`.

### Auth and cart

- Better Auth tables and `cart_items` live in `src/db/schema.ts` (migration `0002`); run `npm run db:migrate` before using auth.
- `src/lib/session.ts`: `getSession()` / `requireUser()`. They read cookies, so call them only inside `<Suspense>` (header `AccountLinks`/`BagLink`, `/cart` contents) or in server actions.
- `src/lib/cart.ts` holds uncached cart reads. `src/app/actions/cart.ts` holds the server actions (`addToCart`, `updateCartQuantity`, `removeFromCart`); each re-checks the session, caps quantity at live stock, and calls `refresh()`.
- `src/lib/redirect.ts`: `safeNext` guards the `?next=` post-login redirect against open redirects.
### Admin access

- `user.role` (`user` | `admin`, CHECK-constrained; migration `0004`). It is declared in `src/lib/auth.ts` `additionalFields` with `input: false`, so sign-up cannot set it. Don't enable `cookieCache` (role is read from the session).
- `requireAdmin()` in `src/lib/session.ts` is the single authoritative check (redirects to sign-in if signed out, 404 for non-admins). `src/app/admin/layout.tsx` calls it inside `<Suspense>`, but layouts don't protect server actions: every admin action and admin data function must call `requireAdmin()` itself.
- `/admin` is the inventory page: `getAdminProducts` (`src/lib/admin-catalog.ts`, uncached, includes unpublished) and the actions in `src/app/actions/admin-inventory.ts`, which each call `requireAdmin()`. `setStock` is an absolute set guarded by the expected quantity (conflict error if a sale landed meanwhile); `restockProduct` is an atomic relative add. Stock is uncached, so no `updateTag` is needed. Re-running `db:seed` still resets stock to seed values.
- No UI grants admin. Sign up normally, then run `npm run db:make-admin -- <email>`.

### Checkout (Stripe)

- Hosted Stripe Checkout. `startCheckout` (`src/app/actions/checkout.ts`) builds line items from DB `price_cents`, re-checks stock, and redirects to Stripe. `src/lib/stripe.ts` holds the client; needs `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` (success/cancel URLs use `BETTER_AUTH_URL`).
- Orders are created by `fulfillCheckoutSession` in `src/lib/fulfill.ts`, called from both the webhook `src/app/api/stripe/webhook/route.ts` (verified signature, raw body) and `/checkout/success`. It inserts `orders`/`order_items` (unique `stripe_session_id` = idempotent), decrements stock, clears the bought cart lines, all via `db.batch` (neon-http has no interactive transactions). Status is `needs_review` if stock ran short. `/checkout/success` only reads the order, scoped to the user.
- Local testing: `stripe listen --forward-to localhost:3000/api/stripe/webhook`; run `npm run db:migrate` (migration `0003`).
- Email verification and password reset are off until an email sender exists (`requireEmailVerification: false` in `src/lib/auth.ts`).

Tailwind has no `postcss.config`. `next.config.ts` runs `@tailwindcss/turbopack` as a Turbopack rule for `*.css`, so styling depends on Turbopack. `globals.css` holds the theme variables.
