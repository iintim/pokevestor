export const SESSION_COOKIE = "py_session";
export const SESSION_DAYS = 30;

export type AccountSetupGap = {
  name: string;
  why: string;
};

export function isHostedRuntime(): boolean {
  return Boolean(process.env.VERCEL);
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
      why: "Sessions are signed with this secret.",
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
