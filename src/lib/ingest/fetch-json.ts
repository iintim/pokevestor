const HEADERS = {
  Accept: "application/json",
  "User-Agent": "PokeVestor/1.0",
};

export async function fetchJson<T>(url: string, attempts = 4): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const res = await fetch(url, { headers: HEADERS, cache: "no-store" });
      if (res.ok) return (await res.json()) as T;
      if (res.status >= 500 || res.status === 429) {
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
        continue;
      }
      throw new Error(`${url} -> ${res.status}`);
    } catch (err) {
      lastError = err;
      if (attempt === attempts - 1) break;
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`Failed ${url}`);
}
