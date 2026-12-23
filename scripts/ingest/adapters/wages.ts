import { fetchInfostat, infostatPeriod, type InfostatRecord } from "../../lib/infostat";
import { writeSeries, writeTable } from "../../lib/store";
import { DISTRICTS } from "./population";
import type { Series, Table } from "../../../src/lib/series";
import type { L10n } from "../../../src/lib/i18n";

/**
 * Wages and incomes (NSI Infostat). All amounts are in euro as published by NSI,
 * which converted the lev years at the fixed rate.
 */
const src = (...ids: number[]): Series["source"] => ({
  name: { bg: "НСИ, Инфостат", en: "NSI Infostat" },
  url: `https://www.nsi.bg/en/infostat/${ids[0]}`,
  dataset: `Infostat ${ids.join(", ")}`,
});
const now = () => new Date().toISOString();
const where = (rows: InfostatRecord[], dims: Record<string, string>) => rows.filter((r) => Object.entries(dims).every(([k, v]) => r.dims[k] === v));
const toObs = (rows: InfostatRecord[]) => rows.map((r) => ({ period: infostatPeriod(r.dims), value: r.value })).sort((a, b) => a.period.localeCompare(b.period));

/** Fails when a selection is empty or ambiguous (two values for one period). */
function series(meta: Omit<Series, "observations" | "fetchedAt">, rows: InfostatRecord[], min = 8): Series {
  const observations = toObs(rows);
  if (observations.length < min) throw new Error(`${meta.id}: only ${observations.length} values`);
  if (new Set(observations.map((o) => o.period)).size !== observations.length) throw new Error(`${meta.id}: several values for one period`);
  return { ...meta, fetchedAt: now(), observations };
}
const save = (list: Series[]) => list.filter((s) => writeSeries(s)).map((s) => s.id);

const SECTORS: [match: RegExp, code: string, name: L10n][] = [
  [/^Agriculture/, "A", { bg: "Селско и горско стопанство", en: "Farming and forestry" }],
  [/^Mining/, "B", { bg: "Добив на суровини", en: "Mining" }],
  [/^Manufacturing/, "C", { bg: "Преработваща промишленост", en: "Manufacturing" }],
  [/^Electricity/, "D", { bg: "Енергетика", en: "Energy" }],
  [/^Water supply/, "E", { bg: "Води и отпадъци", en: "Water and waste" }],
  [/^Construction/, "F", { bg: "Строителство", en: "Construction" }],
  [/^Wholesale/, "G", { bg: "Търговия и автосервизи", en: "Trade and car repair" }],
  [/^Transportation/, "H", { bg: "Транспорт и пощи", en: "Transport and post" }],
  [/^Accommodation/, "I", { bg: "Хотели и ресторанти", en: "Hotels and restaurants" }],
  [/^Information/, "J", { bg: "ИТ, медии и телекомуникации", en: "IT, media and telecoms" }],
  [/^Financial/, "K", { bg: "Финанси и застраховане", en: "Finance and insurance" }],
  [/^Real estate/, "L", { bg: "Недвижими имоти", en: "Real estate" }],
  [/^Professional/, "M", { bg: "Професионални и научни дейности", en: "Professional and scientific" }],
  [/^Administrative/, "N", { bg: "Административни услуги", en: "Office and support services" }],
  [/^Public administration/, "O", { bg: "Държавно управление", en: "Public administration" }],
  [/^Education/, "P", { bg: "Образование", en: "Education" }],
  [/^Human health/, "Q", { bg: "Здравеопазване и социална работа", en: "Health and social work" }],
  [/^Arts/, "R", { bg: "Култура, спорт и развлечения", en: "Culture, sport and leisure" }],
  [/^Other service/, "S", { bg: "Други услуги", en: "Other services" }],
];
const nutsOf = (label: string) =>
  label === "Sofia-grad" ? "BG411" : label === "Sofia" ? "BG412" : Object.entries(DISTRICTS).find(([, d]) => d.en === label)?.[0];

function table(t: Omit<Table, "fetchedAt" | "periods">): string[] {
  const periods = [...new Set(t.rows.flatMap((r) => Object.keys(r.values)))].sort();
  return writeTable({ ...t, fetchedAt: now(), periods }) ? [`table:${t.id}`] : [];
}
const EUR_MONTH = { bg: "€ на месец, бруто", en: "€ a month, gross" };

/** 2420, 2418, 2422: average gross monthly wage, by ownership, sector and district. */
async function monthly(): Promise<string[]> {
  const [own, sect, dist] = [await fetchInfostat(2420), await fetchInfostat(2418), await fetchInfostat(2422)];
  const base = { unit: EUR_MONTH, freq: "M" as const, decimals: 0, group: "wages", source: src(2420) };
  const total = series(
    {
      ...base,
      id: "wage-month",
      title: { bg: "Средна брутна месечна заплата", en: "Average gross monthly wage" },
      notes: { bg: "Заплати на хората на трудов договор и на държавна служба, преди данъци и осигуровки.", en: "Pay of people on an employment contract or in the civil service, before tax and contributions." },
    },
    where(own, { Ownership: "Total" }),
    240,
  );
  // three tables publish the same national average: they must agree
  const nat = new Map(total.observations.map((o) => [o.period, o.value]));
  for (const [name, rows] of [["sector", where(sect, { NACE2008A21: "Total" })], ["district", where(dist, { NUTS: "Total for the country" })]] as const)
    for (const o of toObs(rows)) if (Math.abs(o.value - (nat.get(o.period) ?? NaN)) > 1) throw new Error(`national wage ${o.period}: ${name} table says ${o.value}, main table ${nat.get(o.period)}`);

  const out = save([
    total,
    series({ ...base, id: "wage-public", title: { bg: "Заплати в обществения сектор", en: "Public sector wages" } }, where(own, { Ownership: "Public sector" }), 240),
    series({ ...base, id: "wage-private", title: { bg: "Заплати в частния сектор", en: "Private sector wages" } }, where(own, { Ownership: "Private sector" }), 240),
  ]);
  const values = (rows: InfostatRecord[]) => Object.fromEntries(toObs(rows).map((o) => [o.period, o.value]));
  const sectors = SECTORS.map(([m, code, name]) => ({ code, name, values: values(sect.filter((r) => m.test(r.dims.NACE2008A21))) }));
  const districts = [...new Set(dist.map((r) => r.dims.NUTS))].flatMap((l) => {
    const code = nutsOf(l);
    return code ? [{ code, name: DISTRICTS[code], values: values(where(dist, { NUTS: l })) }] : [];
  });
  if (sectors.some((s) => !Object.keys(s.values).length)) throw new Error("2418: a sector is missing");
  if (districts.length !== 28) throw new Error(`2422: ${districts.length} districts instead of 28`);
  out.push(...table({ id: "wage-sector", title: { bg: "Заплати по дейности", en: "Wages by sector" }, unit: EUR_MONTH, source: src(2418), rows: sectors }));
  out.push(...table({ id: "wage-district", title: { bg: "Заплати по области", en: "Wages by district" }, unit: EUR_MONTH, source: src(2422), rows: districts }));
  return out;
}

/**
 * 2584 + 2861: annual pay of men and women.
 * In 2584 the 2025 labels are swapped: "public sector" holds the men's figure and
 * "private sector" the women's. 2861 (2025 by sex) is right, so it wins for its year.
 */
async function bySex(): Promise<string[]> {
  const [long, recent] = [await fetchInfostat(2584), await fetchInfostat(2861)];
  const get = (g: string) => {
    const m = new Map(toObs(where(long, { Ownership: "Total", GenderID: g })).map((o) => [o.period, o.value]));
    for (const r of recent) if (r.dims.GenderID === g && r.dims.NACE2025_A22_TRU === "Total") m.set(r.dims.periods, r.value);
    return m;
  };
  const men = get("Male"), women = get("Female"), all = get("Total");
  const gap: { period: string; value: number }[] = [];
  for (const [y, m] of men) {
    const w = women.get(y)!, t = all.get(y)!;
    // the overall average must be a plausible mix of the two (each 40–60% of employees)
    const share = (t - w) / (m - w);
    if (!(share > 0.4 && share < 0.6)) {
      console.warn(`  pay by sex ${y}: inconsistent source figures (men ${m}, women ${w}, all ${t}), left out`);
      men.delete(y);
      women.delete(y);
      continue;
    }
    gap.push({ period: y, value: (1 - w / m) * 100 });
  }
  if (gap.length < 20) throw new Error("pay by sex: too few consistent years");
  const obs = (m: Map<string, number>) => [...m].map(([period, value]) => ({ period, value }));
  const base = { freq: "A" as const, source: src(2584, 2861), group: "wages", fetchedAt: now() };
  const out = save([
    { ...base, id: "wage-men", title: { bg: "Средна годишна заплата на мъжете", en: "Average annual pay, men" }, unit: { bg: "€ годишно, бруто", en: "€ a year, gross" }, decimals: 0, unlisted: true, noForecast: true, observations: obs(men) },
    { ...base, id: "wage-women", title: { bg: "Средна годишна заплата на жените", en: "Average annual pay, women" }, unit: { bg: "€ годишно, бруто", en: "€ a year, gross" }, decimals: 0, unlisted: true, noForecast: true, observations: obs(women) },
    {
      ...base,
      id: "wage-gap",
      title: { bg: "С колко жените получават по-малко", en: "How much less women are paid" },
      unit: { bg: "% под заплатата на мъжете", en: "% below men's pay" },
      kind: "rate",
      decimals: 1,
      notes: {
        bg: "Сравняваме средните заплати на всички мъже и всички жени. Не отчитаме, че професиите, стажът и работното им време може да са различни.",
        en: "We compare the average pay of all men and all women. Their occupations, experience and hours may differ, and this is not taken into account.",
      },
      observations: gap,
    },
  ]);
  // 2025 sectors use a newer classification, so this is a snapshot, not a history
  const year = recent[0].dims.periods;
  const rows = [...new Set(recent.map((r) => r.dims.NACE2025_A22_TRU))].flatMap((l) => {
    const m = where(recent, { NACE2025_A22_TRU: l, GenderID: "Male" })[0]?.value, w = where(recent, { NACE2025_A22_TRU: l, GenderID: "Female" })[0]?.value;
    const name = SECTORS_2025.find(([re]) => re.test(l))?.[1];
    return m && w && name ? [{ code: l.slice(0, 24), name, values: { [`${year}`]: (1 - w / m) * 100 } }] : [];
  });
  if (rows.length < 15) throw new Error(`2861: only ${rows.length} sectors recognised`);
  out.push(...table({ id: "wage-gap-sector", title: { bg: "Разлика в заплащането по дейности", en: "Pay gap by sector" }, unit: { bg: "%", en: "%" }, source: src(2861), rows }));
  return out;
}
const SECTORS_2025: [RegExp, L10n][] = [
  ...SECTORS.filter(([, c]) => c !== "J").map(([m, , n]): [RegExp, L10n] => [m, n]),
  [/^Publishing/, { bg: "Издателска дейност и медии", en: "Publishing and media" }],
  [/^Telecommunication/, { bg: "ИТ и телекомуникации", en: "IT and telecoms" }],
];

const FOODS: [string, L10n][] = [
  ["White bread - kg", { bg: "хляб, кг", en: "bread, kg" }],
  ["White cheese - kg", { bg: "сирене, кг", en: "white cheese, kg" }],
  ["Yellow cheese - kg", { bg: "кашкавал, кг", en: "yellow cheese, kg" }],
  ["Pork - kg", { bg: "свинско месо, кг", en: "pork, kg" }],
  ["Poultry meal - kg", { bg: "пилешко месо, кг", en: "chicken, kg" }],
  ["Milk - litres", { bg: "прясно мляко, л", en: "milk, litres" }],
  ["Yoghurt - kg", { bg: "кисело мляко, кг", en: "yoghurt, kg" }],
  ["Eggs - number", { bg: "яйца, броя", en: "eggs" }],
  ["Butter - kg", { bg: "масло, кг", en: "butter, kg" }],
  ["Tomatoes - kg", { bg: "домати, кг", en: "tomatoes, kg" }],
  ["Potatoes - kg", { bg: "картофи, кг", en: "potatoes, kg" }],
  ["Sugar - kg", { bg: "захар, кг", en: "sugar, kg" }],
];
const SOURCES: [string, L10n][] = [
  ["Wages and salaries", { bg: "Заплати", en: "Wages" }],
  ["Pensions", { bg: "Пенсии", en: "Pensions" }],
  ["Self-employment income", { bg: "Самостоятелна заетост", en: "Self-employment" }],
  ["Other earnings", { bg: "Други от труд", en: "Other earnings" }],
  ["Family allowances", { bg: "Семейни добавки", en: "Family allowances" }],
  ["Unemployment benefits", { bg: "Обезщетения за безработица", en: "Unemployment benefits" }],
  ["Other social benefits", { bg: "Други социални плащания", en: "Other social benefits" }],
  ["Property income", { bg: "От собственост", en: "Property income" }],
];

/** Household incomes: 2701 quarterly, 2676 deciles, 619 purchasing power, 2140 districts, 259/258 inequality. */
async function incomes(): Promise<string[]> {
  const [q, dec, buys, med, gini, ratio] = [await fetchInfostat(2701), await fetchInfostat(2676), await fetchInfostat(619), await fetchInfostat(2140), await fetchInfostat(259), await fetchInfostat(258)];
  const cap = "Average per capita - EURO";
  const out = save([
    series(
      {
        id: "income-quarter", title: { bg: "Доход на човек от домакинството", en: "Income per household member" }, unit: { bg: "€ за тримесечие", en: "€ a quarter" }, freq: "Q", decimals: 0, group: "income", source: src(2701),
        notes: { bg: "Всички доходи на домакинството (заплати, пенсии и др.), разделени на броя на членовете му.", en: "All household income (wages, pensions and so on) divided by its members." },
      },
      where(q, { HBS_Meassure_euro: cap, HBS_OD: "Total income" }),
      40,
    ),
    series(
      {
        id: "income-gini", title: { bg: "Неравенство (коефициент на Джини)", en: "Inequality (Gini coefficient)" }, unit: { bg: "0 = всички имат еднакъв доход, 100 = един има всичко", en: "0 = everyone has the same income, 100 = one person has it all" }, freq: "A", decimals: 1, kind: "rate", group: "income", source: src(259), noForecast: true,
        notes: { bg: "Доходите са от годината преди изследването.", en: "The year is that of the survey; incomes are from the year before." },
      },
      where(gini, { NUTS: "Total for the country" }),
    ),
    series({ id: "income-ratio", title: { bg: "Най-богатите 20% спрямо най-бедните 20%", en: "Richest 20% against poorest 20%" }, unit: { bg: "пъти", en: "times" }, freq: "A", decimals: 1, group: "income", source: src(258), noForecast: true, unlisted: true }, where(ratio, { NUTS: "Total for the country", SILC_Age: "Total" })),
  ]);
  const values = (rows: InfostatRecord[]) => Object.fromEntries(toObs(rows).map((o) => [o.period, o.value]));
  const deciles = Array.from({ length: 10 }, (_, i) => ({ code: String(i + 1).padStart(2, "0"), name: { bg: `${i + 1}`, en: `${i + 1}` }, values: values(where(dec, { Decile: `DECILE ${i + 1}`, HBS_Meassure_euro: cap, HBS_OD: "Total income" })) }));
  if (deciles.some((d) => Object.keys(d.values).length < 10)) throw new Error("2676: a decile is incomplete");
  out.push(...table({ id: "income-decile", title: { bg: "Доход на човек по десети от населението", en: "Income per person by tenth of the population" }, unit: { bg: "€ годишно", en: "€ a year" }, source: src(2676), rows: deciles }));
  out.push(...table({ id: "income-source", title: { bg: "Откъде идват доходите", en: "Where income comes from" }, unit: { bg: "% от общия доход", en: "% of total income" }, source: src(2676),
    rows: SOURCES.map(([k, name]) => ({ code: k, name, values: values(where(dec, { Decile: "Total", HBS_Meassure_euro: "Structure - %", HBS_OD: k })) })) }));
  out.push(...table({ id: "income-buys", title: { bg: "Какво може да купи средният доход", en: "What an average income can buy" }, unit: { bg: "количество годишно", en: "quantity a year" }, source: src(619),
    rows: FOODS.map(([k, name]) => ({ code: k, name, values: values(where(buys, { PS_OD: k })) })) }));
  out.push(...table({ id: "income-district", title: { bg: "Медианен доход по области", en: "Median income by district" }, unit: { bg: "€ годишно", en: "€ a year" }, source: src(2140),
    rows: [...new Set(med.map((r) => r.dims.NUTS))].flatMap((l) => {
      const code = nutsOf(l);
      return code ? [{ code, name: DISTRICTS[code], values: values(where(med, { NUTS: l, Units: "euro", GenderID: "Total", SILC_Age: "Total", SILC_Median: "Median income" })) }] : [];
    }) }));
  return out;
}

export async function run(): Promise<string[]> {
  const results = await Promise.allSettled([monthly(), bySex(), incomes()]);
  const errors = results.flatMap((r) => (r.status === "rejected" ? [(r.reason as Error).message] : []));
  const changed = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  if (errors.length) throw new Error(errors.join("; ") + (changed.length ? ` (updated: ${changed.join(", ")})` : ""));
  return changed;
}
