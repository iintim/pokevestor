import { NextResponse } from "next/server";
import { checkAllPriceAlerts } from "@/lib/accounts/alerts";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authSecret = process.env.AUTH_SECRET?.trim();
  const header = request.headers.get("authorization") ?? "";
  if (cronSecret && header === `Bearer ${cronSecret}`) return true;
  if (!cronSecret && authSecret && header === `Bearer ${authSecret}`) return true;
  if (process.env.VERCEL && request.headers.get("x-vercel-cron") === "1") return true;
  return false;
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const result = await checkAllPriceAlerts();
  return NextResponse.json({ ok: result.failed === 0, ...result });
}
