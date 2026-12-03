import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { cartItems, inventory, orderItems, orders } from "@/db/schema";
import { stripe } from "@/lib/stripe";

// Idempotent: safe to call from both the webhook and the success page.
// Returns true only when this call performed the fulfillment.
export async function fulfillCheckoutSession(
  sessionId: string,
  expectedUserId?: string,
): Promise<boolean> {
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["line_items.data.price.product"],
  });
  if (session.payment_status !== "paid") return false;

  const userId = session.metadata?.userId;
  if (!userId) throw new Error(`Session ${sessionId} has no userId metadata`);
  if (expectedUserId && expectedUserId !== userId) return false;

  const lines = (session.line_items?.data ?? []).flatMap((li) => {
    const product = li.price?.product;
    const productId =
      typeof product === "object" && "metadata" in product
        ? Number(product.metadata.productId)
        : NaN;
    if (!Number.isSafeInteger(productId) || !li.quantity) return [];
    return [
      {
        productId,
        name: li.description ?? "Item",
        unitPriceCents: li.price?.unit_amount ?? 0,
        quantity: li.quantity,
      },
    ];
  });
  if (lines.length === 0) throw new Error(`Session ${sessionId} has no usable line items`);

  const stockRows = await db
    .select({ productId: inventory.productId, quantity: inventory.quantity })
    .from(inventory)
    .where(inArray(inventory.productId, lines.map((l) => l.productId)));
  const stock = new Map(stockRows.map((r) => [r.productId, r.quantity]));
  const short = lines.some((l) => (stock.get(l.productId) ?? 0) < l.quantity);

  // Idempotent: the unique stripe_session_id means a replay returns the same row.
  const [order] = await db
    .insert(orders)
    .values({
      userId,
      stripeSessionId: session.id,
      status: short ? "needs_review" : "paid",
      totalCents:
        session.amount_total ?? lines.reduce((s, l) => s + l.unitPriceCents * l.quantity, 0),
      email: session.customer_details?.email ?? session.customer_email,
    })
    .onConflictDoUpdate({
      target: orders.stripeSessionId,
      set: { stripeSessionId: session.id },
    })
    .returning({ id: orders.id });

  // Items, stock and cart are written in one atomic batch, so "has items" means
  // "fully fulfilled". If an earlier delivery died before this point, we finish it.
  const [existing] = await db
    .select({ id: orderItems.id })
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id))
    .limit(1);
  if (existing) return false;

  const productIds = lines.map((l) => l.productId);
  await db.batch([
    db.insert(orderItems).values(lines.map((l) => ({ ...l, orderId: order.id }))),
    ...lines.map((l) =>
      db
        .update(inventory)
        .set({
          quantity: sql`greatest(${inventory.quantity} - ${l.quantity}, 0)`,
          updatedAt: new Date(),
        })
        .where(eq(inventory.productId, l.productId)),
    ),
    db
      .delete(cartItems)
      .where(and(eq(cartItems.userId, userId), inArray(cartItems.productId, productIds))),
  ]);

  return true;
}

