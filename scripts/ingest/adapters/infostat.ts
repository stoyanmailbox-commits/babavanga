import { fetchInfostat, infostatPeriod, type InfostatRecord } from "../../lib/infostat";
import { writeSeries } from "../../lib/store";
import { chainIndex } from "../../../src/lib/chain";
import type { Series } from "../../../src/lib/series";
import type { L10n } from "../../../src/lib/i18n";

/**
 * NSI Infostat: what neither Eurostat nor NSI's open data carries. House prices
 * and sales in the six largest cities, and national sales.
 */
const CITIES: Record<string, { id: string; name: L10n }> = {
  Sofia: { id: "sofia", name: { bg: "София", en: "Sofia" } },
  Plovdiv: { id: "plovdiv", name: { bg: "Пловдив", en: "Plovdiv" } },
  Varna: { id: "varna", name: { bg: "Варна", en: "Varna" } },
  Burgas: { id: "burgas", name: { bg: "Бургас", en: "Burgas" } },
  Ruse: { id: "ruse", name: { bg: "Русе", en: "Ruse" } },
  "Stara Zagora": { id: "stara-zagora", name: { bg: "Стара Загора", en: "Stara Zagora" } },
};
const TYPES: { key: string; match: RegExp; name: L10n }[] = [
  { key: "total", match: /^Total/, name: { bg: "всички жилища", en: "all dwellings" } },
  { key: "new", match: /^New/, name: { bg: "нови жилища", en: "new dwellings" } },
  { key: "existing", match: /^Existing/, name: { bg: "съществуващи жилища", en: "existing dwellings" } },
];

export const infostatSource = (id: number): Series["source"] => ({
  name: { bg: "НСИ, Инфостат", en: "NSI Infostat" },
  url: `https://www.nsi.bg/en/infostat/${id}`,
  dataset: `Infostat ${id}`,
});
const src = infostatSource;
const toObs = (rows: InfostatRecord[]) => rows.map((r) => ({ period: infostatPeriod(r.dims), value: r.value })).sort((a, b) => a.period.localeCompare(b.period));
const now = () => new Date().toISOString();

/** 1423: house price index, six cities × total/new/existing. */
async function cityPrices(): Promise<string[]> {
  const rows = await fetchInfostat(1423);
  const changed: string[] = [];
  for (const [label, city] of Object.entries(CITIES))
    for (const t of TYPES) {
      const mine = rows.filter((r) => r.dims.HPI_Cities === label && t.match.test(r.dims.DwlHPI) && /\d{4} = 100$/.test(r.dims.Indicators));
      const bases = new Set(mine.map((r) => /(\d{4}) = 100$/.exec(r.dims.Indicators)![1]));
      // mixing base years would fake a jump in prices
      if (bases.size > 1) throw new Error(`1423 ${label}: several base years (${[...bases].join(", ")})`);
      const observations = toObs(mine);
      // NSI withholds quarters with too few sales to be reliable (e.g. new homes in Ruse); totals are complete
      if (observations.length < (t.key === "total" ? 40 : 8)) throw new Error(`1423 ${label} ${t.key}: only ${observations.length} quarters`);
      const base = [...bases][0];
      const s: Series = {
        id: `hpi-city-${city.id}-${t.key}`,
        title: { bg: `Цени на жилищата, ${city.name.bg}: ${t.name.bg}`, en: `House prices, ${city.name.en}: ${t.name.en}` },
        unit: { bg: `индекс, ${base} = 100`, en: `index, ${base} = 100` },
        freq: "Q",
        decimals: 1,
        source: src(1423),
        fetchedAt: now(),
        group: "hpi-city",
        dims: { city: city.id, type: t.key },
        // the accuracy table lists the six city totals; new/existing are detail
        unlisted: t.key !== "total",
        observations,
      };
      if (writeSeries(s)) changed.push(s.id);
    }
  return changed;
}

const COUNTRY = { id: "country", name: { bg: "цялата страна", en: "whole country" } };

/** 1943 (six cities) and 1939 (country): number of home sales, % on the same quarter a year before. */
async function citySales(): Promise<string[]> {
  const cities = await fetchInfostat(1943);
  const country = await fetchInfostat(1939);
  const changed: string[] = [];
  for (const [label, city] of [...Object.entries(CITIES), ["", COUNTRY] as const])
    for (const t of TYPES) {
      const rows = city === COUNTRY ? country : cities.filter((r) => r.dims.HPI_Cities === label);
      const observations = toObs(rows.filter((r) => t.match.test(r.dims.DwlHSI) && /corresponding quarter/.test(r.dims.Indicators)));
      if (!observations.length) throw new Error(`sales ${city.id} ${t.key}: no values`);
      const s: Series = {
        id: `sales-city-${city.id}-${t.key}`,
        title: { bg: `Брой сделки с жилища, ${city.name.bg}: ${t.name.bg}`, en: `Home sales, ${city.name.en}: ${t.name.en}` },
        unit: { bg: "% спрямо същото тримесечие на предходната година", en: "% on the same quarter a year earlier" },
        freq: "Q",
        decimals: 1,
        kind: "rate",
        source: src(city === COUNTRY ? 1939 : 1943),
        fetchedAt: now(),
        group: "sales-city",
        dims: { city: city.id, type: t.key },
        unlisted: true,
        noForecast: true,
        observations,
      };
      if (writeSeries(s)) changed.push(s.id);
    }
  return changed;
}

/** 1939 / 1933: national number and value of sales. NSI publishes only % changes; we chain them into an index. */
async function nationalSales(): Promise<string[]> {
  const changed: string[] = [];
  const jobs = [
    { id: 1939, sid: "sales-count", title: { bg: "Брой сделки с жилища", en: "Number of home sales" } },
    { id: 1933, sid: "sales-value", title: { bg: "Стойност на сделките с жилища", en: "Value of home sales" } },
  ];
  for (const j of jobs) {
    const rows = (await fetchInfostat(j.id)).filter((r) => TYPES[0].match.test(r.dims.DwlHSI));
    const qoq = toObs(rows.filter((r) => /previous quarter/.test(r.dims.Indicators)));
    const yoy = toObs(rows.filter((r) => /corresponding quarter/.test(r.dims.Indicators)));
    const observations = chainIndex(qoq, "2025");
    if (observations.length < 20) throw new Error(`${j.id}: only ${observations.length} chained quarters`);
    // our index must reproduce the yearly changes NSI publishes
    const at = new Map(observations.map((o) => [o.period, o.value]));
    for (const y of yoy) {
      const a = at.get(y.period), b = at.get(`${Number(y.period.slice(0, 4)) - 1}${y.period.slice(4)}`);
      if (a === undefined || b === undefined) continue;
      const ours = (a / b - 1) * 100;
      if (Math.abs(ours - y.value) > 1) throw new Error(`${j.id} ${y.period}: chained index gives ${ours.toFixed(1)}% a year, NSI says ${y.value}%`);
    }
    const s: Series = {
      id: j.sid,
      title: j.title,
      unit: { bg: "индекс, 2025 = 100", en: "index, 2025 = 100" },
      freq: "Q",
      decimals: 0,
      source: src(j.id),
      fetchedAt: now(),
      notes: {
        bg: "НСИ публикува само процентни изменения. Индексът е изчислен от нас, като изменения по тримесечия са свързани в редица. Обхваща пазарни покупки от домакинства.",
        en: "NSI publishes only percentage changes. We calculated this index by chaining the quarterly changes. Covers market purchases by households.",
      },
      observations,
    };
    if (writeSeries(s)) changed.push(s.id);
  }
  return changed;
}

export async function run(): Promise<string[]> {
  const changed: string[] = [];
  const errors: string[] = [];
  for (const job of [cityPrices, citySales, nationalSales]) {
    try {
      changed.push(...(await job()));
    } catch (e) {
      errors.push((e as Error).message);
    }
  }
  if (errors.length) throw new Error(errors.join("; "));
  return changed;
}
