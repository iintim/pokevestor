import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  mapStripeSubscriptionStatus,
  membershipStatusLabel,
  membershipUnlocksAlerts,
  membershipUnlocksV2,
  parseComplimentaryMembership,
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

  it("unlocks V2 for an active membership or a complimentary grant", () => {
    assert.equal(membershipUnlocksV2("active"), true);
    assert.equal(membershipUnlocksV2("past_due"), false);
    assert.equal(membershipUnlocksV2("canceled"), false);
    assert.equal(membershipUnlocksV2("none"), false);
    assert.equal(membershipUnlocksV2("canceled", true), true);
    assert.equal(membershipUnlocksV2("none", true), true);
    assert.equal(membershipUnlocksV2("past_due", true), true);
    assert.equal(parseComplimentaryMembership(1), true);
    assert.equal(parseComplimentaryMembership(0), false);
  });

  it("unlocks email alerts for the same paid or complimentary members", () => {
    assert.equal(membershipUnlocksAlerts("active"), true);
    assert.equal(membershipUnlocksAlerts("none"), false);
    assert.equal(membershipUnlocksAlerts("canceled"), false);
    assert.equal(membershipUnlocksAlerts("canceled", true), true);
  });

  it("labels stored statuses for the dashboard", () => {
    assert.equal(parseMembershipStatus("past_due"), "past_due");
    assert.equal(parseMembershipStatus("weird"), "none");
    assert.equal(membershipStatusLabel("none"), "Free");
    assert.equal(membershipStatusLabel("active"), "Active");
    assert.equal(membershipStatusLabel("past_due"), "Past due");
    assert.equal(membershipStatusLabel("canceled"), "Canceled");
    assert.equal(membershipStatusLabel("canceled", true), "Complimentary");
  });
});
