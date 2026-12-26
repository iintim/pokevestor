import { getAccountsDb } from "./db";
import {
  hashPassword,
  hashSecretValue,
  newId,
  newVerificationCode,
  safeEqualHex,
  verifyPassword,
} from "./crypto";
import { VERIFY_CODE_MINUTES, VERIFY_MAX_ATTEMPTS, VERIFY_RESEND_SECONDS } from "./config";
import { sendPasswordChangeEmail, sendPasswordResetEmail, sendVerificationEmail } from "./email";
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
  email: string | null;
  emailVerified: boolean;
  verificationRequired: boolean;
};

type UserRow = {
  id: string;
  username: string;
  email: string | null;
  password_hash: string;
  email_verified: number | null;
  verification_required: number | null;
};

function mapUser(row: UserRow): AccountUser {
  const email = row.email?.trim() ? row.email.trim().toLowerCase() : null;
  return {
    id: row.id,
    username: row.username,
    email,
    emailVerified: Boolean(row.email_verified) && Boolean(email),
    verificationRequired: Boolean(row.verification_required),
  };
}

export function accountIsUsable(user: AccountUser): boolean {
  return !user.verificationRequired || user.emailVerified;
}

export function accountNeedsEmail(user: AccountUser): boolean {
  return !user.email || !user.emailVerified;
}

const USER_SELECT =
  "SELECT id, username, email, password_hash, email_verified, verification_required FROM users";

export async function findUserByUsername(
  username: string,
): Promise<(AccountUser & { passwordHash: string }) | null> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: `${USER_SELECT} WHERE username = ? COLLATE NOCASE`,
    args: [username],
  });
  const row = result.rows[0] as unknown as UserRow | undefined;
  if (!row) return null;
  return { ...mapUser(row), passwordHash: row.password_hash };
}

export async function findUserByLogin(
  login: string,
): Promise<(AccountUser & { passwordHash: string }) | null> {
  const value = login.trim();
  if (!value) return null;
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: `${USER_SELECT} WHERE username = ? COLLATE NOCASE OR email = ? COLLATE NOCASE`,
    args: [value, value.toLowerCase()],
  });
  const row = result.rows[0] as unknown as UserRow | undefined;
  if (!row) return null;
  return { ...mapUser(row), passwordHash: row.password_hash };
}

export async function lastVerificationMailSent(userId: string): Promise<boolean | null> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT mail_sent FROM email_codes WHERE user_id = ?",
    args: [userId],
  });
  const row = result.rows[0] as unknown as { mail_sent: number } | undefined;
  if (!row) return null;
  return Boolean(row.mail_sent);
}

export async function findUserById(id: string): Promise<AccountUser | null> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: `${USER_SELECT} WHERE id = ?`,
    args: [id],
  });
  const row = result.rows[0] as unknown as UserRow | undefined;
  return row ? mapUser(row) : null;
}

async function emailTaken(email: string, exceptUserId?: string): Promise<boolean> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT id FROM users WHERE email = ? COLLATE NOCASE",
    args: [email],
  });
  const row = result.rows[0] as unknown as { id: string } | undefined;
  if (!row) return false;
  return exceptUserId ? row.id !== exceptUserId : true;
}

export async function issueAndSendCode(user: AccountUser): Promise<{ sent: boolean; error?: string }> {
  if (!user.email) return { sent: false, error: "Add an email address first." };

  const db = await getAccountsDb();
  const existing = await db.execute({
    sql: "SELECT sent_at FROM email_codes WHERE user_id = ?",
    args: [user.id],
  });
  const sentAt = (existing.rows[0] as unknown as { sent_at: string } | undefined)?.sent_at;
  if (sentAt && Date.now() - new Date(sentAt).getTime() < VERIFY_RESEND_SECONDS * 1000) {
    return { sent: false, error: "Wait a minute before requesting another code." };
  }

  const code = newVerificationCode();
  const expires = new Date(Date.now() + VERIFY_CODE_MINUTES * 60 * 1000).toISOString();
  const now = new Date().toISOString();
  await db.execute({
    sql: `INSERT INTO email_codes (user_id, code_hash, expires_at, attempts, sent_at, mail_sent)
          VALUES (?, ?, ?, 0, ?, 0)
          ON CONFLICT(user_id) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0, sent_at = excluded.sent_at, mail_sent = 0`,
    args: [user.id, hashSecretValue(`${user.id}:${code}`), expires, now],
  });

  try {
    await sendVerificationEmail({ to: user.email, username: user.username, code });
    await db.execute({
      sql: "UPDATE email_codes SET mail_sent = 1 WHERE user_id = ?",
      args: [user.id],
    });
    return { sent: true };
  } catch (error) {
    await db.execute({
      sql: "UPDATE email_codes SET sent_at = ?, mail_sent = 0 WHERE user_id = ?",
      args: [new Date(0).toISOString(), user.id],
    });
    return {
      sent: false,
      error: error instanceof Error ? error.message : "Could not send the verification email.",
    };
  }
}

export async function createAccount(input: {
  username: string;
  email: string;
  password: string;
  marketingOptIn?: boolean;
}): Promise<{ user: AccountUser; mailSent: boolean; mailError?: string } | { error: string }> {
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
    const row = existing.rows[0] as unknown as { username: string; email: string | null };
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
    verificationRequired: true,
  };
  await db.execute({
    sql: `INSERT INTO users (id, username, email, password_hash, email_verified, verification_required, created_at, marketing_opt_in)
          VALUES (?, ?, ?, ?, 0, 1, ?, ?)`,
    args: [
      user.id,
      username,
      email,
      await hashPassword(input.password),
      new Date().toISOString(),
      input.marketingOptIn ? 1 : 0,
    ],
  });

  const mail = await issueAndSendCode(user);
  return { user, mailSent: mail.sent, mailError: mail.error };
}

export async function setAccountEmail(
  userId: string,
  rawEmail: string,
): Promise<{ user: AccountUser; mailSent: boolean; mailError?: string } | { error: string }> {
  const email = normalizeEmail(rawEmail);
  const emailError = validateEmail(email);
  if (emailError) return { error: emailError };

  const current = await findUserById(userId);
  if (!current) return { error: "Log in to add an email." };
  if (current.emailVerified && current.email === email) {
    return { error: "That email is already verified on this account." };
  }
  if (await emailTaken(email, userId)) {
    return { error: "That email already has an account." };
  }

  const db = await getAccountsDb();
  await db.execute({
    sql: "UPDATE users SET email = ?, email_verified = 0 WHERE id = ?",
    args: [email, userId],
  });
  await db.execute({ sql: "DELETE FROM email_codes WHERE user_id = ?", args: [userId] });

  const user: AccountUser = {
    ...current,
    email,
    emailVerified: false,
  };
  const mail = await issueAndSendCode(user);
  return { user, mailSent: mail.sent, mailError: mail.error };
}

export async function resendVerificationCode(
  userId: string,
): Promise<{ ok: true } | { error: string }> {
  const user = await findUserById(userId);
  if (!user) return { error: "Log in to request a new code." };
  if (user.emailVerified) return { error: "That email is already verified." };
  if (!user.email) return { error: "Add an email address first." };
  const mail = await issueAndSendCode(user);
  if (!mail.sent) return { error: mail.error ?? "Could not send the verification email." };
  return { ok: true };
}

export async function verifyEmailCode(
  userId: string,
  code: string,
): Promise<{ user: AccountUser } | { error: string }> {
  const user = await findUserById(userId);
  if (!user) return { error: "Log in to enter the verification code." };
  if (user.emailVerified) return { user };
  if (!user.email) return { error: "Add an email address first." };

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

  await db.execute({
    sql: "UPDATE users SET email_verified = 1, verification_required = 0 WHERE id = ?",
    args: [user.id],
  });
  await db.execute({ sql: "DELETE FROM email_codes WHERE user_id = ?", args: [user.id] });
  return { user: { ...user, emailVerified: true, verificationRequired: false } };
}

export async function authenticate(
  login: string,
  password: string,
): Promise<{ user: AccountUser } | { error: string }> {
  const user = await findUserByLogin(login);
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Username or password is not correct." };
  }
  return { user };
}

const RESET_GENERIC =
  "If that account has a verified email, we sent a reset code. Check your email, then set a new password.";

export async function requestPasswordReset(
  login: string,
): Promise<{ message: string; mailFailed?: boolean } | { error: string }> {
  const value = login.trim();
  if (!value) return { error: "Enter the username or email for the account." };

  const user = await findUserByLogin(value);
  if (!user) return { message: RESET_GENERIC };
  if (!user.email || !user.emailVerified) {
    return { error: "This account needs to add and verify an email before it can reset a password by email." };
  }

  const db = await getAccountsDb();
  const existing = await db.execute({
    sql: "SELECT sent_at FROM password_resets WHERE user_id = ?",
    args: [user.id],
  });
  const sentAt = (existing.rows[0] as unknown as { sent_at: string } | undefined)?.sent_at;
  if (sentAt && Date.now() - new Date(sentAt).getTime() < VERIFY_RESEND_SECONDS * 1000) {
    return { message: RESET_GENERIC };
  }

  const code = newVerificationCode();
  const expires = new Date(Date.now() + VERIFY_CODE_MINUTES * 60 * 1000).toISOString();
  const now = new Date().toISOString();
  await db.execute({
    sql: `INSERT INTO password_resets (user_id, code_hash, expires_at, attempts, sent_at, mail_sent)
          VALUES (?, ?, ?, 0, ?, 0)
          ON CONFLICT(user_id) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0, sent_at = excluded.sent_at, mail_sent = 0`,
    args: [user.id, hashSecretValue(`${user.id}:reset:${code}`), expires, now],
  });

  try {
    await sendPasswordResetEmail({ to: user.email, username: user.username, code });
    await db.execute({
      sql: "UPDATE password_resets SET mail_sent = 1 WHERE user_id = ?",
      args: [user.id],
    });
    return { message: RESET_GENERIC };
  } catch {
    await db.execute({
      sql: "UPDATE password_resets SET sent_at = ?, mail_sent = 0 WHERE user_id = ?",
      args: [new Date(0).toISOString(), user.id],
    });
    return {
      message: "The reset email could not be sent. Try again after mail sending is working.",
      mailFailed: true,
    };
  }
}

export async function resetPasswordWithCode(opts: {
  login: string;
  code: string;
  password: string;
}): Promise<{ ok: true } | { error: string }> {
  const user = await findUserByLogin(opts.login);
  if (!user || !user.emailVerified) {
    return { error: "That reset code is not valid." };
  }

  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT code_hash, expires_at, attempts FROM password_resets WHERE user_id = ?",
    args: [user.id],
  });
  const row = result.rows[0] as unknown as { code_hash: string; expires_at: string; attempts: number } | undefined;
  if (!row) return { error: "No reset code is waiting. Request a new one." };
  if (row.attempts >= VERIFY_MAX_ATTEMPTS) return { error: "Too many tries. Request a new code." };
  if (new Date(row.expires_at).getTime() < Date.now()) return { error: "That code has expired. Request a new one." };

  const matches = safeEqualHex(row.code_hash, hashSecretValue(`${user.id}:reset:${opts.code.trim()}`));
  if (!matches) {
    await db.execute({
      sql: "UPDATE password_resets SET attempts = attempts + 1 WHERE user_id = ?",
      args: [user.id],
    });
    return { error: "That code is not correct." };
  }

  const passwordError = validatePassword(opts.password);
  if (passwordError) return { error: passwordError };

  await db.execute({
    sql: "UPDATE users SET password_hash = ? WHERE id = ?",
    args: [await hashPassword(opts.password), user.id],
  });
  await db.execute({ sql: "DELETE FROM password_resets WHERE user_id = ?", args: [user.id] });
  await db.execute({ sql: "DELETE FROM sessions WHERE user_id = ?", args: [user.id] });
  return { ok: true };
}

export async function lastPasswordChangeMailSent(userId: string): Promise<boolean | null> {
  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT mail_sent FROM password_changes WHERE user_id = ?",
    args: [userId],
  });
  const row = result.rows[0] as unknown as { mail_sent: number } | undefined;
  if (!row) return null;
  return Boolean(row.mail_sent);
}

export async function requestPasswordChange(
  userId: string,
): Promise<{ sent: true } | { error: string; mailFailed?: boolean }> {
  const user = await findUserById(userId);
  if (!user) return { error: "Log in to change the password." };
  if (!user.email || !user.emailVerified) {
    return { error: "Add and verify an email on this account before changing the password." };
  }

  const db = await getAccountsDb();
  const existing = await db.execute({
    sql: "SELECT sent_at FROM password_changes WHERE user_id = ?",
    args: [user.id],
  });
  const sentAt = (existing.rows[0] as unknown as { sent_at: string } | undefined)?.sent_at;
  if (sentAt && Date.now() - new Date(sentAt).getTime() < VERIFY_RESEND_SECONDS * 1000) {
    return { error: "Wait a minute before requesting another code." };
  }

  const code = newVerificationCode();
  const expires = new Date(Date.now() + VERIFY_CODE_MINUTES * 60 * 1000).toISOString();
  const now = new Date().toISOString();
  await db.execute({
    sql: `INSERT INTO password_changes (user_id, code_hash, expires_at, attempts, sent_at, mail_sent)
          VALUES (?, ?, ?, 0, ?, 0)
          ON CONFLICT(user_id) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0, sent_at = excluded.sent_at, mail_sent = 0`,
    args: [user.id, hashSecretValue(`${user.id}:change:${code}`), expires, now],
  });

  try {
    await sendPasswordChangeEmail({ to: user.email, username: user.username, code });
    await db.execute({
      sql: "UPDATE password_changes SET mail_sent = 1 WHERE user_id = ?",
      args: [user.id],
    });
    return { sent: true };
  } catch {
    await db.execute({
      sql: "UPDATE password_changes SET sent_at = ?, mail_sent = 0 WHERE user_id = ?",
      args: [new Date(0).toISOString(), user.id],
    });
    return {
      error: "The password change email could not be sent. Try again after mail sending is working.",
      mailFailed: true,
    };
  }
}

export async function changePasswordWithCode(opts: {
  userId: string;
  code: string;
  password: string;
}): Promise<{ ok: true } | { error: string }> {
  const user = await findUserById(opts.userId);
  if (!user) return { error: "Log in to change the password." };
  if (!user.emailVerified) return { error: "Verify the email on this account before changing the password." };

  const db = await getAccountsDb();
  const result = await db.execute({
    sql: "SELECT code_hash, expires_at, attempts FROM password_changes WHERE user_id = ?",
    args: [user.id],
  });
  const row = result.rows[0] as unknown as { code_hash: string; expires_at: string; attempts: number } | undefined;
  if (!row) return { error: "No password change code is waiting. Request a new one." };
  if (row.attempts >= VERIFY_MAX_ATTEMPTS) return { error: "Too many tries. Request a new code." };
  if (new Date(row.expires_at).getTime() < Date.now()) return { error: "That code has expired. Request a new one." };

  const matches = safeEqualHex(row.code_hash, hashSecretValue(`${user.id}:change:${opts.code.trim()}`));
  if (!matches) {
    await db.execute({
      sql: "UPDATE password_changes SET attempts = attempts + 1 WHERE user_id = ?",
      args: [user.id],
    });
    return { error: "That code is not correct." };
  }

  const passwordError = validatePassword(opts.password);
  if (passwordError) return { error: passwordError };

  await db.execute({
    sql: "UPDATE users SET password_hash = ? WHERE id = ?",
    args: [await hashPassword(opts.password), user.id],
  });
  await db.execute({ sql: "DELETE FROM password_changes WHERE user_id = ?", args: [user.id] });
  return { ok: true };
}

export async function changeUsername(
  userId: string,
  rawUsername: string,
): Promise<{ user: AccountUser } | { error: string }> {
  const username = normalizeUsername(rawUsername);
  const usernameError = validateUsername(username);
  if (usernameError) return { error: usernameError };

  const current = await findUserById(userId);
  if (!current) return { error: "Log in to change the username." };

  const taken = await findUserByUsername(username);
  if (taken && taken.id !== current.id) {
    return { error: "That username is already taken." };
  }

  if (taken && taken.id === current.id && current.username === username) {
    return { user: current };
  }

  const db = await getAccountsDb();
  await db.execute({
    sql: "UPDATE users SET username = ? WHERE id = ?",
    args: [username, current.id],
  });
  return { user: { ...current, username } };
}
