import { settleStripeSession, stripeWebhookSecrets, verifyStripeSignature } from "@/lib/payments";

/**
 * Stripe calls this when a checkout completes. It is the safety net for payers who close the
 * browser before returning to the site. The address to give Stripe is shown on the portal's
 * Payment settings screen, together with the two events to select.
 */
export async function POST(request: Request) {
  const secrets = await stripeWebhookSecrets();
  if (!secrets.length) return new Response("No webhook signing secret is saved.", { status: 503 });
  const payload = await request.text();
  const signature = request.headers.get("stripe-signature");
  // Each school can have its own Stripe account, so accept a signature from any saved secret.
  if (!secrets.some((secret) => verifyStripeSignature(payload, signature, secret))) return new Response("Invalid signature.", { status: 400 });

  const event = JSON.parse(payload) as { type: string; data: { object: Parameters<typeof settleStripeSession>[0] } };
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    try {
      await settleStripeSession(event.data.object);
    } catch (e) {
      console.error("[payments] stripe webhook failed", e);
      return new Response("Could not record the payment.", { status: 500 }); // Stripe will retry
    }
  }
  return Response.json({ received: true });
}
