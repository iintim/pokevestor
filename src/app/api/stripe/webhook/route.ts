import { NextResponse } from "next/server";
import { handleStripeEvent } from "@/lib/billing/events";
import { parseStripeWebhook } from "@/lib/billing/webhook";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const payload = await request.text();
  const signature = request.headers.get("stripe-signature");
  const parsed = parseStripeWebhook(payload, signature);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.status });
  }

  try {
    await handleStripeEvent(parsed.event);
  } catch {
    return NextResponse.json({ ok: false, error: "Could not apply the Stripe event." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
