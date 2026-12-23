import { cookies } from "next/headers";
import { getAccountsDb } from "./db";
import { newId, readSignedCookieValue, signCookieValue } from "./crypto";
import { PENDING_VERIFY_COOKIE, SESSION_COOKIE, SESSION_DAYS } from "./config";
import { findUserById, type AccountUser } from "./users";
import { accountsStorageReady } from "./db";
import { authSecretConfigured, isHostedRuntime } from "./config";

function cookieBase() {
  return {
    path: "/",
    sameSite: "lax" as const,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  };
}

export async function createSession(userId: string): Promise<void> {
  const db = await getAccountsDb();
  const id = newId();
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.execute({
    sql: "INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)",
    args: [id, userId, expires.toISOString()],
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, signCookieValue(id), {
    ...cookieBase(),
    expires,
  });
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  const sessionId = readSignedCookieValue(jar.get(SESSION_COOKIE)?.value);
  if (sessionId && accountsStorageReady() && (!isHostedRuntime() || authSecretConfigured())) {
    try {
      const db = await getAccountsDb();
      await db.execute({ sql: "DELETE FROM sessions WHERE id = ?", args: [sessionId] });
    } catch {
      // Cookie still gets cleared if storage is unavailable.
    }
  }
  jar.delete(SESSION_COOKIE);
}

export async function setPendingVerify(username: string): Promise<void> {
  const jar = await cookies();
  jar.set(PENDING_VERIFY_COOKIE, signCookieValue(username), {
    ...cookieBase(),
    maxAge: 60 * 60,
  });
}

export async function clearPendingVerify(): Promise<void> {
  const jar = await cookies();
  jar.delete(PENDING_VERIFY_COOKIE);
}

export async function getPendingVerify(): Promise<string | null> {
  try {
    const jar = await cookies();
    return readSignedCookieValue(jar.get(PENDING_VERIFY_COOKIE)?.value);
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<AccountUser | null> {
  if (!accountsStorageReady()) return null;
  if (isHostedRuntime() && !authSecretConfigured()) return null;
  try {
    const jar = await cookies();
    const sessionId = readSignedCookieValue(jar.get(SESSION_COOKIE)?.value);
    if (!sessionId) return null;
    const db = await getAccountsDb();
    const result = await db.execute({
      sql: "SELECT user_id, expires_at FROM sessions WHERE id = ?",
      args: [sessionId],
    });
    const row = result.rows[0] as unknown as { user_id: string; expires_at: string } | undefined;
    if (!row) return null;
    if (new Date(row.expires_at).getTime() < Date.now()) {
      await db.execute({ sql: "DELETE FROM sessions WHERE id = ?", args: [sessionId] });
      return null;
    }
    const user = await findUserById(row.user_id);
    if (!user?.emailVerified) return null;
    return user;
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<AccountUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHENTICATED");
  }
  return user;
}
