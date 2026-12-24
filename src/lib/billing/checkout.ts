import type Stripe from "stripe";
import { findUserById } from "../accounts/users";
import { stripePriceId } from "./config";
import {
  applyMembershipUpdate,
  getMembershipForUser,
  saveStripeCustomerId,
} from "./membership";
import { mapStripeSubscriptionStatus, membershipUnlocksV2 } from "./status";
import { getStripe } from "./stripe";

function customerIdOf(value: string | Stripe.Customer | Stripe.DeletedCustomer | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

function subscriptionIdOf(value: string | Stripe.Subscription | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

export async function ensureStripeCustomer(userId: string): Promise<{ customerId: string } | { error: string }> {
  const stripe = getStripe();
  if (!stripe) return { error: "Stripe checkout is not configured on this host yet." };

  const user = await findUserById(userId);
  if (!user) return { error: "Log in to subscribe." };

  const membership = await getMembershipForUser(userId);
  if (membership?.stripeCustomerId) {
    return { customerId: membership.stripeCustomerId };
  }

  const customer = await stripe.customers.create({
    email: user.email ?? undefined,
    name: user.username,
    metadata: { userId: user.id, username: user.username },
  });
  await saveStripeCustomerId(user.id, customer.id);
  return { customerId: customer.id };
}

export async function createMembershipCheckoutSession(opts: {
  userId: string;
  origin: string;
}): Promise<{ url: string } | { error: string }> {
  const stripe = getStripe();
  if (!stripe) return { error: "Stripe checkout is not configured on this host yet." };

  const membership = await getMembershipForUser(opts.userId);
  if (membershipUnlocksV2(membership?.status, membership?.complimentary)) {
    return { error: "This account already has an active membership." };
  }

  const customer = await ensureStripeCustomer(opts.userId);
  if ("error" in customer) return customer;

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customer.customerId,
    client_reference_id: opts.userId,
    line_items: [{ price: stripePriceId(), quantity: 1 }],
    success_url: `${opts.origin}/membership/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${opts.origin}/membership/cancel`,
    metadata: { userId: opts.userId },
    subscription_data: {
      metadata: { userId: opts.userId },
    },
    allow_promotion_codes: false,
  });

  if (!session.url) return { error: "Stripe did not return a checkout page." };
  return { url: session.url };
}

export async function createMembershipPortalSession(opts: {
  userId: string;
  origin: string;
}): Promise<{ url: string } | { error: string }> {
  const stripe = getStripe();
  if (!stripe) return { error: "Stripe checkout is not configured on this host yet." };

  const membership = await getMembershipForUser(opts.userId);
  if (!membership?.stripeCustomerId) {
    return { error: "This account does not have a Stripe customer yet." };
  }

  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: membership.stripeCustomerId,
      return_url: `${opts.origin}/dashboard`,
    });
    return { url: session.url };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not open the billing portal.";
    if (/No configuration provided/i.test(message) || /customer portal/i.test(message)) {
      return { error: "The Stripe customer portal is not configured yet." };
    }
    return { error: "Could not open the billing portal." };
  }
}

export async function syncCheckoutSessionForUser(
  userId: string,
  sessionId: string,
): Promise<{ status: ReturnType<typeof mapStripeSubscriptionStatus> } | { error: string }> {
  const stripe = getStripe();
  if (!stripe) return { error: "Stripe checkout is not configured on this host yet." };

  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["subscription"],
  });

  const owner = session.client_reference_id || session.metadata?.userId || null;
  if (owner && owner !== userId) {
    return { error: "That checkout session belongs to another account." };
  }

  const customerId = customerIdOf(session.customer);
  const membership = await getMembershipForUser(userId);
  if (membership?.stripeCustomerId && customerId && membership.stripeCustomerId !== customerId) {
    return { error: "That checkout session belongs to another account." };
  }

  const subscription = session.subscription;
  const subscriptionId = subscriptionIdOf(subscription);
  let stripeStatus: string | null = null;
  if (subscription && typeof subscription !== "string") {
    stripeStatus = subscription.status;
  } else if (subscriptionId) {
    const retrieved = await stripe.subscriptions.retrieve(subscriptionId);
    stripeStatus = retrieved.status;
  } else if (session.status === "complete") {
    stripeStatus = "active";
  }

  const status = mapStripeSubscriptionStatus(stripeStatus);
  await applyMembershipUpdate({
    userId,
    customerId,
    subscriptionId,
    status: status === "none" && session.status === "complete" ? "active" : status,
  });

  const updated = await getMembershipForUser(userId);
  return { status: updated?.status ?? status };
}
