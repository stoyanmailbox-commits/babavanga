import fs from "node:fs";
import path from "node:path";

/**
 * Polite, cache-aware fetch. Stores ETag / Last-Modified / content hash per URL in
 * data/meta/http.json (committed, so CI runs share it). Returns null when the
 * resource has not changed since last time (unless force).
 */
const META = path.join("data", "meta", "http.json");
type Entry = { etag?: string; lastModified?: string; hash?: string; checkedAt: string };
let meta: Record<string, Entry> | null = null;
const load = () => (meta ??= fs.existsSync(META) ? JSON.parse(fs.readFileSync(META, "utf8")) : {});
export function saveHttpMeta() {
  if (!meta) return;
  fs.mkdirSync(path.dirname(META), { recursive: true });
  const sorted = Object.fromEntries(Object.entries(meta).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(META, JSON.stringify(sorted, null, 2) + "\n");
}

/** Drop cached state for a URL, e.g. after its content failed to parse. */
export function forget(url: string) {
  delete load()[url];
}

export const FORCE = process.argv.includes("--force");
const UA = process.env.INGEST_USER_AGENT ?? "babavanga-ingest/0.1 (+https://github.com/stoyanmailbox-commits/babavanga)";

async function hash(buf: ArrayBuffer) {
  const d = await crypto.subtle.digest("SHA-256", buf);
  return Buffer.from(d).toString("hex").slice(0, 16);
}

export async function fetchIfChanged(url: string, init: RequestInit = {}, force = FORCE): Promise<Buffer | null> {
  const m = load();
  const prev = m[url];
  const headers: Record<string, string> = { "user-agent": UA, ...(init.headers as Record<string, string>) };
  if (!force && prev?.etag) headers["if-none-match"] = prev.etag;
  if (!force && prev?.lastModified) headers["if-modified-since"] = prev.lastModified;
  let res: Response | null = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      res = await fetch(url, { ...init, headers, signal: AbortSignal.timeout(60_000) });
      if (res.status < 500) break;
    } catch (e) {
      if (attempt === 3) throw e;
    }
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
  if (!res) throw new Error(`no response: ${url}`);
  const now = new Date().toISOString();
  if (res.status === 304) {
    m[url] = { ...prev!, checkedAt: now };
    return null;
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = await res.arrayBuffer();
  const h = await hash(buf);
  const unchanged = !force && prev?.hash === h;
  m[url] = {
    etag: res.headers.get("etag") ?? undefined,
    lastModified: res.headers.get("last-modified") ?? undefined,
    hash: h,
    checkedAt: now,
  };
  return unchanged ? null : Buffer.from(buf);
}
