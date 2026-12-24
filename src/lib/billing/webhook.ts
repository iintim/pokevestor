import Stripe from "stripe";
import { stripeSecretKey, stripeWebhookSecret } from "./config";

export type WebhookParseResult =
  | { ok: true; event: Stripe.Event }
  | { ok: false; status: number; error: string };

export function parseStripeWebhook(payload: string, signature: string | null): WebhookParseResult {
  const secret = stripeWebhookSecret();
  if (!secret) {
    return {
      ok: false,
      status: 503,
      error: "STRIPE_WEBHOOK_SECRET is not set.",
    };
  }
  if (!signature) {
    return { ok: false, status: 400, error: "Missing Stripe signature." };
  }

  // Signature checks only need the webhook secret. A placeholder key is enough
  // when the Stripe API key is absent, so a missing checkout key cannot crash the app.
  const stripe = new Stripe(stripeSecretKey() || "sk_test_webhook_signature_only");

  try {
    const event = stripe.webhooks.constructEvent(payload, signature, secret);
    return { ok: true, event };
  } catch {
    return { ok: false, status: 400, error: "Stripe signature verification failed." };
  }
}
