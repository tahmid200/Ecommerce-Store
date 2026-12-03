import { revalidateTag } from "next/cache";
import type Stripe from "stripe";
import { fulfillCheckoutSession } from "@/lib/fulfill";
import { stripe } from "@/lib/stripe";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Bad request", { status: 400 });

  // Signature verification needs the exact raw body.
  const body = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      if (await fulfillCheckoutSession(event.data.object.id)) revalidateTag("catalog", "max");
    } else if (event.type === "checkout.session.async_payment_failed") {
      console.warn("Async payment failed for session", event.data.object.id);
    }
  } catch (err) {
    console.error("Stripe webhook handling failed", event.type, err);
    return new Response("Handler error", { status: 500 }); // Stripe will retry.
  }

  return new Response(null, { status: 200 });
}
