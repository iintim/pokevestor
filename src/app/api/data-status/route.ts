import { NextResponse } from "next/server";
import { canRefreshInProcess, getRefreshStatus, kickRefreshIfStale } from "@/lib/data/refresh-scheduler";
import { readMeta, readRanks } from "@/lib/data/store";

export const dynamic = "force-dynamic";

export async function GET() {
  // Long-lived Node hosts can finish an in-memory refresh. Vercel cannot persist it.
  if (canRefreshInProcess()) {
    void kickRefreshIfStale();
  }
  const meta = readMeta();
  const ranks = readRanks();
  const status = getRefreshStatus();
  return NextResponse.json({
    generatedAt: meta.generatedAt,
    ranksGeneratedAt: ranks.generatedAt,
    totalCards: meta.totalCards,
    priced: meta.priced,
    stale: status.stale,
    refreshing: status.running,
    lastError: status.lastError,
  });
}
