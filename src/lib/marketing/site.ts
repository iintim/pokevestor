export const PUBLIC_SITE_URL = "https://pokeyield.co.uk";

export const MARKETING_NFA =
  "Not financial advice. Prices change. Please do your own research.";

export const MARKETING_OPT_IN_LABEL =
  "Send me PokeYield emails about weekly price updates, news, cards to look out for, and occasional membership offers.";

export function unsubscribeUrl(token: string): string {
  return `${PUBLIC_SITE_URL}/unsubscribe?token=${encodeURIComponent(token)}`;
}

export function cardPageUrl(cardId: string): string {
  return `${PUBLIC_SITE_URL}/cards/${encodeURIComponent(cardId)}`;
}

export function isoWeekKey(date = new Date()): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function membershipEmailDue(lastSentAt: string | null | undefined, now = new Date()): boolean {
  if (!lastSentAt) return true;
  const sent = new Date(lastSentAt).getTime();
  if (!Number.isFinite(sent)) return true;
  return now.getTime() - sent >= 28 * 24 * 60 * 60 * 1000;
}
