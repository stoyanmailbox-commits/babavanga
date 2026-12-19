/** Minimal JSON-stat 2.0 decoder (Eurostat dissemination API). */
export type JsonStat = {
  id: string[];
  size: number[];
  value: Record<string, number> | (number | null)[];
  updated?: string;
  dimension: Record<string, { category: { index: Record<string, number>; label?: Record<string, string> } }>;
};

/** Returns one array of {period,value} per combination of non-time dimensions. */
export function decode(js: JsonStat, timeDim = "time") {
  const dims = js.id;
  const idx = dims.map((d) => Object.entries(js.dimension[d].category.index).sort((a, b) => a[1] - b[1]).map(([k]) => k));
  const strides = dims.map((_, i) => js.size.slice(i + 1).reduce((a, b) => a * b, 1));
  const ti = dims.indexOf(timeDim);
  const out = new Map<string, { key: Record<string, string>; obs: { period: string; value: number }[] }>();
  const get = (flat: number) => (Array.isArray(js.value) ? js.value[flat] : js.value[String(flat)]);
  const total = js.size.reduce((a, b) => a * b, 1);
  for (let flat = 0; flat < total; flat++) {
    const v = get(flat);
    if (v === null || v === undefined) continue;
    const coord = dims.map((_, i) => Math.floor(flat / strides[i]) % js.size[i]);
    const key: Record<string, string> = {};
    dims.forEach((d, i) => { if (i !== ti) key[d] = idx[i][coord[i]]; });
    const k = JSON.stringify(key);
    if (!out.has(k)) out.set(k, { key, obs: [] });
    out.get(k)!.obs.push({ period: idx[ti][coord[ti]], value: v });
  }
  return [...out.values()];
}

export const eurostatUrl = (dataset: string, filters: Record<string, string | string[]>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) for (const x of [v].flat()) q.append(k, x);
  q.append("lang", "EN");
  return `https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/${dataset}?${q}`;
};
