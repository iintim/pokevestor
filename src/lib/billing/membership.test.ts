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
    assert.equal(initial?.complimentary, false);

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
    assert.equal(canceled?.complimentary, false);
  });

  it("grants complimentary membership only to pokeyield_test and clears leftover Stripe ids once", async () => {
    (globalThis as { __pokeyieldAccountsDb?: unknown }).__pokeyieldAccountsDb = undefined;
    const { getAccountsDb } = await import("../accounts/db");
    const { applyMembershipUpdate, getMembershipForUser } = await import("./membership");
    const { membershipUnlocksV2 } = await import("./status");

    const db = await getAccountsDb();
    await db.execute({
      sql: `INSERT INTO users (id, username, email, password_hash, email_verified, verification_required, created_at, stripe_customer_id, stripe_subscription_id, subscription_status)
            VALUES (?, ?, ?, ?, 1, 0, ?, ?, ?, ?)`,
      args: [
        "user-test",
        "pokeyield_test",
        "test@example.com",
        "hash",
        new Date().toISOString(),
        "cus_sandbox_old",
        "sub_sandbox_old",
        "active",
      ],
    });
    await db.execute({
      sql: `INSERT INTO users (id, username, email, password_hash, email_verified, verification_required, created_at, stripe_customer_id, stripe_subscription_id, subscription_status)
            VALUES (?, ?, ?, ?, 1, 0, ?, ?, ?, ?)`,
      args: [
        "user-other",
        "other_member",
        "other@example.com",
        "hash",
        new Date().toISOString(),
        "cus_other",
        "sub_other",
        "active",
      ],
    });

    (globalThis as { __pokeyieldAccountsDb?: unknown }).__pokeyieldAccountsDb = undefined;
    await getAccountsDb();

    const granted = await getMembershipForUser("user-test");
    assert.equal(granted?.complimentary, true);
    assert.equal(granted?.stripeCustomerId, null);
    assert.equal(granted?.stripeSubscriptionId, null);
    assert.equal(granted?.status, "active");
    assert.equal(membershipUnlocksV2(granted?.status, granted?.complimentary), true);

    const other = await getMembershipForUser("user-other");
    assert.equal(other?.complimentary, false);
    assert.equal(other?.stripeCustomerId, "cus_other");
    assert.equal(other?.status, "active");

    await applyMembershipUpdate({ userId: "user-test", status: "canceled" });
    const afterCancel = await getMembershipForUser("user-test");
    assert.equal(afterCancel?.status, "canceled");
    assert.equal(afterCancel?.complimentary, true);
    assert.equal(membershipUnlocksV2(afterCancel?.status, afterCancel?.complimentary), true);

    await db.execute({
      sql: "UPDATE users SET stripe_customer_id = ? WHERE id = ?",
      args: ["cus_later", "user-test"],
    });
    (globalThis as { __pokeyieldAccountsDb?: unknown }).__pokeyieldAccountsDb = undefined;
    await getAccountsDb();
    assert.equal((await getMembershipForUser("user-test"))?.stripeCustomerId, "cus_later");
  });
});
