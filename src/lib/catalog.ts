// Server-side catalog query layer: the only place storefront code reads
// categories, products and stock from the database.
//
// Catalog reads are cached (`use cache`) so pages keep a prerendered shell.
// Inventory is intentionally NOT cached so stock is always read live.
import { and, asc, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { categories, inventory, products } from "@/db/schema";

export type CategoryTile = {
  slug: string;
  name: string;
  eyebrow: string | null;
  image: string;
  alt: string;
};

// Shape consumed by listing cards (price in dollars, as formatPrice expects).
export type ProductSummary = {
  slug: string;
  name: string;
  category: string;
  price: number;
  image: string;
  alt: string;
  badge?: string;
};

export type ProductDetail = ProductSummary & {
  id: number;
  categoryId: number;
  sku: string;
  description: string;
  details: string[];
};

export type StockState = "in-stock" | "low-stock" | "sold-out";

const summaryColumns = {
  slug: products.slug,
  name: products.name,
  category: categories.name,
  priceCents: products.priceCents,
  image: products.imageUrl,
  alt: products.imageAlt,
  badge: products.badge,
};

type SummaryRow = {
  slug: string;
  name: string;
  category: string;
  priceCents: number;
  image: string;
  alt: string;
  badge: string | null;
};

const toSummary = ({ priceCents, badge, ...row }: SummaryRow): ProductSummary => ({
  ...row,
  price: priceCents / 100,
  ...(badge ? { badge } : {}),
});

export async function getFeaturedCategories(): Promise<CategoryTile[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const rows = await db
    .select()
    .from(categories)
    .where(eq(categories.isFeatured, true))
    .orderBy(asc(categories.sortOrder));

  return rows
    .filter((c) => c.imageUrl && c.imageAlt)
    .map((c) => ({
      slug: c.slug,
      name: c.name,
      eyebrow: c.eyebrow,
      image: c.imageUrl!,
      alt: c.imageAlt!,
    }));
}

export async function getNewArrivals(limit = 8): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const rows = await db
    .select(summaryColumns)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(products.isPublished, true))
    .orderBy(desc(products.createdAt))
    .limit(limit);

  return rows.map(toSummary);
}

export type Department = "women" | "men";

// Products for a department, plus unisex ones, newest first.
export async function getDepartmentProducts(
  department: Department,
): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const rows = await db
    .select(summaryColumns)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(
      and(
        eq(products.isPublished, true),
        inArray(products.department, [department, "unisex"]),
      ),
    )
    .orderBy(desc(products.createdAt));

  return rows.map(toSummary);
}

// Published products in one category (by category slug), newest first.
export async function getCategoryProducts(
  categorySlug: string,
): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const rows = await db
    .select(summaryColumns)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.isPublished, true), eq(categories.slug, categorySlug)))
    .orderBy(desc(products.createdAt));

  return rows.map(toSummary);
}

export async function getProductSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const rows = await db
    .select({ slug: products.slug })
    .from(products)
    .where(eq(products.isPublished, true));

  return rows.map((r) => r.slug);
}

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", `product:${slug}`);

  const [row] = await db
    .select({
      ...summaryColumns,
      id: products.id,
      categoryId: products.categoryId,
      sku: products.sku,
      description: products.description,
      details: products.details,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.slug, slug), eq(products.isPublished, true)))
    .limit(1);

  if (!row) return null;

  const { id, categoryId, sku, description, details, ...summary } = row;
  return { ...toSummary(summary), id, categoryId, sku, description, details };
}

// Same-category products first, then the rest, newest first.
export async function getRelatedProducts(
  productId: number,
  categoryId: number,
  limit = 4,
): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const rows = await db
    .select(summaryColumns)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.isPublished, true), ne(products.id, productId)))
    .orderBy(
      desc(sql`(${products.categoryId} = ${categoryId})`),
      desc(products.createdAt),
    )
    .limit(limit);

  return rows.map(toSummary);
}

// Live (uncached) stock read. Call inside a <Suspense> boundary.
export async function getInventory(productId: number) {
  const [row] = await db
    .select({
      quantity: inventory.quantity,
      lowStockThreshold: inventory.lowStockThreshold,
    })
    .from(inventory)
    .where(eq(inventory.productId, productId))
    .limit(1);

  return row ?? null;
}

export function getStockState(quantity: number, lowStockThreshold: number): StockState {
  if (quantity <= 0) return "sold-out";
  return quantity <= lowStockThreshold ? "low-stock" : "in-stock";
}
