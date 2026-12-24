import type { Locale } from "@/lib/i18n";
import type { Obs } from "@/lib/forecast";
import { outOf100, type Outlook } from "@/lib/outlook";
import type { RatesPanel } from "@/lib/panel";
import { fmt, formatPeriod } from "@/lib/format";
import { Scenarios } from "./Scenarios";

/** Where mortgage rates may go: the scenarios, and why low rates have not followed the ECB so far. */
export function RateOutlook({ lang, outlook, panel, rate }: { lang: Locale; outlook: Outlook; panel: RatesPanel; rate: Obs[] }) {
  const bg = lang === "bg";
  const now = rate.at(-1)!;
  const own = new Map(rate.map((o) => [o.period, o.value]));
  const median = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
  const others = Object.entries(panel.mortgage).filter(([g]) => g !== "BG");

  // the last time the ECB tightened: end of 2021 to end of 2023
  const [a, b] = ["2021-12", "2023-12"];
  const then = {
    euribor: panel.euribor[b] - panel.euribor[a],
    others: median(others.flatMap(([, r]) => (r[a] !== undefined && r[b] !== undefined ? [r[b] - r[a]] : []))),
    bulgaria: own.get(b)! - own.get(a)!,
  };
  const level = median(others.flatMap(([, r]) => (r[now.period] !== undefined ? [r[now.period]] : [])));
  const ecb = panel.policy.at(-1)!;
  const yearAgo = panel.policy.filter((p) => p.date <= `${Number(ecb.date.slice(0, 4)) - 1}${ecb.date.slice(4)}`).at(-1)!;
  const [hrLow, hrHigh] = [panel.mortgage.HR?.["2022-06"], panel.mortgage.HR?.["2024-06"]];

  const chance = outOf100(outlook.scenarios);
  const up = outlook.scenarios.filter((s) => s.from !== undefined && s.from > 0).reduce((x, s) => x + chance[s.id], 0);
  const down = outlook.scenarios.filter((s) => s.to !== undefined && s.to < 0).reduce((x, s) => x + chance[s.id], 0);
  const pp = (v: number) => `${fmt(Math.abs(v), lang, 1)} ${bg ? "процентни пункта" : "percentage points"}`;
  const home = Math.abs(then.bulgaria) < 0.1 ? (bg ? "а у нас почти не помръднаха" : "while in Bulgaria they barely moved") : `${bg ? "а у нас се" : "while in Bulgaria they"} ${then.bulgaria > 0 ? (bg ? "вдигнаха" : "rose") : bg ? "понижиха" : "fell"} ${bg ? "с" : "by"} ${pp(then.bulgaria)}`;
  const r = (v: number) => `${fmt(v, lang, 2)}%`;
  const member = (id: string) => outlook.members.find((m) => m.id === id);
  const trend = member("trend"), euro = member("euroarea");
  return (
    <article className="grid gap-10 border-t border-line py-10 lg:grid-cols-2 lg:gap-14">
      <div className="space-y-3">
        <h3 className="t-h2">{bg ? "Накъде могат да тръгнат лихвите" : "Where rates could go"}</h3>
        <Scenarios lang={lang} o={outlook} latest={now.value} />
      </div>
      <div className="space-y-4">
        <h3 className="t-h2">{bg ? "Защо още са ниски, а рискът е нагоре" : "Why they are still low, and why the risk is upward"}</h3>
        <p className="measure text-ink-muted">
          {bg
            ? `Нов жилищен кредит в България струва средно ${r(now.value)}, а в другите държави от еврозоната обикновено е около ${r(level)} (${formatPeriod(now.period, lang)}). Европейската централна банка (ЕЦБ) обаче вече вдигна своята лихва по депозитите от ${r(yearAgo.rate)} на ${r(ecb.rate)} за година.`
            : `A new housing loan costs ${r(now.value)} on average in Bulgaria, and usually about ${r(level)} in the other euro-area countries (${formatPeriod(now.period, lang)}). But the European Central Bank (ECB) has already raised its deposit rate from ${r(yearAgo.rate)} to ${r(ecb.rate)} in a year.`}
        </p>
        <p className="measure text-ink-muted">
          {bg
            ? `Когато ЕЦБ вдига лихвите, ипотеките обикновено поскъпват. У нас невинаги е така. От края на 2021 до края на 2023 г. Euribor, лихвата, по която банките си дават пари назаем, се вдигна с ${pp(then.euribor)}. Ипотеките в другите държави поскъпнаха обикновено с ${pp(then.others)}, ${home}.`
            : `When the ECB raises rates, mortgages usually get dearer. In Bulgaria that is not always so. From the end of 2021 to the end of 2023 Euribor, the rate at which banks lend to each other, rose by ${pp(then.euribor)}. Mortgage rates in the other countries usually rose by ${pp(then.others)}, ${home}.`}
          {hrLow !== undefined && hrHigh !== undefined && (bg
            ? ` Хърватия, която прие еврото през 2023 г., показва другата възможност: там лихвите се вдигнаха със закъснение, от ${r(hrLow)} в средата на 2022 до ${r(hrHigh)} в средата на 2024 г.`
            : ` Croatia, which adopted the euro in 2023, shows the other possibility: rates there rose with a delay, from ${r(hrLow)} in mid-2022 to ${r(hrHigh)} in mid-2024.`)}
        </p>
        {trend && euro && (
          <p className="measure text-ink-muted">
            {bg
              ? `Затова смятаме по два начина и ги смесваме поравно. Ако всичко върви както досега, след година лихвата е около ${r(now.value + trend.change)}. Ако тръгне след еврозоната, е около ${r(now.value + euro.change)}. Общо в ${up} от 100 сметки лихвата се вдига, а в ${down} от 100 пада.`
              : `So we calculate in two ways and mix them equally. If things go on as before, the rate a year from now is about ${r(now.value + trend.change)}. If it starts to follow the euro area, about ${r(now.value + euro.change)}. Overall the rate rises in ${up} of 100 runs and falls in ${down} of 100.`}
          </p>
        )}
        <p className="t-small measure text-ink-muted">
          {bg
            ? `Проверихме прогнозата в ${outlook.origins} момента от миналото. Средно се е разминавала с ${fmt(outlook.score.mae, lang, 2)} процентни пункта, а простото „няма да се промени“ с ${fmt(outlook.naiveMae, lang, 2)}. Източник: ЕЦБ (лихви, крива на доходност), Евростат (Euribor).`
            : `We tested the forecast at ${outlook.origins} moments in the past. On average it was off by ${fmt(outlook.score.mae, lang, 2)} percentage points; simply assuming "no change" was off by ${fmt(outlook.naiveMae, lang, 2)}. Source: ECB (rates, yield curve), Eurostat (Euribor).`}
        </p>
      </div>
    </article>
  );
}
