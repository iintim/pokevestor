import { NextResponse } from "next/server";
import { canRefreshInProcess, getRefreshStatus, kickRefreshIfStale } from "@/lib/data/refresh-scheduler";
import { readMeta } from "@/lib/data/store";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET() {
  if (!canRefreshInProcess()) {
    return NextResponse.json(
      {
        ok: false,
        reason:
          "Vercel cannot persist an in-memory catalog refresh. The live as-of date comes from the bundled snapshot, which the daily GitHub Action updates on main.",
        ...getRefreshStatus(),
        generatedAt: readMeta().generatedAt,
      },
      { status: 409 },
    );
  }

  await kickRefreshIfStale();
  const status = getRefreshStatus();
  return NextResponse.json({
    ok: !status.lastError,
    ...status,
    generatedAt: readMeta().generatedAt,
  });
}
