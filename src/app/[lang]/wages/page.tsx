import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { alternates, isLocale, ui, type Locale } from "@/lib/i18n";
import { getSeries, getTable } from "@/lib/data";
import { fmt, fmtPct, formatPeriod } from "@/lib/format";
import { annualMean, yoy } from "@/lib/stats";
import type { Table } from "@/lib/series";
import { ForecastChart } from "@/components/charts/ForecastChart";
import { CompareChart } from "@/components/charts/CompareChart";
import { DistrictExplorer } from "@/components/DistrictExplorer";
import { SeriesPanel, SourceLine, chartLabels } from "@/components/SeriesPanel";
import { IndicatorNote } from "@/components/IndicatorNote";
import { PayCompare } from "@/components/PayCompare";
import { DecileBars } from "@/components/DecileBars";

export async function generateMetadata({ params }: PageProps<"/[lang]/wages">): Promise<Metadata> {
  const { lang } = await params;
  return { title: lang === "en" ? "Wages and income" : "Заплати и доходи", alternates: alternates("wages") };
}

const need = (id: string) => {
  const s = getSeries(id);
  if (!s) throw new Error(`missing series ${id}: run npm run ingest`);
  return s;
};
const needTable = (id: string) => {
  const t = getTable(id);
  if (!t) throw new Error(`missing table ${id}: run npm run ingest`);
  return t;
};

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
/** Mean over the `n` months ending with `month`; undefined if any is missing. */
function trailing(values: Record<string, number>, month: string, n: number): number | undefined {
  let [y, m] = month.split("-").map(Number);
  const xs: number[] = [];
  for (let i = 0; i < n; i++) {
    const v = values[`${y}-${String(m).padStart(2, "0")}`];
    if (v === undefined) return undefined;
    xs.push(v);
    if (--m === 0) { m = 12; y--; }
  }
  return mean(xs);
}
/** Yearly averages of monthly values, each year ending in the latest published month. */
function yearsTo(values: Record<string, number>, last: string): Record<string, number> {
  const end = last.slice(5), out: Record<string, number> = {};
  for (const y of new Set(Object.keys(values).map((p) => p.slice(0, 4)))) {
    const v = trailing(values, `${y}-${end}`, 12);
    if (v !== undefined) out[y] = v;
  }
  return out;
}

export default async function Wages({ params }: PageProps<"/[lang]/wages">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg";
  const L = chartLabels(lang);

  const wage = need("wage-month"), cpi = need("hicp-total");
  if (!wage.forecast || !cpi.forecast) throw new Error("wages page needs the wage and price forecasts");
  const last = wage.observations.at(-1)!, end = wage.forecast.points.at(-1)!;
  const growth = wage.forecast.medianChangePct, inflation = cpi.forecast.medianChangePct;
  const real = ((1 + growth / 100) / (1 + inflation / 100) - 1) * 100;

  const sectorT = needTable("wage-sector"), districtT = needTable("wage-district");
  const monthly = Object.fromEntries(wage.observations.map((o) => [o.period, o.value]));
  const quarterMonths = sectorT.periods.slice(-3);
  const threeMonths = `${formatPeriod(quarterMonths[0], lang)} – ${formatPeriod(quarterMonths[2], lang)}`;
  const options = (t: Table) =>
    t.rows
      .map((r) => ({ code: r.code, name: r.name[lang], value: trailing(r.values, t.periods.at(-1)!, 3) ?? NaN }))
      .filter((r) => Number.isFinite(r.value))
      .sort((a, b) => a.name.localeCompare(b.name, lang));

  const explorer = (t: Table) => {
    const month = t.periods.at(-1)!;
    const national = yearsTo(monthly, month);
    const rows = t.rows.map((r) => ({ code: r.code, name: r.name[lang], values: yearsTo(r.values, month) }));
    const years = [...new Set(rows.flatMap((r) => Object.keys(r.values)))].sort();
    const now = years.at(-1)!;
    return { rows, national, years, month, share: Object.fromEntries(rows.map((r) => [r.code, (r.values[now] / national[now]) * 100])) };
  };
  const sec = explorer(sectorT), dis = explorer(districtT);
  const toMonth = formatPeriod(sec.month, lang);

  const annual = (id: string, name: string) => {
    const s = need(id);
    return { id, name, obs: annualMean(s.observations, s.freq === "M" ? 12 : 4) };
  };
  const lines = [
    annual("wage-month", bg ? "Средна заплата" : "Average wage"),
    annual("hicp-total", bg ? "Цени като цяло" : "Prices overall"),
    annual("hicp-food", bg ? "Храни" : "Food"),
    annual("hpi-total", bg ? "Жилища" : "Homes"),
  ];
  const years = lines[0].obs.map((o) => o.period).filter((y) => lines.every((l) => l.obs.some((o) => o.period === y)));
  const at = (i: number, y: string) => lines[i].obs.find((o) => o.period === y)!.value;
  const y1 = years.at(-1)!;
  const realSince = ((at(0, y1) / at(0, "2015")) / (at(1, y1) / at(1, "2015")) - 1) * 100;

  const pub = need("wage-public"), priv = need("wage-private");
  const men = need("wage-men").observations.at(-1)!, women = need("wage-women").observations.at(-1)!;
  const gapT = needTable("wage-gap-sector"), gapYear = gapT.periods.at(-1)!;
  const gaps = gapT.rows.map((r) => ({ name: r.name[lang], v: r.values[gapYear] })).sort((a, b) => b.v - a.v);
  const gapMax = Math.max(...gaps.map((g) => Math.abs(g.v)));

  const dec = needTable("income-decile"), srcT = needTable("income-source"), buys = needTable("income-buys"), incD = needTable("income-district");
  const incYear = srcT.periods.at(-1)!;
  const sources = srcT.rows.map((r) => ({ name: r.name[lang], now: r.values[incYear], then: r.values["2015"] })).sort((a, b) => b.now - a.now);
  const buyYear = buys.periods.at(-1)!;
  const gini = need("income-gini"), ratio = need("income-ratio").observations.at(-1)!;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <section className="grid gap-8 pb-14 pt-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end lg:gap-12 lg:pt-12">
        <div className="space-y-6">
          <p className="text-sm font-semibold text-ink-muted">{bg ? "Заплати и доходи" : "Wages and income"}</p>
          <h1 className="t-display text-balance">{bg ? "Каква ще е средната заплата догодина?" : "What will the average wage be next year?"}</h1>
          <div className="space-y-2">
            <p className="flex items-center gap-3 text-coral-text">
              <span className="forecast-dots" aria-hidden><i /><i /><i /></span>
              <span className="text-sm font-semibold">{bg ? "прогноза за" : "forecast for"} {formatPeriod(end.period, lang)}</span>
            </p>
            <p className="t-display">€{fmt(end.p50, lang)}</p>
            <p className="measure text-lg">
              {bg
                ? `Бруто на месец, вероятно между €${fmt(end.p10, lang)} и €${fmt(end.p90, lang)}. През ${formatPeriod(last.period, lang)} беше €${fmt(last.value, lang)}, с ${fmtPct(yoy(wage)!, lang)} за година.`
                : `Gross a month, likely between €${fmt(end.p10, lang)} and €${fmt(end.p90, lang)}. In ${formatPeriod(last.period, lang)} it was €${fmt(last.value, lang)}, ${fmtPct(yoy(wage)!, lang)} over a year.`}
            </p>
            <p className="measure text-lg">
              {bg
                ? `Прогнозата е за ${fmtPct(growth, lang)}. При очаквана инфлация около ${fmt(inflation, lang, 1)}% това е реален ръст от ${fmtPct(real, lang)}.`
                : `That is ${fmtPct(growth, lang)}. With inflation expected at about ${fmt(inflation, lang, 1)}%, what pay can buy grows by ${fmtPct(real, lang)}.`}
            </p>
          </div>
          <IndicatorNote s={wage} lang={lang} />
          <p className="t-small measure text-ink-muted">{ui.disclaimerShort[lang]}</p>
        </div>
        <div className="min-w-0">
          <ForecastChart lang={lang} history={wage.observations} forecast={wage.forecast} unit={wage.unit[lang]} decimals={0} window={96} labels={L} />
          <p className="t-small mt-2 text-ink-muted">{wage.notes?.[lang]}</p>
          <SourceLine s={wage} lang={lang} />
        </div>
      </section>

      <Section id="compare" title={bg ? "Вашата заплата спрямо средната" : "Your pay against the average"}>
        <PayCompare lang={lang} country={trailing(monthly, sectorT.periods.at(-1)!, 3)!} sectors={options(sectorT)} districts={options(districtT)} period={threeMonths} />
        <Src t={sectorT} also={districtT} lang={lang} />
      </Section>

      <Section
        id="prices"
        title={bg ? "Заплатите и цените" : "Pay and prices"}
        lead={
          bg
            ? `От 2015 до ${y1} г. средната заплата е изпреварила цените: с нея може да се купи с ${fmt(realSince, lang)}% повече.`
            : `From 2015 to ${y1} the average wage outran prices: it buys ${fmt(realSince, lang)}% more.`
        }
      >
        <CompareChart lang={lang} lines={lines} years={years} defaultBase="2015" />
        <p className="t-small mt-3 text-ink-muted">
          {bg ? "Средногодишни стойности, базова година = 100. Източници: НСИ (заплати), Евростат / НСИ (цени)." : "Annual averages, base year = 100. Sources: NSI (wages), Eurostat / NSI (prices)."}
        </p>
      </Section>

      <Section id="sectors" title={bg ? "Къде се плаща най-добре" : "Which sectors pay best"} lead={bg ? `Средна месечна заплата за 12-те месеца до ${toMonth}, по дейност на работодателя.` : `Average monthly wage over the 12 months to ${toMonth}, by the employer's sector.`}>
        <DistrictExplorer
          lang={lang}
          districts={sec.rows}
          years={sec.years}
          defaultBase={String(Number(sec.years.at(-1)) - 5)}
          national={sec.national}
          defaultSort="size"
          valuePrefix="€"
          valueLabel={bg ? "на месец" : "a month"}
          share={{ label: bg ? "от средната" : "of average", values: sec.share }}
          summary={{
            bg: "От {base} до {latest} средната заплата в страната се е променила с {pct}. Намалява в {n} от {m} дейности.",
            en: "From {base} to {latest} the average wage changed by {pct}. It fell in {n} of {m} sectors.",
          }}
        />
        <Src t={sectorT} lang={lang} />
      </Section>

      <Section id="districts" title={bg ? "Заплатите по области" : "Wages by district"} lead={bg ? `Според мястото на работа, за 12-те месеца до ${toMonth}.` : `By place of work, over the 12 months to ${toMonth}.`}>
        <DistrictExplorer
          lang={lang}
          districts={dis.rows}
          years={dis.years}
          defaultBase={String(Number(dis.years.at(-1)) - 5)}
          national={dis.national}
          defaultSort="size"
          initialLimit={10}
          valuePrefix="€"
          valueLabel={bg ? "на месец" : "a month"}
          share={{ label: bg ? "от средната" : "of average", values: dis.share }}
          summary={{
            bg: "От {base} до {latest} средната заплата в страната се е променила с {pct}. Намалява в {n} от {m} области.",
            en: "From {base} to {latest} the average wage changed by {pct}. It fell in {n} of {m} districts.",
          }}
        />
        <Src t={districtT} lang={lang} />
      </Section>

      <section id="ownership" className="scroll-mt-6 pt-10">
        <h2 className="t-h1">{bg ? "Държавно или частно" : "Public or private"}</h2>
        <p className="measure mb-8 mt-3 text-lg text-ink-muted">
          {bg
            ? `През ${formatPeriod(pub.observations.at(-1)!.period, lang)} средната заплата в обществения сектор е €${fmt(pub.observations.at(-1)!.value, lang)}, а в частния €${fmt(priv.observations.at(-1)!.value, lang)}.`
            : `In ${formatPeriod(pub.observations.at(-1)!.period, lang)} the average wage was €${fmt(pub.observations.at(-1)!.value, lang)} in the public sector and €${fmt(priv.observations.at(-1)!.value, lang)} in the private one.`}
        </p>
        <SeriesPanel s={pub} lang={lang} window={96} />
        <SeriesPanel s={priv} lang={lang} window={96} />
      </section>

      <section id="gender" className="scroll-mt-6 pt-10">
        <h2 className="t-h1">{bg ? "Мъже и жени" : "Men and women"}</h2>
        <p className="measure mb-8 mt-3 text-lg text-ink-muted">
          {bg
            ? `През ${men.period} г. мъжете са получили средно €${fmt(men.value, lang)} за годината, жените €${fmt(women.value, lang)}.`
            : `In ${men.period} men were paid €${fmt(men.value, lang)} on average for the year, women €${fmt(women.value, lang)}.`}
        </p>
        <SeriesPanel
          s={need("wage-gap")}
          lang={lang}
          intro={
            bg
              ? "За 2025 г. ползваме таблицата на НСИ по пол и дейност (2861). В дългата таблица (2584) редовете за 2025 г. изглеждат разменени: за обществен и частен сектор стоят стойностите на мъжете и жените."
              : "For 2025 we use NSI's table by sex and sector (2861). In the long table (2584) the 2025 rows look swapped: the public and private sector lines hold the figures for men and women."
          }
        />
        <div className="border-t border-line py-10">
          <h3 className="t-h2">{bg ? `По дейности, ${gapYear} г.` : `By sector, ${gapYear}`}</h3>
          <p className="measure mt-2 text-ink-muted">
            {bg ? "С колко процента средната заплата на жените е под тази на мъжете. Минус значи, че жените получават повече." : "How far women's average pay is below men's. A minus means women are paid more."}
          </p>
          <ul className="mt-6 grid gap-x-12 gap-y-3 lg:grid-cols-2">
            {gaps.map((g) => (
              <li key={g.name} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3.5rem] items-center gap-3 text-sm">
                <span className="font-semibold">{g.name}</span>
                <span className="h-3 rounded-full bg-surface-2" aria-hidden>
                  <span className={`block h-full rounded-full ${g.v >= 0 ? "bg-ink" : "bg-ink-muted/50"}`} style={{ width: `${(Math.abs(g.v) / gapMax) * 100}%` }} />
                </span>
                <span className="text-right font-bold tabular-nums">{g.v < 0 ? "−" : ""}{fmt(Math.abs(g.v), lang)}%</span>
              </li>
            ))}
          </ul>
          <Src t={gapT} lang={lang} />
        </div>
      </section>

      <section id="income" className="scroll-mt-6 pt-10">
        <h2 className="t-h1">{bg ? "С колко живее човек" : "What people live on"}</h2>
        <p className="measure mb-8 mt-3 text-lg text-ink-muted">
          {bg
            ? "Заплатата е само част. Тук са всички доходи на домакинството, разделени на всеки негов член, с децата и пенсионерите."
            : "Wages are only part of it. This is all household income, shared among every member, children and pensioners included."}
        </p>
        <SeriesPanel s={need("income-quarter")} lang={lang} window={48} />

        <div className="grid gap-10 border-t border-line py-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <h3 className="t-h2">{bg ? "От бедните до богатите" : "From poorest to richest"}</h3>
            <p className="measure mb-5 mt-2 text-ink-muted">{bg ? "Населението, подредено по доход и разделено на десет равни части. Доход на човек за годината." : "The population lined up by income and cut into ten equal parts. Income per person for the year."}</p>
            <DecileBars lang={lang} years={dec.periods} rows={dec.rows.map((r) => ({ name: r.name[lang], values: r.values }))} />
            <Src t={dec} lang={lang} />
          </div>
          <div>
            <h3 className="t-h2">{bg ? "Откъде идват парите" : "Where the money comes from"}</h3>
            <p className="measure mb-5 mt-2 text-ink-muted">{bg ? `Дял от общия доход през ${incYear} г., в скоби за 2015 г.` : `Share of total income in ${incYear}, with 2015 in brackets.`}</p>
            <ul className="space-y-3">
              {sources.map((s) => (
                <li key={s.name}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="font-semibold">{s.name}</span>
                    <span className="tabular-nums"><b>{fmt(s.now, lang, 1)}%</b> <span className="text-ink-muted">({fmt(s.then, lang, 1)}%)</span></span>
                  </div>
                  <div className="mt-1 h-3 rounded-full bg-surface-2" aria-hidden><span className="block h-full rounded-full bg-ink" style={{ width: `${s.now}%` }} /></div>
                </li>
              ))}
            </ul>
            <Src t={srcT} lang={lang} />
          </div>
        </div>

        <div className="border-t border-line py-10">
          <h3 className="t-h2">{bg ? "Какво купува един среден доход" : "What an average income buys"}</h3>
          <p className="measure mt-2 text-ink-muted">
            {bg ? "Ако целият годишен доход на един човек отиде само за този продукт." : "If one person's whole yearly income went on this product alone."}
          </p>
          <table className="mt-5 w-full max-w-3xl text-left text-sm">
            <thead className="text-ink-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-3 font-semibold">{bg ? "Продукт" : "Product"}</th>
                <th className="py-2 pr-3 text-right font-semibold">2005</th>
                <th className="py-2 pr-3 text-right font-semibold">2015</th>
                <th className="py-2 pr-3 text-right font-semibold">{buyYear}</th>
                <th className="py-2 text-right font-semibold">{bg ? "от 2015" : "since 2015"}</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {buys.rows.map((r) => {
                const c = (r.values[buyYear] / r.values["2015"] - 1) * 100;
                return (
                  <tr key={r.code} className="border-b border-line">
                    <td className="py-2.5 pr-3 font-semibold">{r.name[lang]}</td>
                    <td className="py-2.5 pr-3 text-right text-ink-muted">{r.values["2005"] === undefined ? "–" : fmt(r.values["2005"], lang)}</td>
                    <td className="py-2.5 pr-3 text-right text-ink-muted">{fmt(r.values["2015"], lang)}</td>
                    <td className="py-2.5 pr-3 text-right font-bold">{fmt(r.values[buyYear], lang)}</td>
                    <td className={`py-2.5 text-right font-bold ${c > 0 ? "text-good" : "text-ink-muted"}`}>{fmtPct(c, lang, 0)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Src t={buys} lang={lang} />
        </div>

        <div className="border-t border-line py-10">
          <h3 className="t-h2">{bg ? "Доходите по области" : "Income by district"}</h3>
          <p className="measure mb-5 mt-2 text-ink-muted">
            {bg
              ? "Медианен доход: половината хора имат повече, половината по-малко. Преизчислен е според размера на домакинството, затова не се сравнява пряко с дохода на човек по-горе."
              : "Median income: half the people have more, half have less. It is adjusted for household size, so it does not compare directly with the income per person above."}
          </p>
          <DistrictExplorer
            lang={lang}
            districts={incD.rows.map((r) => ({ code: r.code, name: r.name[lang], values: r.values }))}
            years={incD.periods}
            defaultBase="2020"
            defaultSort="size"
            initialLimit={10}
            valuePrefix="€"
            valueLabel={bg ? "на година" : "a year"}
            summary={{ bg: "От {base} до {latest} медианният доход намалява в {n} от {m} области.", en: "From {base} to {latest} median income fell in {n} of {m} districts." }}
          />
          <Src t={incD} lang={lang} />
        </div>

        <SeriesPanel
          s={gini}
          lang={lang}
          intro={
            bg
              ? `Най-богатите 20% разполагат с ${fmt(ratio.value, lang, 1)} пъти повече от най-бедните 20% (изследване от ${ratio.period} г.).`
              : `The richest 20% have ${fmt(ratio.value, lang, 1)} times as much as the poorest 20% (${ratio.period} survey).`
          }
        />
      </section>
    </main>
  );
}

function Section({ id, title, lead, children }: { id: string; title: string; lead?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 pt-10">
      <h2 className="t-h1">{title}</h2>
      {lead && <p className="measure mt-3 text-lg text-ink-muted">{lead}</p>}
      <div className="mt-6 border-t border-line py-10">{children}</div>
    </section>
  );
}

function Src({ t, also, lang }: { t: Table; also?: Table; lang: Locale }) {
  return (
    <p className="t-small mt-4 text-ink-muted">
      {ui.source[lang]}:{" "}
      {[t, ...(also ? [also] : [])].map((x, i) => (
        <span key={x.id}>
          {i > 0 && ", "}
          <a href={x.source.url} className="underline decoration-line underline-offset-2 hover:text-ink" target="_blank" rel="noreferrer">
            {x.source.name[lang]}
          </a>{" "}
          ({x.source.dataset})
        </span>
      ))}
      . {lang === "bg" ? "Последен период" : "Latest period"}: {formatPeriod(t.periods.at(-1)!, lang)}.
    </p>
  );
}
