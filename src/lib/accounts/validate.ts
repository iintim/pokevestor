const USERNAME_RE = /^[a-zA-Z0-9_]{3,32}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeUsername(value: string): string {
  return value.trim();
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validateUsername(value: string): string | null {
  if (!USERNAME_RE.test(value)) {
    return "Username must be 3 to 32 letters, numbers, or underscores.";
  }
  return null;
}

export function validateEmail(value: string): string | null {
  if (!EMAIL_RE.test(value) || value.length > 254) {
    return "Enter a valid email address.";
  }
  return null;
}

export function validatePassword(value: string): string | null {
  if (value.length < 8) return "Password must be at least 8 characters.";
  if (value.length > 200) return "Password is too long.";
  return null;
}

export function validatePasswordMatch(password: string, repeat: string): string | null {
  if (password !== repeat) return "The two passwords do not match.";
  return null;
}

export function validateCode(value: string): string | null {
  if (!/^\d{6}$/.test(value.trim())) return "Enter the 6-digit code from the email.";
  return null;
}
