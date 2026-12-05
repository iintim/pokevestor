import { NextResponse } from "next/server";
import { CURRENCIES, CURRENCY_COOKIE } from "@/lib/currency-shared";
import type { CurrencyCode } from "@/lib/types";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { currency?: string };
  const currency = (body.currency ?? "USD").toUpperCase() as CurrencyCode;
  if (!CURRENCIES.includes(currency)) {
    return NextResponse.json({ error: "Invalid currency" }, { status: 400 });
  }
  const res = NextResponse.json({ ok: true, currency });
  res.cookies.set(CURRENCY_COOKIE, currency, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  return res;
}
