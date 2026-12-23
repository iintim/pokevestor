export const SESSION_COOKIE = "py_session";
export const PENDING_VERIFY_COOKIE = "py_pending_verify";
export const SESSION_DAYS = 30;
export const VERIFY_CODE_MINUTES = 15;
export const VERIFY_MAX_ATTEMPTS = 8;

export type AccountSetupGap = {
  name: string;
  why: string;
};

export function isHostedRuntime(): boolean {
  return Boolean(process.env.VERCEL);
}

export function mailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim());
}

export function hostedDatabaseConfigured(): boolean {
  return Boolean(process.env.TURSO_DATABASE_URL?.trim() && process.env.TURSO_AUTH_TOKEN?.trim());
}

export function authSecretConfigured(): boolean {
  return Boolean(process.env.AUTH_SECRET?.trim());
}

export function accountSetupGaps(): AccountSetupGap[] {
  const gaps: AccountSetupGap[] = [];
  if (isHostedRuntime() && !hostedDatabaseConfigured()) {
    gaps.push({
      name: "TURSO_DATABASE_URL and TURSO_AUTH_TOKEN",
      why: "Vercel cannot keep account data on disk, so accounts need a free Turso database.",
    });
  }
  if (isHostedRuntime() && !authSecretConfigured()) {
    gaps.push({
      name: "AUTH_SECRET",
      why: "Sessions and verification codes are signed with this secret.",
    });
  }
  if (!mailConfigured()) {
    gaps.push({
      name: "RESEND_API_KEY and EMAIL_FROM",
      why: "Signup emails a verification code. The account stays unused until that code is confirmed.",
    });
  }
  return gaps;
}

export function accountsReady(): boolean {
  if (isHostedRuntime() && (!hostedDatabaseConfigured() || !authSecretConfigured())) {
    return false;
  }
  return mailConfigured();
}
