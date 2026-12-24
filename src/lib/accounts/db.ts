import { createClient, type Client } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";
import { hostedDatabaseConfigured, isHostedRuntime } from "./config";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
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

async function migrate(client: Client) {
  await client.execute("PRAGMA foreign_keys = ON");
  const userColumns = await tableColumns(client, "users");
  if (userColumns.includes("email") || userColumns.includes("email_verified")) {
    await client.execute("DROP TABLE IF EXISTS email_codes");
    await client.execute("DROP TABLE IF EXISTS sessions");
    await client.execute("DROP TABLE IF EXISTS portfolio_items");
    await client.execute("DROP TABLE IF EXISTS wishlist_items");
    await client.execute("DROP TABLE IF EXISTS users");
  }
  for (const statement of SCHEMA.split(";").map((part) => part.trim()).filter(Boolean)) {
    await client.execute(statement);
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
