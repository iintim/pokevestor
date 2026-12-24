export const FALLBACK_STRIPE_PRICE_ID = "price_1UqH710Si0lguwdvSiVyftse";
export const SANDBOX_STRIPE_PRODUCT_ID = "prod_Vs19eGHn8sajtP";
export const MEMBERSHIP_PRICE_LABEL = "£2 a month";
export const MEMBERSHIP_WEBHOOK_PATH = "/api/stripe/webhook";

export const STRIPE_WEBHOOK_EVENTS = [
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.paid",
  "invoice.payment_failed",
] as const;

export function stripePriceId(): string {
  return process.env.STRIPE_PRICE_ID?.trim() || FALLBACK_STRIPE_PRICE_ID;
}

export function stripeSecretKey(): string | null {
  return process.env.STRIPE_SECRET_KEY?.trim() || null;
}

export function stripePublishableKey(): string | null {
  return process.env.STRIPE_PUBLISHABLE_KEY?.trim() || null;
}

export function stripeWebhookSecret(): string | null {
  return process.env.STRIPE_WEBHOOK_SECRET?.trim() || null;
}

export function stripeKeyMode(key: string | null | undefined): "test" | "live" | "unknown" | "missing" {
  if (!key) return "missing";
  if (key.startsWith("sk_test_") || key.startsWith("rk_test_") || key.startsWith("pk_test_")) return "test";
  if (key.startsWith("sk_live_") || key.startsWith("rk_live_") || key.startsWith("pk_live_")) return "live";
  return "unknown";
}

/** Checkout follows the Stripe secret in the environment: sandbox or live. */
export function stripeCheckoutReady(): boolean {
  const secret = stripeSecretKey();
  if (!secret) return false;
  const mode = stripeKeyMode(secret);
  return mode === "test" || mode === "live";
}

export function stripeCheckoutBlockedReason(): string | null {
  const secret = stripeSecretKey();
  if (!secret) return "Stripe checkout is not configured on this host yet.";
  const mode = stripeKeyMode(secret);
  if (mode === "test" || mode === "live") return null;
  return "Stripe checkout needs a Stripe secret key.";
}
