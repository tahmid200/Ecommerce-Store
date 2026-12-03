// Idempotent sample-data seed. Run with: npm run db:seed
// Re-running resets sample stock quantities back to the seed values.
import { sql } from "drizzle-orm";
import { db } from "./index";
import { categories, inventory, products } from "./schema";
import { seedCategories, seedProducts } from "./seed-data";

async function main() {
  await db
    .insert(categories)
    .values(seedCategories)
    .onConflictDoUpdate({
      target: categories.slug,
      set: {
        name: sql`excluded.name`,
        eyebrow: sql`excluded.eyebrow`,
        imageUrl: sql`excluded.image_url`,
        imageAlt: sql`excluded.image_alt`,
        isFeatured: sql`excluded.is_featured`,
        sortOrder: sql`excluded.sort_order`,
      },
    });

  const categoryRows = await db.select().from(categories);
  const categoryIds = new Map(categoryRows.map((c) => [c.slug, c.id]));

  // Fixed, descending timestamps keep "new arrivals" order stable across re-seeds.
  const base = Date.UTC(2026, 10, 1);
  // `quantity` belongs to the inventory table, so it is stripped from product rows.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const productValues = seedProducts.map(({ category, quantity, ...p }, i) => {
    const categoryId = categoryIds.get(category);
    if (!categoryId) throw new Error(`Unknown category: ${category}`);
    return {
      ...p,
      categoryId,
      createdAt: new Date(base - i * 24 * 60 * 60 * 1000),
    };
  });

  await db
    .insert(products)
    .values(productValues)
    .onConflictDoUpdate({
      target: products.slug,
      set: {
        sku: sql`excluded.sku`,
        name: sql`excluded.name`,
        description: sql`excluded.description`,
        details: sql`excluded.details`,
        categoryId: sql`excluded.category_id`,
        priceCents: sql`excluded.price_cents`,
        imageUrl: sql`excluded.image_url`,
        imageAlt: sql`excluded.image_alt`,
        badge: sql`excluded.badge`,
        department: sql`excluded.department`,
        updatedAt: sql`now()`,
      },
    });

  const productRows = await db.select().from(products);
  const productIds = new Map(productRows.map((p) => [p.slug, p.id]));

  await db
    .insert(inventory)
    .values(
      seedProducts.map((p) => ({
        productId: productIds.get(p.slug)!,
        quantity: p.quantity,
      })),
    )
    .onConflictDoUpdate({
      target: inventory.productId,
      set: { quantity: sql`excluded.quantity`, updatedAt: sql`now()` },
    });

  console.log(
    `Seeded ${seedCategories.length} categories, ${seedProducts.length} products, ${seedProducts.length} inventory rows.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
