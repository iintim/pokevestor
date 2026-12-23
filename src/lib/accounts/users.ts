import { getAccountsDb } from "./db";
import {
  hashPassword,
  hashSecretValue,
  newId,
  newVerificationCode,
  safeEqualHex,
  verifyPassword,
} from "./crypto";
import { VERIFY_CODE_MINUTES, VERIFY_MAX_ATTEMPTS } from "./config";
import { sendVerificationEmail } from "./email";
import {
  normalizeEmail,
  normalizeUsername,
  validateEmail,
  validatePassword,
  validateUsername,
} from "./validate";

export type AccountUser = {
  id: string;
  username: string;
  email: string;
  emailVerified: boolean;
};

type UserRow = {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  email_verified: number;
};

function mapUser(row: UserRow): AccountUser {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    emailVerified: Boolean(row.email_verified),
  };
}

export async function findUserByUsername(username: string): Promise<(AccountUser & { passwordHash: string }) | null> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT id, username, email, password_hash, email_verified FROM users WHERE username = ? COLLATE NOCASE",
    args: [username],
  });
  const row = result.rows[0] as unknown as UserRow | undefined;
  if (!row) return null;
  return { ...mapUser(row), passwordHash: row.password_hash };
}

export async function findUserById(id: string): Promise<AccountUser | null> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT id, username, email, password_hash, email_verified FROM users WHERE id = ?",
    args: [id],
  });
  const row = result.rows[0] as unknown as UserRow | undefined;
  return row ? mapUser(row) : null;
}

export async function findUserByLogin(login: string): Promise<(AccountUser & { passwordHash: string }) | null> {
  const value = login.trim();
  if (!value) return null;
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT id, username, email, password_hash, email_verified FROM users WHERE username = ? COLLATE NOCASE OR email = ? COLLATE NOCASE",
    args: [value, value.toLowerCase()],
  });
  const row = result.rows[0] as unknown as UserRow | undefined;
  if (!row) return null;
  return { ...mapUser(row), passwordHash: row.password_hash };
}

async function issueAndSendCode(user: AccountUser): Promise<void> {
  const db = await getAccountsDb();
  const code = newVerificationCode();
  const expires = new Date(Date.now() + VERIFY_CODE_MINUTES * 60 * 1000).toISOString();
  const sentAt = new Date().toISOString();
  await db.execute({
    sql: `INSERT INTO email_codes (user_id, code_hash, expires_at, attempts, sent_at)
          VALUES (?, ?, ?, 0, ?)
          ON CONFLICT(user_id) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0, sent_at = excluded.sent_at`,
    args: [user.id, hashSecretValue(`${user.id}:${code}`), expires, sentAt],
  });
  await sendVerificationEmail({ to: user.email, username: user.username, code });
}

export async function createAccount(input: {
  username: string;
  email: string;
  password: string;
}): Promise<{ user: AccountUser } | { error: string }> {
  const username = normalizeUsername(input.username);
  const email = normalizeEmail(input.email);
  const usernameError = validateUsername(username);
  if (usernameError) return { error: usernameError };
  const emailError = validateEmail(email);
  if (emailError) return { error: emailError };
  const passwordError = validatePassword(input.password);
  if (passwordError) return { error: passwordError };

  const db = await getAccountsDb();
  const existing = await db.execute({
    sql: "SELECT username, email FROM users WHERE username = ? COLLATE NOCASE OR email = ? COLLATE NOCASE",
    args: [username, email],
  });
  if (existing.rows.length > 0) {
    const row = existing.rows[0] as unknown as { username: string; email: string };
    if (row.username.toLowerCase() === username.toLowerCase()) {
      return { error: "That username is already taken." };
    }
    return { error: "That email already has an account." };
  }

  const user: AccountUser = {
    id: newId(),
    username,
    email,
    emailVerified: false,
  };
  await db.execute({
    sql: "INSERT INTO users (id, username, email, password_hash, email_verified, created_at) VALUES (?, ?, ?, ?, 0, ?)",
    args: [user.id, username, email, await hashPassword(input.password), new Date().toISOString()],
  });

  try {
    await issueAndSendCode(user);
  } catch (error) {
    await db.execute({ sql: "DELETE FROM email_codes WHERE user_id = ?", args: [user.id] });
    await db.execute({ sql: "DELETE FROM users WHERE id = ?", args: [user.id] });
    return { error: error instanceof Error ? error.message : "Could not send the verification email." };
  }

  return { user };
}

export async function resendVerificationCode(login: string): Promise<{ ok: true } | { error: string }> {
  const user = await findUserByLogin(login);
  if (!user) return { error: "No account matched that username or email." };
  if (user.emailVerified) return { error: "That account is already verified. You can log in." };
  try {
    await issueAndSendCode(user);
    return { ok: true };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not send the verification email." };
  }
}

export async function verifyEmailCode(login: string, code: string): Promise<{ user: AccountUser } | { error: string }> {
  const user = await findUserByLogin(login);
  if (!user) return { error: "No account matched that username or email." };
  if (user.emailVerified) return { user };

  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT code_hash, expires_at, attempts FROM email_codes WHERE user_id = ?",
    args: [user.id],
  });
  const row = result.rows[0] as unknown as { code_hash: string; expires_at: string; attempts: number } | undefined;
  if (!row) return { error: "No verification code is waiting. Request a new one." };
  if (row.attempts >= VERIFY_MAX_ATTEMPTS) return { error: "Too many tries. Request a new code." };
  if (new Date(row.expires_at).getTime() < Date.now()) return { error: "That code has expired. Request a new one." };

  const matches = safeEqualHex(row.code_hash, hashSecretValue(`${user.id}:${code.trim()}`));
  if (!matches) {
    await db.execute({
      sql: "UPDATE email_codes SET attempts = attempts + 1 WHERE user_id = ?",
      args: [user.id],
    });
    return { error: "That code is not correct." };
  }

  await db.execute({ sql: "UPDATE users SET email_verified = 1 WHERE id = ?", args: [user.id] });
  await db.execute({ sql: "DELETE FROM email_codes WHERE user_id = ?", args: [user.id] });
  return { user: { ...user, emailVerified: true } };
}

export async function authenticate(login: string, password: string): Promise<
  | { user: AccountUser }
  | { error: string; needsVerification?: boolean; username?: string }
> {
  const user = await findUserByLogin(login);
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Username or password is not correct." };
  }
  if (!user.emailVerified) {
    return {
      error: "Confirm the verification code from your email before logging in.",
      needsVerification: true,
      username: user.username,
    };
  }
  return { user };
}
