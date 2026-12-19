import { notFound } from "next/navigation";
import { isLocale, ui, type Locale } from "@/lib/i18n";
import { getSeries, allSeries, lastUpdated } from "@/lib/data";
import { annualMean } from "@/lib/stats";
import { fmt, fmtPct, formatPeriod } from "@/lib/format";
import type { SeriesWithForecast } from "@/lib/series";
import { ForecastChart } from "@/components/charts/ForecastChart";
import { CompareChart } from "@/components/charts/CompareChart";
import { MortgageCalculator } from "@/components/MortgageCalculator";
import { SeriesPanel, SourceLine, chartLabels } from "@/components/SeriesPanel";
import { Disclaimer } from "@/components/Disclaimer";

const need = (id: string) => {
  const s = getSeries(id);
  if (!s) throw new Error(`missing series ${id}: run npm run ingest`);
  return s;
};

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg";

  const hpi = need("hpi-total");
  const hpiNew = need("hpi-new");
  const hpiOld = need("hpi-existing");
  const rate = need("mortgage-rate");
  const volume = need("mortgage-new-volume");
  const stock = need("mortgage-outstanding");
  const cost = need("construction-cost");
  const permits = need("building-permits-index");
  const rent = need("rent-index");
  const wage = need("wage-annual");

  const f = hpi.forecast!;
  const end = f.points.at(-1)!;
  const last = hpi.observations.at(-1)!;
  const pct = (v: number) => ((v - last.value) / last.value) * 100;

  // prices vs wages vs rents vs build costs, as calendar-year averages
  const lines = [
    { id: "hpi", name: bg ? "Цени на жилищата" : "House prices", obs: annualMean(hpi.observations, 4) },
    { id: "wage", name: bg ? "Заплати" : "Wages", obs: wage.observations },
    { id: "rent", name: bg ? "Наеми" : "Rents", obs: annualMean(rent.observations, 12) },
    { id: "cost", name: bg ? "Строителни разходи" : "Building costs", obs: annualMean(cost.observations, 4) },
  ];
  const common = lines.map((l) => new Set(l.obs.map((o) => o.period)));
  const years = [...common[0]].filter((y) => common.every((c) => c.has(y))).sort();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      {/* Hero: the question everyone asks, answered with the model's fan */}
      <section className="grid gap-8 pb-14 pt-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end lg:gap-12 lg:pt-12">
        <div className="space-y-6">
          <h1 className="t-display text-balance">{bg ? "Колко ще поскъпнат жилищата догодина?" : "How much will homes cost a year from now?"}</h1>
          <div className="space-y-2">
            <p className="flex items-center gap-3 text-coral-text">
              <span className="forecast-dots" aria-hidden><i /><i /><i /></span>
              <span className="text-sm font-semibold">
                {ui.forecast[lang]} {bg ? "до" : "to"} {formatPeriod(end.period, lang)}
              </span>
            </p>
            <p className="t-display text-coral-text">{fmtPct(pct(end.p50), lang, 0)}</p>
            <p className="measure text-lg">
              {bg
                ? `Ако досегашната тенденция продължи, цените ще са с около ${fmtPct(pct(end.p50), lang, 0)} по-високи, вероятно между ${fmtPct(pct(end.p10), lang, 0)} и ${fmtPct(pct(end.p90), lang, 0)}. Шанс да са по-високи от днес: ${fmt(f.probUp * 100, lang)}%.`
                : `If the trend so far continues, prices will be about ${fmtPct(pct(end.p50), lang, 0)} higher, likely between ${fmtPct(pct(end.p10), lang, 0)} and ${fmtPct(pct(end.p90), lang, 0)}. Chance they end higher than today: ${fmt(f.probUp * 100, lang)}%.`}
            </p>
          </div>
          <p className="t-small measure text-ink-muted">
            {bg
              ? `Индекс на цените на жилищата за цялата страна, последно измерен за ${formatPeriod(last.period, lang)}. ${ui.disclaimerShort.bg}`
              : `National house price index, last measured for ${formatPeriod(last.period, lang)}. ${ui.disclaimerShort.en}`}{" "}
            <a href="#disclaimer" className="underline underline-offset-2">
              {bg ? "Как е изчислено" : "How this is worked out"}
            </a>
          </p>
        </div>
        <div className="min-w-0">
          <ForecastChart lang={lang} history={hpi.observations} forecast={f} unit={hpi.unit[lang]} decimals={1} window={28} height={420} labels={chartLabels(lang)} />
          <SourceLine s={hpi} lang={lang} />
        </div>
      </section>

      <Section id="prices" title={bg ? "Цени" : "Prices"} lead={bg ? "Новото строителство и старите жилища поскъпват с различна скорост." : "New builds and existing homes are rising at different speeds."}>
        <SeriesPanel s={hpiOld} lang={lang} window={44} intro={<Rise s={hpiOld} lang={lang} />} />
        <SeriesPanel s={hpiNew} lang={lang} window={44} intro={<Rise s={hpiNew} lang={lang} />} />
      </Section>

      <Section
        id="affordability"
        title={bg ? "Цени, заплати и наеми" : "Prices, wages and rents"}
        lead={
          bg
            ? "Всички линии започват от 100 в избраната година. Ако цените изпреварват заплатите, жилищата стават по-трудно достъпни."
            : "Every line starts at 100 in the year you pick. When prices outrun wages, homes are getting harder to afford."
        }
      >
        <div className="border-t border-line py-10">
          <CompareChart lang={lang} lines={lines} years={years} defaultBase={years.includes("2015") ? "2015" : years[0]} />
          <p className="t-small mt-3 text-ink-muted">
            {bg ? "Средногодишни стойности. Източници: Евростат / НСИ (цени, наеми, разходи), Евростат (заплати)." : "Annual averages. Sources: Eurostat / NSI (prices, rents, costs), Eurostat (wages)."}
          </p>
        </div>
      </Section>

      <Section id="mortgages" title={bg ? "Ипотеки" : "Mortgages"} lead={bg ? "Колко се теглят, на каква лихва и какво значи това за месечната вноска." : "How much is being borrowed, at what rate, and what that means for a monthly payment."}>
        <div className="border-t border-line py-10">
          <MortgageCalculator lang={lang} rate={rate.observations.at(-1)!.value} ratePeriod={rate.observations.at(-1)!.period} end={rate.forecast?.points.at(-1)} />
        </div>
        <SeriesPanel s={rate} lang={lang} window={96} />
        <SeriesPanel s={volume} lang={lang} window={96} intro={bg ? "Обем на новоотпуснатите жилищни кредити за месеца." : "Value of new housing loans granted in the month."} />
        <SeriesPanel s={stock} lang={lang} window={96} intro={bg ? "Общият дълг на домакинствата по жилищни кредити." : "Total household debt on housing loans."} />
      </Section>

      <Section id="construction" title={bg ? "Строителство" : "Construction"} lead={bg ? "Какво ще се строи и колко струва то." : "What is about to be built, and what building costs."}>
        <SeriesPanel s={permits} lang={lang} window={60} intro={bg ? "Брой жилища в издадените разрешения за строеж, като индекс (2021 = 100). Изпреварва завършените жилища с 1–3 години." : "Dwellings in building permits issued, as an index (2021 = 100). Leads completed homes by 1–3 years."} />
        <SeriesPanel s={cost} lang={lang} window={60} intro={bg ? "Разходи за материали и труд при ново жилищно строителство." : "Material and labour costs for new residential construction."} />
        <SeriesPanel s={rent} lang={lang} window={120} intro={bg ? "Наемите като част от потребителските цени." : "Rents as part of consumer prices."} />
      </Section>

      <Section
        id="disclaimer"
        title={bg ? "Колко да вярвате на прогнозите" : "How far to trust the forecasts"}
        lead={
          bg
            ? "Проверяваме модела срещу собственото му минало: правим прогноза от стари данни и я сравняваме с това, което после се случи."
            : "We test the model against its own past: forecast from older data, then compare with what actually happened."
        }
      >
        <div className="border-t border-line py-10">
          <Accuracy lang={lang} series={allSeries()} />
        </div>
        <div className="pb-14">
          <Disclaimer lang={lang} />
        </div>
      </Section>

      <footer className="t-small flex flex-col gap-2 border-t border-line py-8 text-ink-muted sm:flex-row sm:justify-between">
        <p>
          {ui.updated[lang]}: {fmtDate(lastUpdated(), lang)}. {bg ? "Данните се проверяват автоматично всеки работен ден." : "Data are checked automatically every working day."}
        </p>
        <p>
          <a href="https://github.com/stoyanmailbox-commits/babavanga" className="underline underline-offset-2">
            {bg ? "Изходен код и данни" : "Source code and data"}
          </a>
        </p>
      </footer>
    </main>
  );
}

function fmtDate(iso: string | null, lang: Locale) {
  if (!iso) return "–";
  return new Date(iso).toLocaleDateString(lang === "bg" ? "bg-BG" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Sofia" });
}

function Section({ id, title, lead, children }: { id: string; title: string; lead: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 pt-10">
      <h2 className="t-h1">{title}</h2>
      <p className="measure mt-3 pb-4 text-lg text-ink-muted">{lead}</p>
      {children}
    </section>
  );
}

function Rise({ s, lang }: { s: SeriesWithForecast; lang: Locale }) {
  const o = s.observations;
  const base = o.find((x) => x.period === "2015-Q1") ?? o[0];
  const last = o.at(-1)!;
  const times = last.value / base.value;
  return (
    <>
      {lang === "bg"
        ? `От ${formatPeriod(base.period, lang)} до ${formatPeriod(last.period, lang)} цените са се умножили по ${fmt(times, lang, 1)}.`
        : `From ${formatPeriod(base.period, lang)} to ${formatPeriod(last.period, lang)} prices multiplied by ${fmt(times, lang, 1)}.`}
    </>
  );
}

function Accuracy({ lang, series }: { lang: Locale; series: SeriesWithForecast[] }) {
  const rows = series.filter((s) => s.forecast?.backtest).sort((a, b) => a.forecast!.backtest!.mape - b.forecast!.backtest!.mape);
  const bg = lang === "bg";
  const grade = (m: number) => (m < 6 ? (bg ? "добра" : "good") : m < 15 ? (bg ? "умерена" : "moderate") : bg ? "слаба" : "weak");
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <thead className="text-ink-muted">
          <tr className="border-b border-line">
            <th className="py-2 pr-4 font-semibold">{bg ? "Показател" : "Measure"}</th>
            <th className="py-2 pr-4 text-right font-semibold">{bg ? "Средна грешка след 1 г." : "Typical miss after 1 yr"}</th>
            <th className="py-2 pr-4 text-right font-semibold">{bg ? "Попадения в 80% лентата" : "Inside the 80% band"}</th>
            <th className="py-2 font-semibold">{bg ? "Надеждност" : "Reliability"}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => {
            const b = s.forecast!.backtest!;
            return (
              <tr key={s.id} className="border-b border-line">
                <td className="py-2.5 pr-4">{s.title[lang]}</td>
                <td className="py-2.5 pr-4 text-right font-bold">±{fmt(b.mape, lang, 1)}%</td>
                <td className="py-2.5 pr-4 text-right">{fmt(b.coverage80 * 100, lang)}%</td>
                <td className="py-2.5">{grade(b.mape)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="t-small mt-3 text-ink-muted">
        {bg
          ? "Средна абсолютна процентна грешка на прогнозата за една година напред, проверена в 12 момента от миналото."
          : "Mean absolute percentage error of the one-year-ahead forecast, checked at 12 points in the past."}
      </p>
    </div>
  );
}
