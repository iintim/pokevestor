const USERNAME_RE = /^[a-zA-Z0-9_]{3,32}$/;

export function normalizeUsername(value: string): string {
  return value.trim();
}

export function validateUsername(value: string): string | null {
  if (!USERNAME_RE.test(value)) {
    return "Username must be 3 to 32 letters, numbers, or underscores.";
  }
  return null;
}

export function validatePassword(value: string): string | null {
  if (value.length < 8) return "Password must be at least 8 characters.";
  if (value.length > 200) return "Password is too long.";
  return null;
}
