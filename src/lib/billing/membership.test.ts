import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";

const dbPath = path.join(os.tmpdir(), `pokeyield-membership-${process.pid}.sqlite`);
process.env.ACCOUNTS_SQLITE_PATH = dbPath;

describe("membership storage", () => {
  before(() => {
    for (const suffix of ["", "-shm", "-wal"]) {
      fs.rmSync(`${dbPath}${suffix}`, { force: true });
    }
  });

  after(() => {
    for (const suffix of ["", "-shm", "-wal"]) {
      fs.rmSync(`${dbPath}${suffix}`, { force: true });
    }
  });

  it("stores the Stripe customer id and subscription status on the user", async () => {
    (globalThis as { __pokeyieldAccountsDb?: unknown }).__pokeyieldAccountsDb = undefined;
    const { getAccountsDb } = await import("../accounts/db");
    const { applyMembershipUpdate, getMembershipForUser, saveStripeCustomerId } = await import("./membership");

    const db = await getAccountsDb();
    await db.execute({
      sql: `INSERT INTO users (id, username, email, password_hash, email_verified, verification_required, created_at)
            VALUES (?, ?, ?, ?, 1, 0, ?)`,
      args: ["user-1", "memberone", "member@example.com", "hash", new Date().toISOString()],
    });

    const initial = await getMembershipForUser("user-1");
    assert.equal(initial?.status, "none");
    assert.equal(initial?.stripeCustomerId, null);

    await saveStripeCustomerId("user-1", "cus_test_1");
    await applyMembershipUpdate({
      userId: "user-1",
      customerId: "cus_test_1",
      subscriptionId: "sub_test_1",
      status: "active",
    });
    assert.equal((await getMembershipForUser("user-1"))?.status, "active");

    await applyMembershipUpdate({ customerId: "cus_test_1", status: "past_due" });
    assert.equal((await getMembershipForUser("user-1"))?.status, "past_due");

    await applyMembershipUpdate({ subscriptionId: "sub_test_1", status: "canceled" });
    const canceled = await getMembershipForUser("user-1");
    assert.equal(canceled?.status, "canceled");
    assert.equal(canceled?.stripeCustomerId, "cus_test_1");
  });
});
