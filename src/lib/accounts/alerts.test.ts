import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import {
  priceCrossedTarget,
  priceHitSiteLow,
  priceWentDown,
  triggeredAlertKinds,
} from "./alerts";

describe("price alert triggers", () => {
  it("keeps the existing target-price cross", () => {
    assert.equal(priceCrossedTarget(12, 9, 10), true);
    assert.equal(priceCrossedTarget(9, 12, 10), true);
    assert.equal(priceCrossedTarget(12, 11, 10), false);
    assert.equal(priceCrossedTarget(null, 9, 10), false);
  });

  it("fires when the site price goes down", () => {
    assert.equal(priceWentDown(10, 9.5), true);
    assert.equal(priceWentDown(10, 10), false);
    assert.equal(priceWentDown(10, 11), false);
    assert.equal(priceWentDown(null, 9), false);
  });

  it("fires a new site low only below the lowest recorded price", () => {
    assert.equal(priceHitSiteLow(10, 8, 7.5), true);
    assert.equal(priceHitSiteLow(10, 8, 8), false);
    assert.equal(priceHitSiteLow(10, 8, 9), false);
    assert.equal(priceHitSiteLow(null, 8, 7), false);
  });

  it("collects only the alert types the member chose", () => {
    assert.deepEqual(
      triggeredAlertKinds(
        {
          alertTarget: true,
          alertDrop: true,
          alertSiteLow: true,
          targetUsd: 10,
          lastSeenUsd: 12,
          minSeenUsd: 11,
        },
        9,
      ),
      ["target", "drop", "site_low"],
    );
    assert.deepEqual(
      triggeredAlertKinds(
        {
          alertTarget: false,
          alertDrop: true,
          alertSiteLow: false,
          targetUsd: null,
          lastSeenUsd: 12,
          minSeenUsd: 12,
        },
        11,
      ),
      ["drop"],
    );
  });
});

const dbPath = path.join(os.tmpdir(), `pokeyield-alerts-${process.pid}.sqlite`);
process.env.ACCOUNTS_SQLITE_PATH = dbPath;

describe("price alert storage", () => {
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

  it("keeps existing target alerts and adds the new alert flags", async () => {
    (globalThis as { __pokeyieldAccountsDb?: unknown }).__pokeyieldAccountsDb = undefined;
    const { getAccountsDb } = await import("./db");
    const { getPriceAlert } = await import("./alerts");
    const db = await getAccountsDb();
    await db.execute({
      sql: `INSERT INTO users (id, username, email, password_hash, email_verified, verification_required, created_at)
            VALUES (?, ?, ?, ?, 1, 0, ?)`,
      args: ["user-alert", "alertuser", "alert@example.com", "hash", new Date().toISOString()],
    });
    await db.execute({
      sql: `INSERT INTO price_alerts (user_id, card_id, target_usd, last_seen_usd, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: ["user-alert", "english/base-set/4/unlimited-holo", 50, 60, new Date().toISOString(), new Date().toISOString()],
    });

    const stored = await getPriceAlert("user-alert", "english/base-set/4/unlimited-holo");
    assert.equal(stored?.alertTarget, true);
    assert.equal(stored?.alertDrop, false);
    assert.equal(stored?.alertSiteLow, false);
    assert.equal(stored?.targetUsd, 50);
  });
});
