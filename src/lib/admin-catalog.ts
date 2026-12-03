import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, inventory, products } from "@/db/schema";
import { requireAdmin } from "@/lib/session";

// Uncached, includes unpublished products. Admin-only: never reuse the cached
// storefront reads in catalog.ts here (they hide drafts and can be stale).
export async function getAdminProducts() {
  await requireAdmin("/admin");

  return db
    .select({
      id: products.id,
      name: products.name,
      sku: products.sku,
      slug: products.slug,
      category: categories.name,
      priceCents: products.priceCents,
      imageUrl: products.imageUrl,
      imageAlt: products.imageAlt,
      isPublished: products.isPublished,
      // null => no inventory row yet (storefront treats this as sold out)
      quantity: inventory.quantity,
      lowStockThreshold: inventory.lowStockThreshold,
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(inventory, eq(inventory.productId, products.id))
    .orderBy(asc(products.name));
}

export type AdminProduct = Awaited<ReturnType<typeof getAdminProducts>>[number];
