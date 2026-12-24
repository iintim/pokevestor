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

/** This membership flow stays in Stripe sandbox until live payments are approved. */
export function stripeCheckoutReady(): boolean {
  const secret = stripeSecretKey();
  if (!secret) return false;
  return stripeKeyMode(secret) === "test";
}

export function stripeCheckoutBlockedReason(): string | null {
  const secret = stripeSecretKey();
  if (!secret) return "Stripe checkout is not configured on this host yet.";
  const mode = stripeKeyMode(secret);
  if (mode === "live") return "Live Stripe payments are not enabled yet. Use the sandbox keys.";
  if (mode !== "test") return "Stripe checkout needs a sandbox secret key.";
  return null;
}
