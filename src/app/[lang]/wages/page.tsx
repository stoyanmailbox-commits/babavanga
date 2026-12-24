import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Credit } from "@/components/Credit";
import { ForecastDrivers } from "@/components/ForecastDrivers";
import { ByYear } from "@/components/ByYear";
import { DistrictLinks } from "@/components/DistrictLinks";
import { TrailLd } from "@/components/JsonLd";
import { NextUp } from "@/components/NextUp";
import { PageMap } from "@/components/PageMap";
import { topicBySlug } from "@/lib/topics";
import { TopicHero } from "@/components/TopicHero";
import { isLocale, ui, type Locale } from "@/lib/i18n";
import { topicMeta } from "@/lib/seo";
import { getSeries, getTable } from "@/lib/data";
import { fmt, fmtPct, formatPeriod, periodWords } from "@/lib/format";
import { annualMean } from "@/lib/stats";
import type { Obs } from "@/lib/forecast";
import type { Table } from "@/lib/series";
import { ForecastChart } from "@/components/charts/ForecastChart";
import { CompareChart } from "@/components/charts/CompareChart";
import { DistrictExplorer } from "@/components/DistrictExplorer";
import { NextYear, SeriesPanel, SourceLine, chartLabels } from "@/components/SeriesPanel";
import { IndicatorNote } from "@/components/IndicatorNote";
import { PayTool } from "@/components/tools/PayTool";
import { payData } from "@/lib/tools";
import { DecileBars } from "@/components/DecileBars";
import { toneBar, toneText } from "@/components/tone";

export async function generateMetadata({ params }: PageProps<"/[lang]/wages">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? topicMeta("wages", lang) : {};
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
  // the same twelve months for both, so the comparison is fair
  const month = wage.observations.at(-1)!.period, yearAgo = `${Number(month.slice(0, 4)) - 1}${month.slice(4)}`;
  const over = (o: Obs[]) => o.find((x) => x.period === month)!.value / o.find((x) => x.period === yearAgo)!.value - 1;
  const priceYear = over(cpi.observations) * 100;
  const realYear = ((1 + over(wage.observations)) / (1 + priceYear / 100) - 1) * 100;

  const sectorT = needTable("wage-sector"), districtT = needTable("wage-district");
  const monthly = Object.fromEntries(wage.observations.map((o) => [o.period, o.value]));

  const explorer = (t: Table) => {
    const month = t.periods.at(-1)!;
    const national = yearsTo(monthly, month);
    const rows = t.rows.map((r) => ({ code: r.code, name: r.name[lang], values: yearsTo(r.values, month) }));
    const years = [...new Set(rows.flatMap((r) => Object.keys(r.values)))].sort();
    const now = years.at(-1)!;
    return { rows, national, years, month, share: Object.fromEntries(rows.map((r) => [r.code, (r.values[now] / national[now]) * 100])) };
  };
  const sec = explorer(sectorT), dis = explorer(districtT);
  const toMonth = periodWords(sec.month, lang);
  const moved = (v: number, up: string, down: string) => `${v < 0 ? down : up} ${bg ? "с" : "by"} ${fmt(Math.abs(v), lang, 1)}%`;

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
      <TrailLd lang={lang} steps={[{ name: topicBySlug("wages")!.title[lang], path: "wages" }]} />
      <section className="grid gap-8 pb-14 pt-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end lg:gap-12 lg:pt-12">
        <TopicHero t={topicBySlug("wages")!} lang={lang}>
          <p className="measure">
            {bg
              ? `За последната година цените ${moved(priceYear, "се вдигнаха", "паднаха")}. Затова със средната заплата днес се купува с ${fmt(Math.abs(realYear), lang, 1)}% ${realYear < 0 ? "по-малко" : "повече"}, отколкото преди година.`
              : `Over the past year prices ${moved(priceYear, "rose", "fell")}. So today the average wage buys ${fmt(Math.abs(realYear), lang, 1)}% ${realYear < 0 ? "less" : "more"} than a year ago.`}
          </p>
          <NextYear s={wage} lang={lang} prefix="€" />
          <IndicatorNote s={wage} lang={lang} />
        </TopicHero>
        <div className="min-w-0">
          <ForecastChart lang={lang} history={wage.observations} forecast={wage.forecast} unit={wage.unit[lang]} decimals={0} window={96} labels={L} />
          <p className="t-small mt-2 text-ink-muted">{wage.notes?.[lang]}</p>
          <SourceLine s={wage} lang={lang} />
        </div>
      </section>

      <Section id="compare" title={bg ? "Къде е вашата заплата" : "Where your pay sits"}>
        <PayTool lang={lang} data={payData(lang)} />
      </Section>

      <Section
        id="prices"
        title={bg ? "Заплатите и цените" : "Pay and prices"}
        lead={
          bg
            ? `От 2015 г. насам заплатите растат по-бързо от цените. През ${y1} г. със средната заплата се купува с ${fmt(realSince, lang)}% повече, отколкото през 2015 г.`
            : `Since 2015 wages have grown faster than prices. In ${y1} the average wage buys ${fmt(realSince, lang)}% more than in 2015.`
        }
      >
        <CompareChart lang={lang} lines={lines} years={years} defaultBase="2015" />
        <p className="t-small mt-3 text-ink-muted">
          {bg ? "Всичко започва от 100 в годината, която изберете. Ако една линия стигне 150, значи оттогава е нараснала с 50%. Източници: " : "Everything starts at 100 in the year you choose. If a line reaches 150, it has grown by 50% since then. Sources: "}
          <Credit of={lines.map((l) => l.id)} lang={lang} />.
        </p>
      </Section>

      <Section id="sectors" title={bg ? "Къде се плаща най-добре" : "Which sectors pay best"} lead={bg ? `Средна месечна заплата преди данъци според това с какво се занимава фирмата, за 12-те месеца до ${toMonth} Процентът до нея я сравнява със средната за страната: 100% е колкото нея, 200% е два пъти повече.` : `Average monthly wage before tax by what the employer does, over the 12 months to ${toMonth}. The percentage next to it compares it with the national average: 100% is the same, 200% is twice as much.`}>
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
            bg: "От {base} до {latest} г. средната заплата в страната {moved}. Намалява в {n} от {m} дейности.",
            en: "From {base} to {latest} the average wage in the country {moved}. It fell in {n} of {m} sectors.",
          }}
          summaryUp={{
            bg: "От {base} до {latest} г. средната заплата в страната {moved}. Расте във всичките {m} дейности.",
            en: "From {base} to {latest} the average wage in the country {moved}. It rose in all {m} sectors.",
          }}
        />
        <Src t={sectorT} lang={lang} />
      </Section>

      <Section id="districts" title={bg ? "Заплатите по области" : "Wages by district"} lead={bg ? `Средна месечна заплата преди данъци според това къде работят хората, а не къде живеят, за 12-те месеца до ${toMonth}` : `Average monthly wage before tax by where people work, not where they live, over the 12 months to ${toMonth}.`}>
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
            bg: "От {base} до {latest} г. средната заплата в страната {moved}. Намалява в {n} от {m} области.",
            en: "From {base} to {latest} the average wage in the country {moved}. It fell in {n} of {m} districts.",
          }}
          summaryUp={{
            bg: "От {base} до {latest} г. средната заплата в страната {moved}. Расте във всичките {m} области.",
            en: "From {base} to {latest} the average wage in the country {moved}. It rose in all {m} districts.",
          }}
        />
        <Src t={districtT} lang={lang} />
      </Section>

      <section id="ownership" className="scroll-mt-6 pt-10">
        <h2 className="t-h1">{bg ? "Държавно или частно" : "Public or private"}</h2>
        <p className="measure mb-8 mt-3 text-lg text-ink-muted">
          {bg
            ? `През ${periodWords(pub.observations.at(-1)!.period, lang)} средната заплата в обществения сектор е €${fmt(pub.observations.at(-1)!.value, lang)}, а в частния €${fmt(priv.observations.at(-1)!.value, lang)}.`
            : `In ${periodWords(pub.observations.at(-1)!.period, lang)} the average wage was €${fmt(pub.observations.at(-1)!.value, lang)} in the public sector and €${fmt(priv.observations.at(-1)!.value, lang)} in the private one.`}
        </p>
        <SeriesPanel s={pub} lang={lang} window={96} />
        <SeriesPanel s={priv} lang={lang} window={96} />
      </section>

      <section id="gender" className="scroll-mt-6 pt-10">
        <h2 className="t-h1">{bg ? "Мъже и жени" : "Men and women"}</h2>
        <p className="measure mb-8 mt-3 text-lg text-ink-muted">
          {bg
            ? `През ${men.period} г. мъжете са получили средно €${fmt(men.value, lang)} за цялата година, а жените €${fmt(women.value, lang)}. Това е с ${fmt((1 - women.value / men.value) * 100, lang)}% по-малко.`
            : `In ${men.period} men were paid €${fmt(men.value, lang)} on average for the whole year, women €${fmt(women.value, lang)}. That is ${fmt((1 - women.value / men.value) * 100, lang)}% less.`}
        </p>
        <SeriesPanel
          s={need("wage-gap")}
          lang={lang}
          intro={
            bg
              ? "Числото за 2025 г. е от друга таблица на НСИ (2861). В обичайната (2584) редовете за тази година изглеждат разменени по грешка."
              : "The 2025 figure comes from another NSI table (2861). In the usual one (2584) the rows for that year look swapped by mistake."
          }
        />
        <div className="border-t border-line py-10">
          <h3 className="t-h2">{bg ? `По дейности, ${gapYear} г.` : `By sector, ${gapYear}`}</h3>
          <p className="measure mt-2 text-ink-muted">
            {bg ? `С колко процента по-малко получават жените средно. Например ${fmt(gaps[0].v, lang)}% значи, че срещу всеки €100 за мъжете жените получават €${fmt(100 - gaps[0].v, lang)}. При минус жените получават повече.` : `How much less women are paid on average. For example, ${fmt(gaps[0].v, lang)}% means that for every €100 paid to men, women get €${fmt(100 - gaps[0].v, lang)}. With a minus, women are paid more.`}
          </p>
          <ul className="mt-6 grid gap-x-12 gap-y-3 lg:grid-cols-2">
            {gaps.map((g) => (
              <li key={g.name} className="grid grid-cols-[minmax(0,1fr)_3.5rem] items-center gap-x-3 gap-y-1.5 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3.5rem]">
                <span className="font-semibold">{g.name}</span>
                <span className="order-last col-span-2 h-2.5 rounded-full bg-surface-2 sm:order-none sm:col-span-1 sm:h-3" aria-hidden>
                  <span className={`block h-full rounded-full ${toneBar(g.v, -1)}`} style={{ width: `${(Math.abs(g.v) / gapMax) * 100}%` }} />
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
            ? "Хората живеят не само от заплати. Тук събираме всички пари, които влизат в един дом, и ги делим поравно на всички в него, включително децата и пенсионерите."
            : "People do not live on wages alone. Here we add up all the money coming into a home and divide it equally among everyone in it, children and pensioners included."}
        </p>
        <SeriesPanel s={need("income-quarter")} lang={lang} window={48} />

        <div className="grid gap-10 border-t border-line py-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <h3 className="t-h2">{bg ? "От бедните до богатите" : "From poorest to richest"}</h3>
            <p className="measure mb-5 mt-2 text-ink-muted">{bg ? "Всички хора, подредени по доход и разделени на десет равни групи. Сумата е доходът на един човек за цялата година." : "Everyone lined up by income and split into ten equal groups. The amount is one person's income for the whole year."}</p>
            <DecileBars lang={lang} years={dec.periods} rows={dec.rows.map((r) => ({ name: r.name[lang], values: r.values }))} />
            <Src t={dec} lang={lang} />
          </div>
          <div>
            <h3 className="t-h2">{bg ? "Откъде идват парите" : "Where the money comes from"}</h3>
            <p className="measure mb-5 mt-2 text-ink-muted">{bg ? `Каква част от всички доходи идва от заплати, пенсии и друго през ${incYear} г. В скоби е колко е било през 2015 г.` : `How much of all income came from wages, pensions and so on in ${incYear}. The 2015 figure is in brackets.`}</p>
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
            {bg ? "Колко би могъл да купи един човек, ако похарчи целия си доход за годината само за този продукт." : "How much one person could buy by spending a whole year's income on this product alone."}
          </p>
          <table className="mt-5 w-full max-w-3xl text-left text-sm">
            <thead className="text-ink-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-3 font-semibold">{bg ? "Продукт" : "Product"}</th>
                <th className="py-2 pr-3 text-right font-semibold">2005</th>
                <th className="py-2 pr-3 text-right font-semibold">2015</th>
                <th className="py-2 pr-3 text-right font-semibold">{buyYear}</th>
                <th className="py-2 text-right min-[360px]:whitespace-nowrap font-semibold">{bg ? "от 2015" : "since 2015"}</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {buys.rows.map((r) => {
                const c = (r.values[buyYear] / r.values["2015"] - 1) * 100;
                return (
                  <tr key={r.code} className="border-b border-line">
                    <td className="py-2.5 pr-3 font-semibold">
                      {/* "fresh milk, l": on phones the unit gets its own quiet line instead of wrapping at random */}
                      {r.name[lang].replace(/, [^,]+$/, "")}
                      <span className="block text-xs font-normal text-ink-muted sm:inline sm:text-sm sm:font-semibold sm:text-ink"><span className="hidden sm:inline">, </span>{r.name[lang].match(/, ([^,]+)$/)?.[1]}</span>
                    </td>
                    <td className="py-2.5 pr-3 text-right text-ink-muted">{r.values["2005"] === undefined ? "–" : fmt(r.values["2005"], lang)}</td>
                    <td className="py-2.5 pr-3 text-right text-ink-muted">{fmt(r.values["2015"], lang)}</td>
                    <td className="py-2.5 pr-3 text-right font-bold">{fmt(r.values[buyYear], lang)}</td>
                    <td className={`py-2.5 text-right font-bold ${toneText(c)}`}>{fmtPct(c, lang, 0)}</td>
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
              ? "Това е медианният доход: половината хора в областта имат повече, половината по-малко. Тук отчитаме и че хората в един дом си делят разходи като наем и ток. Затова тези суми не бива да се сравняват с дохода на човек по-горе."
              : "This is the median income: half the people in the district have more, half have less. Here we also take into account that people in one home share costs such as rent and power. So these amounts should not be compared with the income per person above."}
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
            summary={{ bg: "От {base} до {latest} г. медианният доход намалява в {n} от {m} области.", en: "From {base} to {latest} the median income fell in {n} of {m} districts." }}
            summaryUp={{ bg: "От {base} до {latest} г. медианният доход расте във всичките {m} области.", en: "From {base} to {latest} the median income rose in all {m} districts." }}
          />
          <Src t={incD} lang={lang} />
        </div>

        <SeriesPanel
          s={gini}
          lang={lang}
          intro={
            bg
              ? `Колкото по-голямо е числото, толкова по-неравно са разпределени парите. Най-богатите 20 от 100 души имат ${fmt(ratio.value, lang, 1)} пъти повече от най-бедните 20 (изследване от ${ratio.period} г.).`
              : `The higher the number, the more unevenly money is spread. The richest 20 of 100 people have ${fmt(ratio.value, lang, 1)} times as much as the poorest 20 (${ratio.period} survey).`
          }
        />
      </section>
      <ForecastDrivers lang={lang} slug="wages" ids={["wage-month", "wage-public", "wage-private", "wage-gap", "income-quarter"]} />
      <ByYear lang={lang} slug="wages" />
      <DistrictLinks lang={lang} />
      <NextUp lang={lang} slug="wages" />
      <PageMap lang={lang} />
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
