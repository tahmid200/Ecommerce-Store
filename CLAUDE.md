# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Status

Storefront (name: Gabdhury) with a homepage and a product detail page (`/products/[slug]`). Products, categories and stock are read from Postgres via Drizzle. There are no carts, orders, payments, reviews, wishlists, variants, admin UI or auth flows yet, and links such as `/categories/[slug]` don't have routes.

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

- Schema (`src/db/schema.ts`): `categories` 1-N `products` 1-1 `inventory`. Money is `price_cents` (integer, USD). Stock lives only in `inventory` (`quantity`, `low_stock_threshold`); stock state (in/low/sold-out) is derived in code, never stored.
- `src/lib/catalog.ts` is the only place storefront code queries the catalog. Pages and components never import `db` directly. It returns plain view types (`ProductSummary`, `ProductDetail`, `CategoryTile`) with `price` in dollars.
- Caching (`cacheComponents` is on): catalog reads use `"use cache"` + `cacheLife("hours")` + `cacheTag("catalog")`. `getInventory` is deliberately uncached and must be called inside `<Suspense>` (see `PurchaseBlock` in `products/[slug]/page.tsx`). After any catalog mutation call `updateTag("catalog")`.
- Homepage "Featured collections" tiles are categories with `is_featured = true` plus an image.
- `src/data/content.ts` holds only static, non-DB content (hero, stories, services, nav links, `formatPrice`). Sample catalog rows live in `src/db/seed-data.ts`.

Better Auth still needs its tables (user, session, account, verification) added to `src/db/schema.ts`, then a migration, before any auth endpoint works. The Better Auth CLI (`npx @better-auth/cli generate`) can produce the Drizzle schema.

Tailwind has no `postcss.config`. `next.config.ts` runs `@tailwindcss/turbopack` as a Turbopack rule for `*.css`, so styling depends on Turbopack. `globals.css` holds the theme variables.
