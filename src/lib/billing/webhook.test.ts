import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import Stripe from "stripe";
import { parseStripeWebhook } from "./webhook";

const ORIGINAL = {
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
};

afterEach(() => {
  restore("STRIPE_WEBHOOK_SECRET", ORIGINAL.STRIPE_WEBHOOK_SECRET);
  restore("STRIPE_SECRET_KEY", ORIGINAL.STRIPE_SECRET_KEY);
});

function restore(name: string, value: string | undefined) {
  if (value == null) delete process.env[name];
  else process.env[name] = value;
}

describe("stripe webhook parsing", () => {
  it("does not throw when the webhook secret is missing", () => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    const result = parseStripeWebhook("{}", "t=1,v1=abc");
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.status, 503);
      assert.match(result.error, /STRIPE_WEBHOOK_SECRET/);
    }
  });

  it("verifies a signed payload when the secret is set", () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_membership";
    process.env.STRIPE_SECRET_KEY = "sk_test_membership";
    const payload = JSON.stringify({
      id: "evt_test",
      object: "event",
      type: "customer.subscription.updated",
      data: { object: { id: "sub_test", object: "subscription", status: "past_due" } },
    });
    const stripe = new Stripe("sk_test_membership");
    const signature = stripe.webhooks.generateTestHeaderString({
      payload,
      secret: "whsec_test_membership",
    });

    const ok = parseStripeWebhook(payload, signature);
    assert.equal(ok.ok, true);
    if (ok.ok) assert.equal(ok.event.type, "customer.subscription.updated");

    const bad = parseStripeWebhook(payload, "t=1,v1=nope");
    assert.equal(bad.ok, false);
    if (!bad.ok) assert.equal(bad.status, 400);
  });

  it("verifies a signed payload when a live secret key is present", () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_live_membership";
    process.env.STRIPE_SECRET_KEY = "sk_live_membership";
    const payload = JSON.stringify({
      id: "evt_live",
      object: "event",
      type: "customer.subscription.updated",
      data: { object: { id: "sub_live", object: "subscription", status: "active" } },
    });
    const stripe = new Stripe("sk_live_membership");
    const signature = stripe.webhooks.generateTestHeaderString({
      payload,
      secret: "whsec_live_membership",
    });

    const ok = parseStripeWebhook(payload, signature);
    assert.equal(ok.ok, true);
    if (ok.ok) assert.equal(ok.event.type, "customer.subscription.updated");
  });
});
