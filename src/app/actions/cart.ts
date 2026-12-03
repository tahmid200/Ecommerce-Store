"use server";

import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { cartItems, inventory, products } from "@/db/schema";
import { signInUrl } from "@/lib/redirect";
import { getSession } from "@/lib/session";

export type CartResult = { ok: true } | { ok: false; error: string };

// Every action re-checks the session itself; never trust the client.
async function userIdOrRedirect(next?: string) {
  const session = await getSession();
  if (!session) redirect(signInUrl(next));
  return session.user.id;
}

function isId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

// Live stock for a published product, or null if it can't be bought.
async function getStock(productId: number): Promise<number | null> {
  const [row] = await db
    .select({ quantity: sql<number>`coalesce(${inventory.quantity}, 0)`.mapWith(Number) })
    .from(products)
    .leftJoin(inventory, eq(inventory.productId, products.id))
    .where(and(eq(products.id, productId), eq(products.isPublished, true)))
    .limit(1);
  return row ? row.quantity : null;
}

export async function addToCart(productId: number, next?: string): Promise<CartResult> {
  const userId = await userIdOrRedirect(next);
  if (!isId(productId)) return { ok: false, error: "Invalid product." };

  const stock = await getStock(productId);
  if (stock === null) return { ok: false, error: "This product is unavailable." };
  if (stock <= 0) return { ok: false, error: "Sold out." };

  // Atomic upsert: +1 per click, capped at current stock.
  await db
    .insert(cartItems)
    .values({ userId, productId, quantity: 1 })
    .onConflictDoUpdate({
      target: [cartItems.userId, cartItems.productId],
      set: {
        quantity: sql`least(${cartItems.quantity} + 1, ${stock})`,
        updatedAt: new Date(),
      },
    });

  refresh();
  return { ok: true };
}

export async function updateCartQuantity(
  productId: number,
  quantity: number,
): Promise<CartResult> {
  const userId = await userIdOrRedirect("/cart");
  if (!isId(productId) || !Number.isSafeInteger(quantity)) {
    return { ok: false, error: "Invalid request." };
  }
  if (quantity <= 0) return removeFromCart(productId);

  const stock = await getStock(productId);
  if (stock === null || stock <= 0) return { ok: false, error: "This product is unavailable." };

  await db
    .update(cartItems)
    .set({ quantity: Math.min(quantity, stock), updatedAt: new Date() })
    .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));

  refresh();
  return { ok: true };
}

export async function removeFromCart(productId: number): Promise<CartResult> {
  const userId = await userIdOrRedirect("/cart");
  if (!isId(productId)) return { ok: false, error: "Invalid request." };

  await db
    .delete(cartItems)
    .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));

  refresh();
  return { ok: true };
}
