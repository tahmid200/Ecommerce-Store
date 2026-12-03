"use server";

import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { cartItems, inventory, products } from "@/db/schema";
import { signInUrl } from "@/lib/redirect";
import { getSession } from "@/lib/session";
import { siteUrl, stripe } from "@/lib/stripe";

export type CheckoutResult = { ok: false; error: string };

// Starts a hosted Stripe Checkout. Prices come from the DB at this moment,
// never from the client. On success this redirects away and never returns.
export async function startCheckout(): Promise<CheckoutResult> {
  const session = await getSession();
  if (!session) redirect(signInUrl("/cart"));
  const { id: userId, email } = session.user;

  const rows = await db
    .select({
      productId: products.id,
      name: products.name,
      image: products.imageUrl,
      priceCents: products.priceCents,
      isPublished: products.isPublished,
      quantity: cartItems.quantity,
      stock: sql<number>`coalesce(${inventory.quantity}, 0)`.mapWith(Number),
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .leftJoin(inventory, eq(inventory.productId, products.id))
    .where(eq(cartItems.userId, userId));

  if (rows.length === 0) return { ok: false, error: "Your bag is empty." };
  const blocked = rows.find((r) => !r.isPublished || r.stock < r.quantity);
  if (blocked) {
    return {
      ok: false,
      error: `${blocked.name} is no longer available in the quantity requested. Update your bag to continue.`,
    };
  }

  let url: string | null;
  try {
    const checkout = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: email,
      client_reference_id: userId,
      metadata: { userId },
      line_items: rows.map((r) => ({
        quantity: r.quantity,
        price_data: {
          currency: "usd",
          unit_amount: r.priceCents,
          product_data: {
            name: r.name,
            images: r.image.startsWith("https://") ? [r.image] : undefined,
            // Read back by the webhook to build the order.
            metadata: { productId: String(r.productId) },
          },
        },
      })),
      success_url: `${siteUrl()}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl()}/cart`,
    });
    url = checkout.url;
  } catch (err) {
    console.error("Stripe checkout session failed", err);
    return { ok: false, error: "Checkout is unavailable right now. Please try again." };
  }

  if (!url) return { ok: false, error: "Checkout is unavailable right now." };
  redirect(url);
}
