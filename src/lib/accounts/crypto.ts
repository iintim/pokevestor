import { createHmac, randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import fs from "node:fs";
import path from "node:path";
import { isHostedRuntime } from "./config";

const scrypt = promisify(scryptCb);

export function getAuthSecret(): string {
  const fromEnv = process.env.AUTH_SECRET?.trim();
  if (fromEnv) return fromEnv;
  if (isHostedRuntime()) {
    throw new Error("AUTH_SECRET is not set.");
  }
  const file = path.join(process.cwd(), "data", ".auth-secret");
  if (fs.existsSync(file)) {
    return fs.readFileSync(file, "utf8").trim();
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const secret = randomBytes(32).toString("hex");
  fs.writeFileSync(file, secret, { mode: 0o600 });
  return secret;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  const expected = Buffer.from(hash, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export function hashSecretValue(value: string): string {
  return createHmac("sha256", getAuthSecret()).update(value).digest("hex");
}

export function signCookieValue(value: string): string {
  const sig = createHmac("sha256", getAuthSecret()).update(value).digest("hex");
  return `${value}.${sig}`;
}

export function readSignedCookieValue(raw: string | undefined): string | null {
  if (!raw) return null;
  const cut = raw.lastIndexOf(".");
  if (cut <= 0) return null;
  const value = raw.slice(0, cut);
  const sig = raw.slice(cut + 1);
  const expected = createHmac("sha256", getAuthSecret()).update(value).digest("hex");
  const a = Buffer.from(sig, "hex");
  const b = Buffer.from(expected, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return value;
}

export function newId(): string {
  return randomBytes(16).toString("hex");
}

export function newVerificationCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function safeEqualHex(a: string, b: string): boolean {
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
