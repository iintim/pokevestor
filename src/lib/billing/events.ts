import type Stripe from "stripe";
import { applyMembershipUpdate } from "./membership";
import { mapStripeSubscriptionStatus, type MembershipStatus } from "./status";
import { getStripe } from "./stripe";

function asId(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

function subscriptionUserId(subscription: Stripe.Subscription): string | null {
  const fromMeta = subscription.metadata?.userId?.trim();
  return fromMeta || null;
}

async function applySubscription(
  subscription: Stripe.Subscription,
  fallbackStatus?: MembershipStatus,
): Promise<void> {
  const status = fallbackStatus ?? mapStripeSubscriptionStatus(subscription.status);
  await applyMembershipUpdate({
    userId: subscriptionUserId(subscription),
    customerId: asId(subscription.customer),
    subscriptionId: subscription.id,
    status,
  });
}

function invoiceSubscriptionId(invoice: Stripe.Invoice): string | null {
  const parent = invoice.parent;
  if (parent?.type === "subscription_details") {
    return asId(parent.subscription_details?.subscription ?? null);
  }
  return null;
}

async function retrieveSubscription(subscriptionId: string): Promise<Stripe.Subscription | null> {
  const stripe = getStripe();
  if (!stripe) return null;
  try {
    return await stripe.subscriptions.retrieve(subscriptionId);
  } catch {
    return null;
  }
}

export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode !== "subscription") return;
      const userId = session.client_reference_id || session.metadata?.userId || null;
      const customerId = asId(session.customer);
      const subscriptionId = asId(session.subscription);
      let status: MembershipStatus = "active";
      if (subscriptionId) {
        const subscription = await retrieveSubscription(subscriptionId);
        if (subscription) status = mapStripeSubscriptionStatus(subscription.status);
      }
      await applyMembershipUpdate({
        userId,
        customerId,
        subscriptionId,
        status,
      });
      return;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      await applySubscription(event.data.object as Stripe.Subscription);
      return;
    }
    case "customer.subscription.deleted": {
      await applySubscription(event.data.object as Stripe.Subscription, "canceled");
      return;
    }
    case "invoice.paid": {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionId = invoiceSubscriptionId(invoice);
      const customerId = asId(invoice.customer);
      if (subscriptionId) {
        const subscription = await retrieveSubscription(subscriptionId);
        if (subscription) {
          await applySubscription(subscription, "active");
          return;
        }
      }
      await applyMembershipUpdate({
        customerId,
        subscriptionId,
        status: "active",
      });
      return;
    }
    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionId = invoiceSubscriptionId(invoice);
      const customerId = asId(invoice.customer);
      if (subscriptionId) {
        const subscription = await retrieveSubscription(subscriptionId);
        if (subscription) {
          const mapped = mapStripeSubscriptionStatus(subscription.status);
          await applySubscription(subscription, mapped === "canceled" ? "canceled" : "past_due");
          return;
        }
      }
      await applyMembershipUpdate({
        customerId,
        subscriptionId,
        status: "past_due",
      });
      return;
    }
    default:
      return;
  }
}
