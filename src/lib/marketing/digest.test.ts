import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildMembershipEmail, buildWeeklyEmail } from "./digest";
import { changeFromHistory, usableChange } from "./moves";
import { isoWeekKey, membershipEmailDue } from "./site";

describe("marketing email copy", () => {
  it("builds a weekly email from site ranks and prices", () => {
    const email = buildWeeklyEmail({
      name: "Tim",
      unsubscribeToken: "token-weekly",
      weekChanges: new Map(),
    });
    assert.match(email.subject, /weekly/i);
    assert.match(email.text, /Price updates/);
    assert.match(email.text, /News/);
    assert.match(email.text, /Strongest cards to invest in/);
    assert.match(email.text, /Top performers for the week/);
    assert.match(email.text, /Top performers for the month/);
    assert.match(email.text, /Not financial advice\. Prices change\. Please do your own research\./);
    assert.match(email.text, /https:\/\/pokeyield\.co\.uk\/unsubscribe\?token=token-weekly/);
    assert.match(email.text, /V1 rank 1/);
  });

  it("builds a membership email with the free and paid comparison", () => {
    const email = buildMembershipEmail({
      name: "Tim",
      unsubscribeToken: "token-member",
    });
    assert.match(email.subject, /£2 a month/);
    assert.match(email.text, /What membership includes/);
    assert.match(email.text, /Wishlist:.*Included \| Included/);
    assert.match(email.text, /V2 ranking:.*Not included \| Included/);
    assert.match(email.text, /Email alerts:.*Not included \| Included/);
    assert.match(email.text, /https:\/\/pokeyield\.co\.uk\/membership/);
    assert.match(email.text, /Not financial advice/);
    assert.match(email.text, /unsubscribe\?token=token-member/);
  });
});

describe("weekly price moves", () => {
  it("compares the latest history price with the price about a week earlier", () => {
    const change = changeFromHistory({
      days: ["2026-12-18", "2026-12-19", "2026-12-25", "2026-12-26"],
      series: [10, 10, 12, 12],
    });
    assert.equal(change, 0.2);
  });

  it("ignores extreme or missing moves when ranking performers", () => {
    assert.equal(usableChange(0.12), true);
    assert.equal(usableChange(3), false);
    assert.equal(usableChange(-0.1), false);
    assert.equal(usableChange(null), false);
  });
});

describe("marketing schedule helpers", () => {
  it("uses an ISO week key", () => {
    assert.equal(isoWeekKey(new Date("2026-12-21T09:00:00Z")), "2026-W52");
  });

  it("treats a membership email as due after 28 days", () => {
    assert.equal(membershipEmailDue(null), true);
    assert.equal(membershipEmailDue("2026-12-01T00:00:00Z", new Date("2026-12-20T00:00:00Z")), false);
    assert.equal(membershipEmailDue("2026-11-01T00:00:00Z", new Date("2026-12-20T00:00:00Z")), true);
  });
});
