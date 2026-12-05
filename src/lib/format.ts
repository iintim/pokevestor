/** Replace em/en dashes and similar with ASCII hyphen. */
export function shortDash(input: string): string {
  return input.replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g, "-");
}

export function formatPct(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "-";
  const pct = value * 100;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
}

export function formatScore(value: number): string {
  return value.toFixed(1);
}

export function cardImageUrl(imageId: string | null | undefined, size = 480): string | null {
  if (!imageId) return null;
  return `https://img.cardcorpus.com/s1/${size}/${imageId}.avif`;
}

export function languageBadge(language: string): string {
  const l = language.toLowerCase();
  if (l === "en" || l.startsWith("english")) return "EN";
  if (l === "ja" || l.startsWith("japanese")) return "JP";
  if (l === "zh-hans" || l === "zh-cn") return "CN";
  if (l === "zh-hant" || l === "zh-tw") return "TW";
  if (l.startsWith("zh")) return "CN";
  return language.toUpperCase().slice(0, 2);
}

export function encodeCardId(id: string): string {
  return encodeURIComponent(id);
}

export function decodeCardId(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function isVintage(releaseDate: string | null | undefined, modernStart: string): boolean {
  if (!releaseDate) return false;
  const d = releaseDate.slice(0, 10);
  return d < modernStart;
}
