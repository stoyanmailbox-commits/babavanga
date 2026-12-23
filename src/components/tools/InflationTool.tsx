"use client";
import { useMemo, useState } from "react";
import { costIn, inflation, type Group } from "@/lib/basket";
import { fmt, fmtPct, formatPeriod, periodWords } from "@/lib/format";
import { ui, type Locale } from "@/lib/i18n";
import { inflationCard } from "@/lib/share";
import { ForecastChart } from "../charts/ForecastChart";
import { toneText } from "../tone";
import type { PricesAbroad } from "@/lib/abroad";
import { EU_AVERAGE, inPlace } from "@/lib/europe";
import { EuropeCards, EuropePicker, EuropeRanking, type Picked } from "./Europe";
import { Share } from "./Share";
import { Slider } from "./Slider";

const YEARS = [1, 3, 5];
/** € a month in the opening basket: what a household spent on consumption in 2025 (€833, NSI household budgets), at 2026 prices */
const START = 900;
/** Slider end for a group: room for several times the average, so the handle is not stuck at the left. Few pay rent, and those who do pay far more than the average. */
const reach = (g: Group, typical: number) => (g.id === "rent" ? 1000 : Math.max(200, Math.ceil((typical * 4) / 100) * 100));

/** Your own spending, priced as it was some years ago, against the average basket. */
export function InflationTool({ lang, months, groups, europe }: { lang: Locale; europe: PricesAbroad; months: string[]; groups: Group[] }) {
  const bg = lang === "bg";
  const typical = useMemo(() => groups.map((g) => Math.round((g.weight * START) / 5) * 5), [groups]);
  const [amounts, setAmounts] = useState(typical);
  const [years, setYears] = useState(1);
  const from = months.length - 1 - years * 12;
  const weights = useMemo(() => groups.map((g) => g.weight), [groups]);
  const untouched = amounts.every((a, i) => a === typical[i]);
  const average = inflation(groups, weights, from)!;
  // the opening basket is the average one, rounded to 5 €: show it as exactly that
  const mine = untouched ? average : inflation(groups, amounts, from);
  const total = amounts.reduce((a, b) => a + b, 0);
  const extra = mine === null ? 0 : total - total / (1 + mine / 100);
  const diff = mine === null ? 0 : mine - average;
  const change = (g: Group) => (1 / g.prices[from] - 1) * 100;
  // which part of the basket added most
  const top = groups.map((g, i) => ({ g, eur: amounts[i] * (1 - g.prices[from]) })).sort((a, b) => b.eur - a.eur)[0];

  const chart = useMemo(() => {
    const path = (w: number[]) => {
      const base = costIn(groups, w, from);
      return months.slice(from).map((period, i) => ({ period, value: (costIn(groups, w, from + i) / base - 1) * 100 }));
    };
    return total > 0 ? { mine: path(untouched ? weights : amounts), average: path(weights) } : null;
  }, [groups, months, amounts, weights, from, total, untouched]);
  const labels = useMemo(() => ({ measured: bg ? "вашата кошница" : "your basket", forecast: ui.forecast[lang], range80: "", range50: "" }), [bg, lang]);
  const reference = useMemo(() => (chart ? { name: bg ? "средната кошница" : "average basket", obs: chart.average } : undefined), [chart, bg]);

  return (
    <div className="space-y-14">
    <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
      <div className="space-y-6 lg:order-2">
        <div className="space-y-6 lg:sticky lg:top-24">
          <div className="flex w-fit gap-1 rounded-xl bg-surface-2 p-1" role="group" aria-label={bg ? "Период" : "Period"}>
            {YEARS.map((y) => (
              <button key={y} type="button" aria-pressed={years === y} onClick={() => setYears(y)} className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${years === y ? "bg-ink text-bg" : "text-ink-muted hover:text-ink"}`}>
                {bg ? `${y} ${y === 1 ? "година" : "години"}` : `${y} ${y === 1 ? "year" : "years"}`}
              </button>
            ))}
          </div>
          <div aria-live="polite" className="space-y-3">
            {mine === null ? (
              <p className="t-h1">{bg ? "Посочете за какво харчите." : "Set what you spend on."}</p>
            ) : (
              <>
                <p className="t-h2 text-balance">{bg ? `Вашата инфлация от ${formatPeriod(months[from], lang)} до ${formatPeriod(months.at(-1)!, lang)}` : `Your inflation from ${formatPeriod(months[from], lang)} to ${formatPeriod(months.at(-1)!, lang)}`}</p>
                <p className={`t-display ${toneText(Math.abs(mine) < 0.05 ? 0 : -mine)}`}>{fmtPct(mine, lang)}</p>
                <p className="measure text-lg">
                  {untouched
                    ? bg ? "Това е кошницата на средното домакинство. Преместете плъзгачите или напишете вашите суми." : "This is the average household's basket. Move the sliders or type your own amounts."
                    : Math.abs(diff) < 0.1
                      ? bg ? `Колкото при средната кошница (${fmtPct(average, lang)}).` : `The same as the average basket (${fmtPct(average, lang)}).`
                      : bg
                        ? `${diff > 0 ? "Повече" : "По-малко"} от средната кошница (${fmtPct(average, lang)}).`
                        : `${diff > 0 ? "More" : "Less"} than the average basket (${fmtPct(average, lang)}).`}
                </p>
                <p className="measure text-ink-muted">
                  {extra >= 0
                    ? bg ? `Същите покупки сега ви струват с €${fmt(extra, lang)} на месец повече.` : `The same shopping now costs you €${fmt(extra, lang)} a month more.`
                    : bg ? `Същите покупки сега ви струват с €${fmt(-extra, lang)} на месец по-малко.` : `The same shopping now costs you €${fmt(-extra, lang)} a month less.`}
                  {top.eur >= 1 && (bg ? ` Най-много тежи „${top.g.name.bg}“: €${fmt(top.eur, lang)}.` : ` The biggest part is “${top.g.name.en}”: €${fmt(top.eur, lang)}.`)}
                </p>
              </>
            )}
          </div>
          {mine !== null && <Share lang={lang} card={inflationCard(lang, { mine, average, years, own: !untouched })} />}
          {chart && (
            <div>
              <p className="t-small mb-2 flex flex-wrap gap-x-5 gap-y-1 text-ink-muted">
                <span className="flex items-center gap-2"><i className="block h-[3px] w-5 rounded bg-ink" /> {labels.measured}</span>
                <span className="flex items-center gap-2"><i className="block w-5 border-t-2 border-dashed border-series-2" /> {reference!.name}</span>
              </p>
              <ForecastChart lang={lang} history={chart.mine} unit="%" decimals={1} height={240} labels={labels} reference={reference} />
            </div>
          )}
        </div>
      </div>

      <div className="space-y-5 lg:order-1">
        {/* on a phone the result is above the sliders: keep it in view while they move */}
        <div className="sticky top-0 z-10 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 bg-bg py-3 lg:static lg:py-0">
          <h2 className="t-h2">{bg ? "Харчите за месец" : "You spend a month"}</h2>
          <b className="text-xl tabular-nums">{bg ? "общо" : "total"} €{fmt(total, lang)}{mine !== null && <span className={`ml-3 lg:hidden ${toneText(Math.abs(mine) < 0.05 ? 0 : -mine)}`} aria-hidden>{fmtPct(mine, lang)}</span>}</b>
        </div>
        <div className="space-y-3">
          {groups.map((g, i) => (
            <Slider
              key={g.id}
              lang={lang}
              label={g.name[lang]}
              note={fmtPct(change(g), lang, 0)}
              value={amounts[i]}
              max={reach(g, typical[i])}
              limit={20000}
              step={5}
              onChange={(v) => setAmounts(amounts.map((a, k) => (k === i ? v : a)))}
              prefix="€"
            />
          ))}
        </div>
        <p className="t-small text-ink-muted">
          {bg ? "До всяко име е промяната в цените за избрания период. " : "Beside each name is the change in its prices over the chosen period. "}
          {!untouched && (
            <button type="button" onClick={() => setAmounts(typical)} className="font-semibold text-ink underline underline-offset-2">
              {bg ? "Върнете средната кошница" : "Back to the average basket"}
            </button>
          )}
        </p>
      </div>
    </div>
    {mine !== null && <InflationEurope lang={lang} europe={europe} years={years} groups={groups} from={from} last={months.at(-1)!} amounts={untouched ? weights.map((w) => w * total) : amounts} mine={mine} average={average} />}
    </div>
  );
}

/** The same shopping, had prices here moved like elsewhere. */
function InflationEurope({ lang, europe, years, groups, from, last, amounts, mine, average }: { lang: Locale; europe: PricesAbroad; years: number; groups: Group[]; from: number; last: string; amounts: number[]; mine: number; average: number }) {
  const bg = lang === "bg";
  const [picked, setPicked] = useState<Picked>(EU_AVERAGE);
  const total = amounts.reduce((a, b) => a + b, 0);
  const pct = (v: number) => fmtPct(v, lang);
  const basket = (then: number[]) => (total / amounts.reduce((a, v, i) => a + v * then[i], 0) - 1) * 100;
  const more = (p: number) => total - total / (1 + p / 100);
  const extra = (p: number) => (more(p) < 0 ? (bg ? `€${fmt(-more(p), lang)} по-малко` : `€${fmt(-more(p), lang)} less`) : bg ? `€${fmt(more(p), lang)} повече` : `€${fmt(more(p), lang)} more`);
  const span = bg ? (years === 1 ? "за една година" : `за ${years} години`) : years === 1 ? "in one year" : `in ${years} years`;
  const c = europe.countries.find((x) => x.code === picked);
  const place = c && inPlace(c.code, lang);
  const there = c && basket(c.then[years]);
  const rise = (then: number) => (1 / then - 1) * 100;
  // the group in the reader's own spending where the two countries differ most, in euros
  const gap = c && groups.map((g, i) => ({ g, here: g.prices[from], there: c.then[years][i], eur: Math.abs(amounts[i] * (g.prices[from] - c.then[years][i])) })).sort((a, b) => b.eur - a.eur)[0];
  const rows = europe.countries.map((x) => ({ code: x.code, v: basket(x.then[years]) }));
  const lower = rows.filter((r) => r.code !== EU_AVERAGE && r.v < mine).length, others = rows.length - 1;
  return (
    <section className="space-y-8 border-t border-line pt-10">
      <EuropePicker
        lang={lang}
        codes={europe.countries.map((x) => x.code)}
        picked={picked}
        onPick={setPicked}
        title={bg ? "Същите покупки в Европа" : "The same shopping in Europe"}
        hint={(bg ? "Взимаме вашите разходи и смятаме с колко биха поскъпнали, ако цените се бяха променили като в другата държава." : "We take your spending and work out how much dearer it would be had prices moved as in the other country.") + (europe.to === last ? "" : bg ? ` Данните за другите държави стигат до ${periodWords(europe.to, lang)}` : ` Figures for the other countries go up to ${periodWords(europe.to, lang)}.`)}
      />
      {picked === "ALL" && (
        <EuropeRanking
          lang={lang}
          title={bg ? `В ${lower} от другите ${others} държави вашите покупки са поскъпнали по-малко` : `In ${lower} of the ${others} other countries your shopping rose less`}
          text={bg ? `С толкова са поскъпнали покупки като вашите ${span}.` : `This is how much shopping like yours rose ${span}.`}
          rows={rows}
          mine={mine}
          show={pct}
          onPick={setPicked}
        />
      )}
      {c && there !== undefined && gap && (
        <EuropeCards
          cards={[
            {
              title: bg ? `Вашите покупки ${place}` : `Your shopping ${place}`,
              big: pct(there),
              text: bg
                ? `С толкова биха поскъпнали ${span}. Щяхте да плащате с ${extra(there)} на месец. В България плащате с ${extra(mine)} (${pct(mine)}).`
                : `That is how much dearer it would be ${span}. You would pay ${extra(there)} a month. In Bulgaria you pay ${extra(mine)} (${pct(mine)}).`,
            },
            {
              title: bg ? `Средното домакинство ${place}` : `The average household ${place}`,
              big: pct(c.average[years]),
              text: bg
                ? `С толкова са се променили цените там за обичайните им покупки. В България промяната е ${pct(average)}.`
                : `That is how much prices there changed for what people usually buy. In Bulgaria the change is ${pct(average)}.`,
            },
            {
              title: bg ? "Къде е най-голямата разлика" : "Where the biggest difference is",
              big: gap.g.name[lang],
              text: bg
                ? `Там промяната ${span} е ${pct(rise(gap.there))}, а у нас ${pct(rise(gap.here))}. При вашите разходи това прави €${fmt(gap.eur, lang)} разлика на месец.`
                : `There the change ${span} is ${pct(rise(gap.there))}, here ${pct(rise(gap.here))}. With your spending that makes a difference of €${fmt(gap.eur, lang)} a month.`,
            },
          ]}
        />
      )}
    </section>
  );
}
