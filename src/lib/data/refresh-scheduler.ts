import { readMeta } from "./store";
import { refreshLiveData } from "../ingest/refresh";

const DAY_MS = 20 * 60 * 60 * 1000;
const CHECK_MS = 60 * 60 * 1000;

type RefreshState = {
  running: Promise<void> | null;
  lastAttemptAt: number;
  lastError: string | null;
  timer: ReturnType<typeof setInterval> | null;
};

const globalState = globalThis as typeof globalThis & { __pokevestorRefresh?: RefreshState };

function state(): RefreshState {
  if (!globalState.__pokevestorRefresh) {
    globalState.__pokevestorRefresh = {
      running: null,
      lastAttemptAt: 0,
      lastError: null,
      timer: null,
    };
  }
  return globalState.__pokevestorRefresh;
}

/** Vercel isolates freeze after the response and cannot keep an in-memory snapshot. */
export function canRefreshInProcess(): boolean {
  return !process.env.VERCEL;
}

export function isDataStale(now = Date.now()): boolean {
  const generatedAt = readMeta().generatedAt;
  if (!generatedAt) return true;
  const ts = Date.parse(generatedAt);
  if (!Number.isFinite(ts)) return true;
  return now - ts >= DAY_MS;
}

export function getRefreshStatus() {
  const s = state();
  return {
    stale: isDataStale(),
    running: Boolean(s.running),
    lastError: s.lastError,
    generatedAt: readMeta().generatedAt,
  };
}

async function runRefresh() {
  const s = state();
  s.lastAttemptAt = Date.now();
  s.lastError = null;
  try {
    const meta = await refreshLiveData();
    console.log(
      `[pokeyield] refreshed catalog/prices as of ${meta.generatedAt} (${meta.totalCards} cards, ${meta.priced} priced)`,
    );
    try {
      const { checkAllPriceAlerts } = await import("../accounts/alerts");
      const alerts = await checkAllPriceAlerts();
      if (alerts.checked > 0) {
        console.log(`[pokeyield] checked ${alerts.checked} price alerts (${alerts.sent} emailed)`);
      }
    } catch (alertErr) {
      console.error("[pokeyield] price alert check failed", alertErr);
    }
  } catch (err) {
    s.lastError = err instanceof Error ? err.message : String(err);
    console.error("[pokeyield] refresh failed", err);
  } finally {
    s.running = null;
  }
}

export function kickRefreshIfStale() {
  if (process.env.NEXT_PHASE === "phase-production-build") return Promise.resolve();
  if (!canRefreshInProcess()) return Promise.resolve();
  const s = state();
  if (s.running) return s.running;
  if (!isDataStale()) return Promise.resolve();
  // Avoid hammering free APIs if a recent attempt failed.
  if (s.lastError && Date.now() - s.lastAttemptAt < 15 * 60 * 1000) {
    return Promise.resolve();
  }
  s.running = runRefresh();
  return s.running;
}

export function startDailyRefresh() {
  if (!canRefreshInProcess()) return;
  const s = state();
  void kickRefreshIfStale();
  if (s.timer) return;
  s.timer = setInterval(() => {
    void kickRefreshIfStale();
  }, CHECK_MS);
  if (typeof s.timer === "object" && "unref" in s.timer) {
    s.timer.unref();
  }
}
