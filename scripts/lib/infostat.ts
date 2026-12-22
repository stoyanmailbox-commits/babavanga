import { UA } from "./http";

/**
 * Reader for NSI's Infostat (https://www.nsi.bg/en/infostat), ~1,900 datasets.
 *
 * Each dataset page is a form of checkboxes, one group per dimension. Posting
 * every option back as JSON returns the whole dataset as one HTML pivot table,
 * whose header cells name their dimension in `data-field`.
 */
export type InfostatRecord = { dims: Record<string, string>; value: number };

const text = (h: string) =>
  h
    .replace(/<sup[\s\S]*?<\/sup>/g, "") // footnote numbers
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

const attr = (tag: string, name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1];

/** Which options to ask for, by label. Groups not named are requested whole. */
export type Keep = Record<string, RegExp>;

/** Every selectable option of every filter group: { HPI_Cities: ["124505", …], … }, narrowed by `keep`. */
export function parseFilters(page: string, keep: Keep = {}): Record<string, string[]> {
  const form = /<form id="formDetail"[\s\S]*?<\/form>/.exec(page)?.[0];
  if (!form) throw new Error("no Infostat form on the page (site down or layout changed?)");
  const out: Record<string, string[]> = {};
  for (const [, tag, label] of form.matchAll(/(<input[^>]*>)((?:(?!<input|<\/label>)[\s\S])*)/g)) {
    const field = /name="filters\[([^\]]+)\]\[\]"/.exec(tag)?.[1];
    if (!field || attr(tag, "type") !== "checkbox" || /\bdisabled\b/.test(tag)) continue;
    if (keep[field] && !keep[field].test(text(label))) continue;
    (out[field] ??= []).push(attr(tag, "value") ?? "");
  }
  if (!Object.keys(out).length) throw new Error("Infostat form has no filters");
  for (const field of Object.keys(keep)) if (!out[field]) throw new Error(`Infostat: nothing in "${field}" matches ${keep[field]}`);
  return out;
}

/** Flattens the pivot table, honouring row and column spans. Non-numeric cells ("..", "/", blank) are skipped. */
export function parsePivot(page: string): InfostatRecord[] {
  const table = /<table[^>]*class="pivot"[\s\S]*?<\/table>/.exec(page)?.[0];
  if (!table) throw new Error("no Infostat result table");
  const colDims: Record<string, string>[] = [];
  const spans: { field: string; label: string; left: number }[] = []; // row headers still in force
  const out: InfostatRecord[] = [];
  for (const [row] of table.matchAll(/<tr[\s\S]*?<\/tr>/g)) {
    const cells = [...row.matchAll(/<(t[hd])([^>]*)>([\s\S]*?)<\/t[hd]>/g)].map((m) => ({ attrs: m[2], label: text(m[3]) }));
    if (cells.some((c) => /pivot-col-header/.test(c.attrs))) {
      let at = 0;
      for (const c of cells) {
        if (!/pivot-col-header/.test(c.attrs)) continue; // corner
        const field = attr(c.attrs, "data-field")!;
        for (let k = Number(attr(c.attrs, "colspan") ?? 1); k > 0; k--) (colDims[at++] ??= {})[field] = c.label;
      }
      continue;
    }
    const rowDims: Record<string, string> = {};
    for (const s of spans) if (s.left > 0) { rowDims[s.field] = s.label; s.left--; }
    let col = 0;
    for (const c of cells) {
      const field = attr(c.attrs, "data-field");
      if (field) {
        rowDims[field] = c.label;
        const left = Number(attr(c.attrs, "rowspan") ?? 1) - 1;
        if (left > 0) spans.push({ field, label: c.label, left });
        continue;
      }
      const dims = colDims[col++];
      const v = c.label.replace(/\s/g, "");
      if (dims && /^-?\d+(\.\d+)?$/.test(v)) out.push({ dims: { ...dims, ...rowDims }, value: Number(v) });
    }
    if (col && col !== colDims.length) throw new Error(`Infostat row has ${col} values, expected ${colDims.length}`);
  }
  return out;
}

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const ORDINAL = ["first quarter", "second quarter", "third quarter", "fourth quarter"];

/**
 * Three ways of writing time: year + Roman quarter ("2026" / "II"), year + ordinal
 * ("2026" / "second quarter"), or months glued to the year ("2026IX").
 */
export function infostatPeriod(dims: Record<string, string>): string {
  if (dims.periods1) {
    const q = ROMAN.indexOf(dims.periods) + 1;
    if (q < 1 || q > 4) throw new Error(`unexpected Infostat quarter "${dims.periods}"`);
    return `${dims.periods1}-Q${q}`;
  }
  if (dims.periods_name) {
    const q = ORDINAL.indexOf(dims.periods_name) + 1;
    if (!q) throw new Error(`unexpected Infostat quarter "${dims.periods_name}"`);
    return `${dims.periods}-Q${q}`;
  }
  const m = /^(\d{4})([IVX]+)$/.exec(dims.periods);
  if (m) {
    const month = ROMAN.indexOf(m[2]) + 1;
    if (!month) throw new Error(`unexpected Infostat month "${dims.periods}"`);
    return `${m[1]}-${String(month).padStart(2, "0")}`;
  }
  return dims.periods;
}

async function request(url: string, init: RequestInit = {}): Promise<string> {
  let last = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { ...init, headers: { "user-agent": UA, ...(init.headers as Record<string, string>) }, signal: AbortSignal.timeout(60_000) });
      if (res.ok) return await res.text();
      last = `HTTP ${res.status}`;
      if (res.status < 500) break;
    } catch (e) {
      last = (e as Error).message;
    }
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
  throw new Error(`${last} for ${url}`);
}

/** Downloads a dataset (English labels): all of it, or only the options `keep` names. */
export async function fetchInfostat(id: number, keep?: Keep): Promise<InfostatRecord[]> {
  const url = `https://www.nsi.bg/en/infostat/${id}`;
  const filters = parseFilters(await request(url), keep);
  const body = new URLSearchParams({ filter: "1", "filters[__dataJSON]": JSON.stringify({ ...filters, filter: "filter", post: "1" }) });
  const rows = parsePivot(await request(url, { method: "POST", body }));
  if (!rows.length) throw new Error(`Infostat ${id}: no values`);
  return rows;
}
