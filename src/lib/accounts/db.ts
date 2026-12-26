import { createClient, type Client } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";
import { hostedDatabaseConfigured, isHostedRuntime } from "./config";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  email TEXT,
  password_hash TEXT NOT NULL,
  email_verified INTEGER NOT NULL DEFAULT 0,
  verification_required INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  subscription_status TEXT NOT NULL DEFAULT 'none',
  complimentary_membership INTEGER NOT NULL DEFAULT 0,
  marketing_opt_in INTEGER NOT NULL DEFAULT 0,
  marketing_unsub_token TEXT,
  marketing_weekly_key TEXT,
  marketing_membership_sent_at TEXT
);

CREATE TABLE IF NOT EXISTS email_codes (
  user_id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  sent_at TEXT NOT NULL,
  mail_sent INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS portfolio_items (
  user_id TEXT NOT NULL,
  card_id TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  paid_usd REAL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, card_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS wishlist_items (
  user_id TEXT NOT NULL,
  card_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, card_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS password_resets (
  user_id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  sent_at TEXT NOT NULL,
  mail_sent INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS password_changes (
  user_id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  sent_at TEXT NOT NULL,
  mail_sent INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS price_alerts (
  user_id TEXT NOT NULL,
  card_id TEXT NOT NULL,
  target_usd REAL NOT NULL,
  last_seen_usd REAL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  alert_target INTEGER NOT NULL DEFAULT 1,
  alert_drop INTEGER NOT NULL DEFAULT 0,
  alert_site_low INTEGER NOT NULL DEFAULT 0,
  min_seen_usd REAL,
  PRIMARY KEY (user_id, card_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS marketing_subscribers (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  opted_in INTEGER NOT NULL DEFAULT 0,
  unsub_token TEXT NOT NULL UNIQUE,
  user_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  weekly_key TEXT,
  membership_sent_at TEXT
);

CREATE TABLE IF NOT EXISTS marketing_week_moves (
  card_id TEXT PRIMARY KEY,
  change7d REAL NOT NULL,
  as_of TEXT NOT NULL
);
`;

type DbState = {
  client: Client | null;
  ready: Promise<void> | null;
};

const globalDb = globalThis as typeof globalThis & { __pokeyieldAccountsDb?: DbState };

function state(): DbState {
  if (!globalDb.__pokeyieldAccountsDb) {
    globalDb.__pokeyieldAccountsDb = { client: null, ready: null };
  }
  return globalDb.__pokeyieldAccountsDb;
}

function localDbUrl(): string {
  const override = process.env.ACCOUNTS_SQLITE_PATH?.trim();
  if (override) {
    fs.mkdirSync(path.dirname(override), { recursive: true });
    return `file:${override}`;
  }
  const dir = path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  return `file:${path.join(dir, "accounts.sqlite")}`;
}

function openClient(): Client {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
  if (url && authToken) {
    return createClient({ url, authToken });
  }
  if (isHostedRuntime()) {
    throw new Error("Account storage is not configured for this host.");
  }
  return createClient({ url: localDbUrl() });
}

async function tableColumns(client: Client, table: string): Promise<string[]> {
  const result = await client.execute(`PRAGMA table_info(${table})`);
  return result.rows.map((row) => String((row as unknown as { name: string }).name));
}

async function addColumnIfMissing(client: Client, table: string, column: string, definition: string) {
  const columns = await tableColumns(client, table);
  if (!columns.includes(column)) {
    await client.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

async function migrate(client: Client) {
  await client.execute("PRAGMA foreign_keys = ON");
  for (const statement of SCHEMA.split(";").map((part) => part.trim()).filter(Boolean)) {
    await client.execute(statement);
  }

  const userColumns = await tableColumns(client, "users");
  if (userColumns.length > 0) {
    await addColumnIfMissing(client, "users", "email", "TEXT");
    await addColumnIfMissing(client, "users", "email_verified", "INTEGER NOT NULL DEFAULT 0");
    await addColumnIfMissing(client, "users", "verification_required", "INTEGER NOT NULL DEFAULT 0");
    await addColumnIfMissing(client, "users", "stripe_customer_id", "TEXT");
    await addColumnIfMissing(client, "users", "stripe_subscription_id", "TEXT");
    await addColumnIfMissing(client, "users", "subscription_status", "TEXT NOT NULL DEFAULT 'none'");
    await addColumnIfMissing(client, "users", "complimentary_membership", "INTEGER NOT NULL DEFAULT 0");
    await addColumnIfMissing(client, "users", "marketing_opt_in", "INTEGER NOT NULL DEFAULT 0");
    await addColumnIfMissing(client, "users", "marketing_unsub_token", "TEXT");
    await addColumnIfMissing(client, "users", "marketing_weekly_key", "TEXT");
    await addColumnIfMissing(client, "users", "marketing_membership_sent_at", "TEXT");
  }

  await client.execute(
    "CREATE UNIQUE INDEX IF NOT EXISTS users_marketing_unsub_token ON users(marketing_unsub_token) WHERE marketing_unsub_token IS NOT NULL AND marketing_unsub_token != ''",
  );

  // Permanent test membership. Only this username is updated. Stripe ids are
  // cleared on the first grant so a leftover sandbox customer cannot block a
  // later checkout after live keys. Later migrates leave those ids alone.
  await client.execute({
    sql: `UPDATE users
          SET complimentary_membership = 1,
              stripe_customer_id = CASE WHEN IFNULL(complimentary_membership, 0) = 0 THEN NULL ELSE stripe_customer_id END,
              stripe_subscription_id = CASE WHEN IFNULL(complimentary_membership, 0) = 0 THEN NULL ELSE stripe_subscription_id END
          WHERE username = ? COLLATE NOCASE`,
    args: ["pokeyield_test"],
  });

  await client.execute(
    "CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users(email) WHERE email IS NOT NULL AND email != ''",
  );
  await client.execute(
    "CREATE UNIQUE INDEX IF NOT EXISTS users_stripe_customer_unique ON users(stripe_customer_id) WHERE stripe_customer_id IS NOT NULL AND stripe_customer_id != ''",
  );

  const codeColumns = await tableColumns(client, "email_codes");
  if (codeColumns.length > 0) {
    await addColumnIfMissing(client, "email_codes", "mail_sent", "INTEGER NOT NULL DEFAULT 0");
  }

  const alertColumns = await tableColumns(client, "price_alerts");
  if (alertColumns.length > 0) {
    await addColumnIfMissing(client, "price_alerts", "alert_target", "INTEGER NOT NULL DEFAULT 1");
    await addColumnIfMissing(client, "price_alerts", "alert_drop", "INTEGER NOT NULL DEFAULT 0");
    await addColumnIfMissing(client, "price_alerts", "alert_site_low", "INTEGER NOT NULL DEFAULT 0");
    await addColumnIfMissing(client, "price_alerts", "min_seen_usd", "REAL");
  }
}

export async function getAccountsDb(): Promise<Client> {
  const s = state();
  if (!s.client) {
    s.client = openClient();
    s.ready = migrate(s.client);
  }
  await s.ready;
  return s.client;
}

export function accountsStorageReady(): boolean {
  if (hostedDatabaseConfigured()) return true;
  return !isHostedRuntime();
}
