import Stripe from "stripe";
import { stripeCheckoutReady, stripeSecretKey } from "./config";

let cached: { key: string; client: Stripe } | null = null;

export function getStripe(): Stripe | null {
  if (!stripeCheckoutReady()) return null;
  const key = stripeSecretKey();
  if (!key) return null;
  if (!cached || cached.key !== key) {
    cached = { key, client: new Stripe(key) };
  }
  return cached.client;
}
