/**
 * Grant complimentary membership to one username. Defaults to pokeyield_test.
 * Does not print secrets, password hashes, or database tokens.
 *
 * Local: ACCOUNTS_SQLITE_PATH or data/accounts.sqlite
 * Hosted: TURSO_DATABASE_URL and TURSO_AUTH_TOKEN
 */
import { getAccountsDb } from "../src/lib/accounts/db";

async function main() {
  const username = (process.argv[2] ?? "pokeyield_test").trim();
  if (!username) {
    console.error("Enter a username.");
    process.exit(1);
  }

  const db = await getAccountsDb();
  const found = await db.execute({
    sql: "SELECT id, username FROM users WHERE username = ? COLLATE NOCASE",
    args: [username],
  });
  const row = found.rows[0] as unknown as { id: string; username: string } | undefined;
  if (!row) {
    console.error(`No account named ${username}.`);
    process.exit(1);
  }

  await db.execute({
    sql: `UPDATE users
          SET complimentary_membership = 1,
              stripe_customer_id = NULL,
              stripe_subscription_id = NULL
          WHERE id = ?`,
    args: [row.id],
  });

  console.log(JSON.stringify({ username: row.username, complimentary: true, clearedStripeIds: true }));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Could not grant complimentary membership.");
  process.exit(1);
});
