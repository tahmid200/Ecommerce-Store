// Server-side cart queries. Carts are per signed-in user and always read live
// (never cached): callers pass a userId resolved from the session.
import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { cartItems, inventory, products } from "@/db/schema";

export type CartLine = {
  productId: number;
  slug: string;
  name: string;
  image: string;
  alt: string;
  price: number; // dollars
  quantity: number;
  stock: number;
};

export async function getCart(userId: string): Promise<CartLine[]> {
  const rows = await db
    .select({
      productId: products.id,
      slug: products.slug,
      name: products.name,
      image: products.imageUrl,
      alt: products.imageAlt,
      priceCents: products.priceCents,
      quantity: cartItems.quantity,
      stock: sql<number>`coalesce(${inventory.quantity}, 0)`.mapWith(Number),
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .leftJoin(inventory, eq(inventory.productId, products.id))
    .where(eq(cartItems.userId, userId))
    .orderBy(asc(cartItems.createdAt));

  return rows.map(({ priceCents, ...row }) => ({ ...row, price: priceCents / 100 }));
}

export async function getCartCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`coalesce(sum(${cartItems.quantity}), 0)`.mapWith(Number) })
    .from(cartItems)
    .where(eq(cartItems.userId, userId));
  return row?.count ?? 0;
}
