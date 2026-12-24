import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import type Stripe from "stripe";

const dbPath = path.join(os.tmpdir(), `pokeyield-events-${process.pid}.sqlite`);
process.env.ACCOUNTS_SQLITE_PATH = dbPath;

function subscriptionEvent(
  type: "customer.subscription.updated" | "customer.subscription.deleted",
  status: string,
): Stripe.Event {
  return {
    id: `evt_${status}`,
    object: "event",
    type,
    data: {
      object: {
        id: "sub_event_1",
        object: "subscription",
        status,
        customer: "cus_event_1",
        metadata: { userId: "user-event" },
      },
    },
  } as unknown as Stripe.Event;
}

describe("stripe membership events", () => {
  before(async () => {
    for (const suffix of ["", "-shm", "-wal"]) {
      fs.rmSync(`${dbPath}${suffix}`, { force: true });
    }
    (globalThis as { __pokeyieldAccountsDb?: unknown }).__pokeyieldAccountsDb = undefined;
    const { getAccountsDb } = await import("../accounts/db");
    const db = await getAccountsDb();
    await db.execute({
      sql: `INSERT INTO users (id, username, email, password_hash, email_verified, verification_required, created_at)
            VALUES (?, ?, ?, ?, 1, 0, ?)`,
      args: ["user-event", "eventuser", "event@example.com", "hash", new Date().toISOString()],
    });
  });

  after(() => {
    for (const suffix of ["", "-shm", "-wal"]) {
      fs.rmSync(`${dbPath}${suffix}`, { force: true });
    }
  });

  it("marks membership active, past due, and canceled", async () => {
    const { handleStripeEvent } = await import("./events");
    const { getMembershipForUser } = await import("./membership");

    await handleStripeEvent(subscriptionEvent("customer.subscription.updated", "active"));
    assert.equal((await getMembershipForUser("user-event"))?.status, "active");

    await handleStripeEvent(subscriptionEvent("customer.subscription.updated", "past_due"));
    assert.equal((await getMembershipForUser("user-event"))?.status, "past_due");

    await handleStripeEvent(subscriptionEvent("customer.subscription.deleted", "canceled"));
    assert.equal((await getMembershipForUser("user-event"))?.status, "canceled");
  });

  it("keeps complimentary membership after a canceled webhook", async () => {
    const { getAccountsDb } = await import("../accounts/db");
    const { handleStripeEvent } = await import("./events");
    const { getMembershipForUser } = await import("./membership");
    const { membershipUnlocksV2 } = await import("./status");

    const db = await getAccountsDb();
    await db.execute({
      sql: `INSERT INTO users (id, username, email, password_hash, email_verified, verification_required, created_at, complimentary_membership)
            VALUES (?, ?, ?, ?, 1, 0, ?, 1)`,
      args: ["user-comp", "compuser", "comp@example.com", "hash", new Date().toISOString()],
    });
    await db.execute({
      sql: "UPDATE users SET stripe_customer_id = ?, stripe_subscription_id = ?, subscription_status = ? WHERE id = ?",
      args: ["cus_comp_1", "sub_comp_1", "active", "user-comp"],
    });

    await handleStripeEvent({
      id: "evt_comp_canceled",
      object: "event",
      type: "customer.subscription.deleted",
      data: {
        object: {
          id: "sub_comp_1",
          object: "subscription",
          status: "canceled",
          customer: "cus_comp_1",
          metadata: { userId: "user-comp" },
        },
      },
    } as unknown as Stripe.Event);

    const membership = await getMembershipForUser("user-comp");
    assert.equal(membership?.status, "canceled");
    assert.equal(membership?.complimentary, true);
    assert.equal(membershipUnlocksV2(membership?.status, membership?.complimentary), true);
  });
});
