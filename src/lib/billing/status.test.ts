import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  mapStripeSubscriptionStatus,
  membershipStatusLabel,
  membershipUnlocksV2,
  parseMembershipStatus,
} from "./status";

describe("membership status", () => {
  it("maps Stripe subscription statuses onto membership states", () => {
    assert.equal(mapStripeSubscriptionStatus("active"), "active");
    assert.equal(mapStripeSubscriptionStatus("trialing"), "active");
    assert.equal(mapStripeSubscriptionStatus("past_due"), "past_due");
    assert.equal(mapStripeSubscriptionStatus("unpaid"), "past_due");
    assert.equal(mapStripeSubscriptionStatus("canceled"), "canceled");
    assert.equal(mapStripeSubscriptionStatus("incomplete_expired"), "canceled");
    assert.equal(mapStripeSubscriptionStatus("incomplete"), "none");
  });

  it("unlocks V2 only for an active membership", () => {
    assert.equal(membershipUnlocksV2("active"), true);
    assert.equal(membershipUnlocksV2("past_due"), false);
    assert.equal(membershipUnlocksV2("canceled"), false);
    assert.equal(membershipUnlocksV2("none"), false);
  });

  it("labels stored statuses for the dashboard", () => {
    assert.equal(parseMembershipStatus("past_due"), "past_due");
    assert.equal(parseMembershipStatus("weird"), "none");
    assert.equal(membershipStatusLabel("none"), "Free");
    assert.equal(membershipStatusLabel("active"), "Active");
    assert.equal(membershipStatusLabel("past_due"), "Past due");
    assert.equal(membershipStatusLabel("canceled"), "Canceled");
  });
});
