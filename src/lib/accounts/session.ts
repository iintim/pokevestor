import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAccountsDb } from "./db";
import { newId, readSignedCookieValue, signCookieValue } from "./crypto";
import { SESSION_COOKIE, SESSION_DAYS } from "./config";
import { accountIsUsable, findUserById, type AccountUser } from "./users";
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
    return findUserById(row.user_id);
  } catch {
    return null;
  }
}

export async function requireUsableUser(nextPath: string): Promise<AccountUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${nextPath}`);
  if (!accountIsUsable(user)) redirect("/verify");
  return user;
}
