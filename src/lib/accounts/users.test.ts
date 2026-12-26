import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { hashSecretValue } from "./crypto";

const dbPath = path.join(os.tmpdir(), `pokeyield-users-${process.pid}.sqlite`);
process.env.ACCOUNTS_SQLITE_PATH = dbPath;

async function findStoredCode(userId: string, prefix: string, storedHash: string): Promise<string> {
  for (let i = 0; i < 1_000_000; i += 1) {
    const code = String(i).padStart(6, "0");
    if (hashSecretValue(`${userId}:${prefix}${code}`) === storedHash) return code;
  }
  throw new Error("Could not recover the stored code.");
}

describe("account username and password changes", () => {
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

  it("rejects a username that another account already uses", async () => {
    (globalThis as { __pokeyieldAccountsDb?: unknown }).__pokeyieldAccountsDb = undefined;
    const { getAccountsDb } = await import("./db");
    const { changeUsername } = await import("./users");
    const db = await getAccountsDb();
    const now = new Date().toISOString();
    await db.execute({
      sql: `INSERT INTO users (id, username, email, password_hash, email_verified, verification_required, created_at)
            VALUES (?, ?, ?, ?, 1, 0, ?)`,
      args: ["user-a", "alpha_user", "alpha@example.com", "hash", now],
    });
    await db.execute({
      sql: `INSERT INTO users (id, username, email, password_hash, email_verified, verification_required, created_at)
            VALUES (?, ?, ?, ?, 1, 0, ?)`,
      args: ["user-b", "beta_user", "beta@example.com", "hash", now],
    });

    const taken = await changeUsername("user-a", "BETA_USER");
    assert.equal("error" in taken, true);
    if ("error" in taken) assert.equal(taken.error, "That username is already taken.");

    const invalid = await changeUsername("user-a", "no");
    assert.equal("error" in invalid, true);

    const changed = await changeUsername("user-a", "alpha_renamed");
    assert.equal("user" in changed, true);
    if ("user" in changed) assert.equal(changed.user.username, "alpha_renamed");
  });

  it("changes the password only after the emailed code matches", async () => {
    (globalThis as { __pokeyieldAccountsDb?: unknown }).__pokeyieldAccountsDb = undefined;
    const { getAccountsDb } = await import("./db");
    const { authenticate, changePasswordWithCode, requestPasswordChange } = await import("./users");
    const { hashPassword } = await import("./crypto");
    const db = await getAccountsDb();
    await db.execute({
      sql: `INSERT INTO users (id, username, email, password_hash, email_verified, verification_required, created_at)
            VALUES (?, ?, ?, ?, 1, 0, ?)`,
      args: ["user-pass", "pass_user", "pass@example.com", await hashPassword("old-password"), new Date().toISOString()],
    });

    const requested = await requestPasswordChange("user-pass");
    assert.equal("error" in requested, true);

    const stored = await db.execute({
      sql: "SELECT code_hash FROM password_changes WHERE user_id = ?",
      args: ["user-pass"],
    });
    const codeHash = String((stored.rows[0] as unknown as { code_hash: string }).code_hash);
    const code = await findStoredCode("user-pass", "change:", codeHash);

    const wrong = await changePasswordWithCode({
      userId: "user-pass",
      code: "000000" === code ? "111111" : "000000",
      password: "new-password",
    });
    assert.equal("error" in wrong, true);

    const tooShort = await changePasswordWithCode({
      userId: "user-pass",
      code,
      password: "short",
    });
    assert.equal("error" in tooShort, true);

    const changed = await changePasswordWithCode({
      userId: "user-pass",
      code,
      password: "new-password",
    });
    assert.equal("ok" in changed, true);

    const oldLogin = await authenticate("pass_user", "old-password");
    assert.equal("error" in oldLogin, true);
    const newLogin = await authenticate("pass_user", "new-password");
    assert.equal("user" in newLogin, true);
  });
});
