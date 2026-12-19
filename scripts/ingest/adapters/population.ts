import { fetchIfChanged, forget } from "../../lib/http";
import { decode, eurostatUrl, type JsonStat } from "../../lib/jsonstat";
import { writeSeries } from "../../lib/store";
import type { Series } from "../../../src/lib/series";

/**
 * Population of Bulgaria (NSI data via Eurostat): national totals, the
 * components of change, fertility, life expectancy, ageing, all 28 districts,
 * and Eurostat's official EUROPOP2023 projection.
 */
const SRC = (dataset: string, en = "Eurostat / NSI", bg = "Евростат / НСИ"): Series["source"] => ({
  name: { bg, en },
  url: `https://ec.europa.eu/eurostat/databrowser/view/${dataset}/default/table`,
  dataset,
});

export const DISTRICTS: Record<string, { bg: string; en: string }> = {
  BG311: { bg: "Видин", en: "Vidin" },
  BG312: { bg: "Монтана", en: "Montana" },
  BG313: { bg: "Враца", en: "Vratsa" },
  BG314: { bg: "Плевен", en: "Pleven" },
  BG315: { bg: "Ловеч", en: "Lovech" },
  BG321: { bg: "Велико Търново", en: "Veliko Tarnovo" },
  BG322: { bg: "Габрово", en: "Gabrovo" },
  BG323: { bg: "Русе", en: "Ruse" },
  BG324: { bg: "Разград", en: "Razgrad" },
  BG325: { bg: "Силистра", en: "Silistra" },
  BG331: { bg: "Варна", en: "Varna" },
  BG332: { bg: "Добрич", en: "Dobrich" },
  BG333: { bg: "Шумен", en: "Shumen" },
  BG334: { bg: "Търговище", en: "Targovishte" },
  BG341: { bg: "Бургас", en: "Burgas" },
  BG342: { bg: "Сливен", en: "Sliven" },
  BG343: { bg: "Ямбол", en: "Yambol" },
  BG344: { bg: "Стара Загора", en: "Stara Zagora" },
  BG411: { bg: "София (столица)", en: "Sofia (capital)" },
  BG412: { bg: "София (област)", en: "Sofia (province)" },
  BG413: { bg: "Благоевград", en: "Blagoevgrad" },
  BG414: { bg: "Перник", en: "Pernik" },
  BG415: { bg: "Кюстендил", en: "Kyustendil" },
  BG421: { bg: "Пловдив", en: "Plovdiv" },
  BG422: { bg: "Хасково", en: "Haskovo" },
  BG423: { bg: "Пазарджик", en: "Pazardzhik" },
  BG424: { bg: "Смолян", en: "Smolyan" },
  BG425: { bg: "Кърджали", en: "Kardzhali" },
};

type Job = {
  dataset: string;
  filters: Record<string, string | string[]>;
  /** turn each decoded part into a series (or null to skip) */
  map: (key: Record<string, string>) => Omit<Series, "observations" | "fetchedAt" | "source" | "freq"> | null;
};

const POP = { bg: "души", en: "people" };
const PERSONS = { bg: "души за година", en: "people a year" };

const JOBS: Job[] = [
  {
    dataset: "demo_pjan",
    filters: { geo: "BG", age: "TOTAL", sex: "T", unit: "NR" },
    map: () => ({ id: "pop-total", title: { bg: "Население към 1 януари", en: "Population on 1 January" }, unit: POP, decimals: 0, group: "population", forecastYears: 10 }),
  },
  {
    dataset: "demo_gind",
    filters: { geo: "BG", indic_de: ["LBIRTH", "DEATH", "NATGROW", "CNMIGRAT"] },
    map: (k) =>
      ({
        LBIRTH: { id: "pop-births", title: { bg: "Живородени", en: "Live births" }, unit: PERSONS, decimals: 0, group: "population" },
        DEATH: { id: "pop-deaths", title: { bg: "Починали", en: "Deaths" }, unit: PERSONS, decimals: 0, group: "population" },
        NATGROW: { id: "pop-natural", title: { bg: "Естествен прираст", en: "Natural change" }, unit: PERSONS, decimals: 0, group: "population", notes: { bg: "Родени минус починали.", en: "Births minus deaths." } },
        CNMIGRAT: { id: "pop-migration", title: { bg: "Нетна миграция", en: "Net migration" }, unit: PERSONS, decimals: 0, group: "population", notes: { bg: "Заселили се минус изселили се (с корекции от преброяването).", en: "People moving in minus moving out (including census adjustments)." } },
      })[k.indic_de as "LBIRTH"] ?? null,
  },
  {
    dataset: "demo_find",
    filters: { geo: "BG", indic_de: "TOTFERRT" },
    map: () => ({ id: "pop-fertility", title: { bg: "Деца на жена", en: "Children per woman" }, unit: { bg: "коефициент на плодовитост", en: "total fertility rate" }, decimals: 2, group: "population", notes: { bg: "Около 2,1 деца на жена са нужни, за да не намалява населението без миграция.", en: "About 2.1 children per woman keeps a population stable without migration." } }),
  },
  {
    dataset: "demo_mlexpec",
    filters: { geo: "BG", age: "Y_LT1", sex: "T", unit: "YR" },
    map: () => ({ id: "pop-life-expectancy", title: { bg: "Очаквана продължителност на живота", en: "Life expectancy at birth" }, unit: { bg: "години", en: "years" }, decimals: 1, group: "population" }),
  },
  {
    dataset: "demo_pjanind",
    filters: { geo: "BG", indic_de: ["MEDAGEPOP", "PC_Y65_MAX"] },
    map: (k) =>
      ({
        MEDAGEPOP: { id: "pop-median-age", title: { bg: "Медианна възраст", en: "Median age" }, unit: { bg: "години", en: "years" }, decimals: 1, group: "population", notes: { bg: "Половината население е по-младо, половината по-възрастно.", en: "Half the population is younger, half older." } },
        PC_Y65_MAX: { id: "pop-share-65", title: { bg: "Дял на хората над 65", en: "Share aged 65 and over" }, unit: { bg: "% от населението", en: "% of population" }, decimals: 1, group: "population", kind: "rate" as const },
      })[k.indic_de as "MEDAGEPOP"] ?? null,
  },
  {
    dataset: "demo_r_pjanaggr3",
    filters: { geo: Object.keys(DISTRICTS), age: "TOTAL", sex: "T", unit: "NR" },
    map: (k) => {
      const d = DISTRICTS[k.geo];
      return d ? { id: `pop-district-${k.geo.toLowerCase()}`, title: { bg: `Население: ${d.bg}`, en: `Population: ${d.en}` }, unit: POP, decimals: 0, group: "pop-district", dims: { nuts3: k.geo }, unlisted: true } : null;
    },
  },
  {
    dataset: "proj_23np",
    filters: { geo: "BG", age: "TOTAL", sex: "T", projection: "BSL", unit: "PER" },
    map: () => ({ id: "pop-projection", title: { bg: "Официална прогноза на Евростат (EUROPOP2023)", en: "Eurostat official projection (EUROPOP2023)" }, unit: POP, decimals: 0, group: "population", projection: true, unlisted: true }),
  },
];

export async function run(): Promise<string[]> {
  const changed: string[] = [];
  const errors: string[] = [];
  for (const j of JOBS) {
    const url = eurostatUrl(j.dataset, j.filters);
    try {
      const buf = await fetchIfChanged(url);
      if (!buf) continue;
      const js: JsonStat = JSON.parse(buf.toString("utf8"));
      const parts = decode(js);
      if (!parts.length) throw new Error("no data");
      for (const { key, obs } of parts) {
        const meta = j.map(key);
        if (!meta) continue;
        const ok = writeSeries({
          ...meta,
          freq: "A",
          source: j.dataset === "proj_23np" ? SRC(j.dataset, "Eurostat", "Евростат") : SRC(j.dataset),
          fetchedAt: new Date().toISOString(),
          sourceUpdated: js.updated,
          observations: obs,
        });
        if (ok) changed.push(meta.id);
      }
    } catch (e) {
      forget(url);
      errors.push(`${j.dataset}: ${(e as Error).message}`);
    }
  }
  if (errors.length) throw new Error(errors.join("; "));
  return changed;
}
