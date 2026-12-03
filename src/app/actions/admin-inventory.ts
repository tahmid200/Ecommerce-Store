"use server";

import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { inventory, products } from "@/db/schema";
import { requireAdmin } from "@/lib/session";

export type StockResult = { ok: true; quantity: number } | { ok: false; error: string };

const MAX_QUANTITY = 1_000_000;
const MAX_RESTOCK = 10_000;
const CONFLICT = "Stock changed since you loaded this page. Refreshed.";

function isId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function isCount(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
}

async function productExists(productId: number) {
  const [row] = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  return Boolean(row);
}

// Absolute set, guarded by the quantity the admin saw (optimistic concurrency):
// a sale that landed in between makes this fail instead of being overwritten.
// Every action re-checks admin itself; layouts don't protect server actions.
export async function setStock(
  productId: number,
  quantity: number,
  expectedQuantity: number | null,
): Promise<StockResult> {
  await requireAdmin("/admin");
  if (!isId(productId)) return { ok: false, error: "Invalid product." };
  if (!isCount(quantity, 0, MAX_QUANTITY)) {
    return { ok: false, error: `Enter a whole number from 0 to ${MAX_QUANTITY}.` };
  }
  if (expectedQuantity !== null && !isCount(expectedQuantity, 0, Number.MAX_SAFE_INTEGER)) {
    return { ok: false, error: "Invalid request." };
  }
  if (!(await productExists(productId))) return { ok: false, error: "Product not found." };

  let applied: boolean;
  if (expectedQuantity === null) {
    // No inventory row yet: create it, but never overwrite one created meanwhile.
    const rows = await db
      .insert(inventory)
      .values({ productId, quantity })
      .onConflictDoNothing()
      .returning({ productId: inventory.productId });
    applied = rows.length > 0;
  } else {
    const rows = await db
      .update(inventory)
      .set({ quantity, updatedAt: new Date() })
      .where(and(eq(inventory.productId, productId), eq(inventory.quantity, expectedQuantity)))
      .returning({ productId: inventory.productId });
    applied = rows.length > 0;
  }

  refresh();
  return applied ? { ok: true, quantity } : { ok: false, error: CONFLICT };
}

// Relative add (simulates receiving a delivery). Atomic, so it can't clobber
// concurrent sales the way an absolute set could.
export async function restockProduct(productId: number, amount: number): Promise<StockResult> {
  await requireAdmin("/admin");
  if (!isId(productId)) return { ok: false, error: "Invalid product." };
  if (!isCount(amount, 1, MAX_RESTOCK)) {
    return { ok: false, error: `Enter a whole number from 1 to ${MAX_RESTOCK}.` };
  }
  if (!(await productExists(productId))) return { ok: false, error: "Product not found." };

  const [row] = await db
    .insert(inventory)
    .values({ productId, quantity: amount })
    .onConflictDoUpdate({
      target: inventory.productId,
      set: {
        quantity: sql`${inventory.quantity} + ${amount}`,
        updatedAt: new Date(),
      },
    })
    .returning({ quantity: inventory.quantity });

  refresh();
  return { ok: true, quantity: row.quantity };
}
