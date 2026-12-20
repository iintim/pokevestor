import { NextResponse } from "next/server";
import { kickRefreshIfStale, getRefreshStatus } from "@/lib/data/refresh-scheduler";
import { readMeta, readRanks } from "@/lib/data/store";

export async function GET() {
  void kickRefreshIfStale();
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
