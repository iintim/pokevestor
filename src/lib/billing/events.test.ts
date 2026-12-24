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
});
