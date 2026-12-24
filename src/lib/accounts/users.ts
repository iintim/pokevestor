import { getAccountsDb } from "./db";
import { hashPassword, newId, verifyPassword } from "./crypto";
import { normalizeUsername, validatePassword, validateUsername } from "./validate";

export type AccountUser = {
  id: string;
  username: string;
};

type UserRow = {
  id: string;
  username: string;
  password_hash: string;
};

function mapUser(row: UserRow): AccountUser {
  return {
    id: row.id,
    username: row.username,
  };
}

export async function findUserByUsername(
  username: string,
): Promise<(AccountUser & { passwordHash: string }) | null> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT id, username, password_hash FROM users WHERE username = ? COLLATE NOCASE",
    args: [username],
  });
  const row = result.rows[0] as unknown as UserRow | undefined;
  if (!row) return null;
  return { ...mapUser(row), passwordHash: row.password_hash };
}

export async function findUserById(id: string): Promise<AccountUser | null> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT id, username, password_hash FROM users WHERE id = ?",
    args: [id],
  });
  const row = result.rows[0] as unknown as UserRow | undefined;
  return row ? mapUser(row) : null;
}

export async function createAccount(input: {
  username: string;
  password: string;
}): Promise<{ user: AccountUser } | { error: string }> {
  const username = normalizeUsername(input.username);
  const usernameError = validateUsername(username);
  if (usernameError) return { error: usernameError };
  const passwordError = validatePassword(input.password);
  if (passwordError) return { error: passwordError };

  const db = await getAccountsDb();
  const existing = await db.execute({
    sql: "SELECT username FROM users WHERE username = ? COLLATE NOCASE",
    args: [username],
  });
  if (existing.rows.length > 0) {
    return { error: "That username is already taken." };
  }

  const user: AccountUser = {
    id: newId(),
    username,
  };
  await db.execute({
    sql: "INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)",
    args: [user.id, username, await hashPassword(input.password), new Date().toISOString()],
  });

  return { user };
}

export async function authenticate(
  username: string,
  password: string,
): Promise<{ user: AccountUser } | { error: string }> {
  const user = await findUserByUsername(normalizeUsername(username));
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Username or password is not correct." };
  }
  return { user };
}
