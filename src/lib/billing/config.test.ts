import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  FALLBACK_STRIPE_PRICE_ID,
  stripeCheckoutBlockedReason,
  stripeCheckoutReady,
  stripeKeyMode,
  stripePriceId,
} from "./config";

const ORIGINAL = {
  STRIPE_PRICE_ID: process.env.STRIPE_PRICE_ID,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
};

afterEach(() => {
  restore("STRIPE_PRICE_ID", ORIGINAL.STRIPE_PRICE_ID);
  restore("STRIPE_SECRET_KEY", ORIGINAL.STRIPE_SECRET_KEY);
});

function restore(name: string, value: string | undefined) {
  if (value == null) delete process.env[name];
  else process.env[name] = value;
}

describe("stripe config", () => {
  it("reads STRIPE_PRICE_ID and falls back to the sandbox membership price", () => {
    delete process.env.STRIPE_PRICE_ID;
    assert.equal(stripePriceId(), FALLBACK_STRIPE_PRICE_ID);
    process.env.STRIPE_PRICE_ID = "price_from_env";
    assert.equal(stripePriceId(), "price_from_env");
  });

  it("accepts sandbox or live secret keys from the environment", () => {
    delete process.env.STRIPE_SECRET_KEY;
    assert.equal(stripeCheckoutReady(), false);
    assert.match(stripeCheckoutBlockedReason() ?? "", /not configured/);

    process.env.STRIPE_SECRET_KEY = "sk_test_example";
    assert.equal(stripeKeyMode(process.env.STRIPE_SECRET_KEY), "test");
    assert.equal(stripeCheckoutReady(), true);
    assert.equal(stripeCheckoutBlockedReason(), null);

    process.env.STRIPE_SECRET_KEY = "sk_live_example";
    assert.equal(stripeKeyMode(process.env.STRIPE_SECRET_KEY), "live");
    assert.equal(stripeCheckoutReady(), true);
    assert.equal(stripeCheckoutBlockedReason(), null);

    process.env.STRIPE_SECRET_KEY = "rk_live_example";
    assert.equal(stripeKeyMode(process.env.STRIPE_SECRET_KEY), "live");
    assert.equal(stripeCheckoutReady(), true);
    assert.equal(stripeCheckoutBlockedReason(), null);

    process.env.STRIPE_SECRET_KEY = "not_a_stripe_key";
    assert.equal(stripeKeyMode(process.env.STRIPE_SECRET_KEY), "unknown");
    assert.equal(stripeCheckoutReady(), false);
    assert.match(stripeCheckoutBlockedReason() ?? "", /secret key/);
  });
});
