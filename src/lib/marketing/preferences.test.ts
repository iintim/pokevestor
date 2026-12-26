import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";

const dbPath = path.join(os.tmpdir(), `pokeyield-marketing-${process.pid}.sqlite`);
process.env.ACCOUNTS_SQLITE_PATH = dbPath;
process.env.MARKETING_MAIL_DISABLED = "1";

describe("marketing preferences", () => {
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

  it("sends weekly mail only to opted-in verified accounts and logged-out subscribers", async () => {
    (globalThis as { __pokeyieldAccountsDb?: unknown }).__pokeyieldAccountsDb = undefined;
    const { getAccountsDb } = await import("../accounts/db");
    const {
      listMembershipRecipients,
      listWeeklyRecipients,
      setMarketingOptInForUser,
      subscribeEmail,
      unsubscribeByToken,
    } = await import("./preferences");
    const db = await getAccountsDb();
    const now = new Date().toISOString();

    await db.execute({
      sql: `INSERT INTO users (id, username, email, password_hash, email_verified, verification_required, created_at, marketing_opt_in)
            VALUES (?, ?, ?, ?, 1, 0, ?, 0)`,
      args: ["user-out", "opt_out", "out@example.com", "hash", now],
    });
    await db.execute({
      sql: `INSERT INTO users (id, username, email, password_hash, email_verified, verification_required, created_at, marketing_opt_in)
            VALUES (?, ?, ?, ?, 1, 0, ?, 1)`,
      args: ["user-in", "opt_in", "in@example.com", "hash", now],
    });
    await db.execute({
      sql: `INSERT INTO users (id, username, email, password_hash, email_verified, verification_required, created_at, marketing_opt_in, complimentary_membership)
            VALUES (?, ?, ?, ?, 1, 0, ?, 1, 1)`,
      args: ["user-member", "member_user", "member@example.com", "hash", now],
    });
    await db.execute({
      sql: `INSERT INTO users (id, username, email, password_hash, email_verified, verification_required, created_at, marketing_opt_in)
            VALUES (?, ?, ?, ?, 0, 1, ?, 1)`,
      args: ["user-unverified", "pending_user", "pending@example.com", "hash", now],
    });

    const guest = await subscribeEmail("guest@example.com");
    assert.equal("ok" in guest, true);

    const weekly = await listWeeklyRecipients();
    const weeklyEmails = weekly.map((row) => row.email).sort();
    assert.deepEqual(weeklyEmails, ["guest@example.com", "in@example.com", "member@example.com"]);

    const membership = await listMembershipRecipients();
    const membershipEmails = membership.map((row) => row.email).sort();
    assert.deepEqual(membershipEmails, ["guest@example.com", "in@example.com"]);

    const optedIn = weekly.find((row) => row.email === "in@example.com");
    assert.ok(optedIn);
    const unsub = await unsubscribeByToken(optedIn.unsubscribeToken);
    assert.equal("ok" in unsub, true);

    const after = await listWeeklyRecipients();
    assert.equal(after.some((row) => row.email === "in@example.com"), false);

    await setMarketingOptInForUser("user-out", true);
    const turnedOn = await listWeeklyRecipients();
    assert.equal(turnedOn.some((row) => row.email === "out@example.com"), true);
  });

  it("does not send marketing mail while MARKETING_MAIL_DISABLED is set", async () => {
    const { sendMarketingEmails } = await import("./send");
    const result = await sendMarketingEmails(new Date("2026-12-21T09:00:00Z"));
    assert.equal(result.dryRun, true);
    assert.equal(result.weeklySent, 0);
    assert.equal(result.membershipSent, 0);
  });
});
