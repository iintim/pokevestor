export const SESSION_COOKIE = "py_session";
export const SESSION_DAYS = 30;
export const VERIFY_CODE_MINUTES = 15;
export const VERIFY_MAX_ATTEMPTS = 8;
export const VERIFY_RESEND_SECONDS = 60;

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
  if (isHostedRuntime() && !mailConfigured()) {
    gaps.push({
      name: "RESEND_API_KEY and EMAIL_FROM",
      why: "Signup emails a verification code, and price alerts email a verified address.",
    });
  }
  return gaps;
}

export function accountsReady(): boolean {
  if (isHostedRuntime() && (!hostedDatabaseConfigured() || !authSecretConfigured())) {
    return false;
  }
  return true;
}

/** Hosted signup stays closed until mail can actually send. Local signup can still reach the code screen. */
export function signupReady(): boolean {
  if (!accountsReady()) return false;
  if (isHostedRuntime() && !mailConfigured()) return false;
  return true;
}
