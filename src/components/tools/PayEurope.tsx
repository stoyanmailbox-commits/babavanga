"use client";
import { fmt } from "@/lib/format";
import { EU, EU_AVERAGE, inPlace, seen, type Country } from "@/lib/europe";
import type { Locale } from "@/lib/i18n";
import { net, shareBelow, valueAt } from "@/lib/pay";
import { Flag } from "../Flag";
import type { PayMode } from "./usePay";

/** a country's code, all of them, or nothing */
export type Picked = string | "ALL" | null;

/** The flags: one tap adds the EU, a country or all of them to the chart, a second tap removes it. */
export function EuropePicker({ lang, countries, picked, onPick, real, onReal }: { lang: Locale; countries: Country[]; picked: Picked; onPick: (p: Picked) => void; real: boolean; onReal: (v: boolean) => void }) {
  const bg = lang === "bg";
  const list = countries.filter((c) => c.code !== EU_AVERAGE).sort((a, b) => EU[a.code][lang].localeCompare(EU[b.code][lang], lang));
  const toggle = (p: string) => onPick(picked === p ? null : p);
  const big = (p: string, icon: React.ReactNode, name: string) => (
    <button type="button" aria-pressed={picked === p} onClick={() => toggle(p)} className={`flex h-11 shrink-0 items-center gap-2.5 rounded-full border pl-2 pr-4 text-sm font-bold transition-colors ${picked === p ? "border-ink bg-ink text-bg" : "border-line hover:border-ink-muted hover:bg-surface-2"}`}>
      {icon}
      {name}
    </button>
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h2 className="mr-auto text-lg font-extrabold">{bg ? "Сравнете с Европа" : "Compare with Europe"}</h2>
        {picked && (
          <div className="flex gap-0.5 rounded-xl bg-surface-2 p-1" role="group" aria-label={bg ? "Как да сравним парите" : "How to compare the money"}>
            {[false, true].map((r) => (
              <button key={String(r)} type="button" aria-pressed={real === r} onClick={() => onReal(r)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${real === r ? "bg-ink text-bg" : "text-ink-muted hover:text-ink"}`}>
                {r ? (bg ? "Какво купуват" : "What it buys") : bg ? "В евро" : "In euros"}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {big(EU_AVERAGE, <Flag code={EU_AVERAGE} />, bg ? "Средно за ЕС" : "EU average")}
        {big("ALL", <span className="flex -space-x-3">{["DE", "RO", "FR"].map((c) => <Flag key={c} code={c} />)}</span>, bg ? "Всички държави" : "All countries")}
      </div>
      {/* one row that scrolls sideways on a phone, wrapped on wider screens */}
      <div className="-mx-5 flex gap-0.5 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={bg ? "Държава" : "Country"}>
        {list.map(({ code }) => {
          const on = picked === code, name = EU[code][lang];
          return (
            <button
              key={code}
              type="button"
              aria-pressed={on}
              aria-label={name}
              title={name}
              onClick={() => toggle(code)}
              className={`group flex h-10 shrink-0 items-center rounded-full text-sm font-bold transition-colors ${on ? "gap-2 bg-ink pl-1.5 pr-4 text-bg" : "w-10 justify-center hover:bg-surface-2 lg:w-[2.125rem]"}`}
            >
              <Flag code={code} className={`size-7 transition-transform ${on ? "" : "group-hover:scale-115"}`} />
              {on && name}
            </button>
          );
        })}
      </div>
      {picked && (
        <p className="t-small measure text-ink-muted">
          {real
            ? bg ? "Сумите навън са превърнати по нашите цени: толкова пари биха ви трябвали в България, за да купите същото." : "Amounts abroad are converted to our prices: the money you would need in Bulgaria to buy the same things."
            : bg ? "Това са парите, които хората получават. Навън обаче повечето неща са по-скъпи: натиснете „Какво купуват“, за да го отчетем." : "This is the money people receive. But most things cost more abroad: press “What it buys” to take that into account."}
        </p>
      )}
    </div>
  );
}

/** What the comparison says: the same place in the line there, the reader's own pay there, and the averages. */
export function EuropeResult({ lang, countries, picked, onPick, onPoint, amount, share, average, mode, real }: { lang: Locale; countries: Country[]; picked: string; onPick: (p: Picked) => void; /** a country in the ranking is pointed at: light up its line */ onPoint: (code: string | null) => void; amount: number; /** the reader's place among Bulgarian workers */ share: number; average: number; mode: PayMode; real: boolean }) {
  const bg = lang === "bg";
  const eur = (v: number) => `€${fmt(v, lang)}`;
  const mine = mode === "net" ? net(amount) : amount;
  /** "3,6 пъти повече", "с 20% повече", with the word for more and less to fit the sentence */
  const against = (ratio: number, more: string, less: string, same: string) => {
    const p = Math.round((ratio - 1) * 100);
    if (Math.abs(p) < 1) return same;
    if (ratio >= 1.95) return bg ? `${fmt(ratio, lang, 1)} пъти ${more}` : `${fmt(ratio, lang, 1)} times ${more === "more" ? "as much" : "as high"}`;
    return bg ? `с ${Math.abs(p)}% ${p > 0 ? more : less}` : `${Math.abs(p)}% ${p > 0 ? more : less}`;
  };
  const ahead = Math.min(99, Math.floor(share * 100));
  const here = ahead < 1
    ? bg ? "В България сте сред най-ниско платените." : "In Bulgaria you are among the lowest paid."
    : bg ? `В България получавате повече от ${ahead} от 100 работещи.` : `In Bulgaria you earn more than ${ahead} of 100 workers.`;

  if (picked === "ALL") {
    const rows = [
      ...countries.map((c) => ({ code: c.code, v: seen(c, valueAt(c.points, share), mode, real) })),
      { code: "BG", v: mine },
    ].sort((a, b) => b.v - a.v);
    const max = rows[0].v, others = countries.length - 1;
    const richer = rows.filter((r) => r.code !== EU_AVERAGE).findIndex((r) => r.code === "BG");
    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <p className="t-h2 text-balance" aria-live="polite">
            {richer === others
              ? bg ? `Във всички други ${others} държави човек на вашето място получава повече` : `In all ${others} other countries someone in your position earns more`
              : bg ? `В ${richer} от другите ${others} държави човек на вашето място получава повече` : `In ${richer} of the ${others} other countries someone in your position earns more`}
          </p>
          <p className="measure text-ink-muted">
            {bg
              ? `${here} Ето колко получава човек на същото място в другите държави${real ? ", превърнато по нашите цени" : ""}. Натиснете държава, за да видите само нея.`
              : `${here} This is what someone in the same position earns in the other countries${real ? ", converted to our prices" : ""}. Press a country to see it alone.`}
          </p>
        </div>
        <ol className="gap-x-12 lg:columns-2">
          {rows.map((r) => {
            const me = r.code === "BG", eu = r.code === EU_AVERAGE;
            const inner = (
              <>
                <Flag code={r.code} className="size-6" />
                <span className={`w-28 truncate text-left text-sm ${me || eu ? "font-extrabold" : "font-semibold"}`}>{me ? (bg ? "Вие" : "You") : eu ? (bg ? "Средно за ЕС" : "EU average") : EU[r.code][lang]}</span>
                <span className="h-3 min-w-0 flex-1" aria-hidden>
                  <span className={`block h-full rounded-full transition-[width] duration-500 ${me ? "bg-ink" : eu ? "bg-series-2" : "bg-mist"}`} style={{ width: `${((r.v / max) * 100).toFixed(2)}%` }} />
                </span>
                <b className="w-16 text-right tabular-nums">{eur(r.v)}</b>
              </>
            );
            return (
              <li key={r.code} className="break-inside-avoid">
                {me ? <span className="flex h-9 items-center gap-3 px-2">{inner}</span> : <button type="button" onClick={() => onPick(r.code)} onPointerEnter={(e) => e.pointerType === "mouse" && onPoint(r.code)} onPointerLeave={() => onPoint(null)} onFocus={() => onPoint(r.code)} onBlur={() => onPoint(null)} className="flex h-9 w-full items-center gap-3 rounded-lg px-2 transition-colors hover:bg-surface-2">{inner}</button>}
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  const c = countries.find((x) => x.code === picked)!;
  const there = inPlace(picked, lang);
  const same = seen(c, valueAt(c.points, share), mode, false);
  const avg = seen(c, c.average, mode, false), avgHere = mode === "net" ? net(average) : average;
  const line = c.points.map((p) => ({ ...p, value: seen(c, p.value, mode, false) }));
  const beats = (v: number) => Math.min(99, Math.floor(shareBelow(line, v) * 100));
  const plain = beats(mine), fair = beats(mine / c.worth);
  const prices = c.worth < 0.97
    ? bg ? "Но там е по-скъпо" : "But prices there are higher"
    : c.worth > 1.03 ? (bg ? "А там е и по-евтино" : "And prices there are lower") : bg ? "Цените там са близки до нашите" : "Prices there are close to ours";
  const cards = [
    {
      title: bg ? `Човек на вашето място ${there}` : `Someone in your position ${there}`,
      big: eur(same),
      text: bg
        ? `${here} Който е на същото място ${there}, получава ${eur(same)}: ${against(same / mine, "повече", "по-малко", "колкото вас")}. ${prices}: с тези пари се купува толкова, колкото с ${eur(same * c.worth)} у нас.`
        : `${here} Someone in the same position ${there} gets ${eur(same)}: ${against(same / mine, "more", "less", "the same as you")}. ${prices}: that money buys what ${eur(same * c.worth)} buys here.`,
    },
    {
      title: bg ? `Ако получавахте ${eur(mine)} ${there}` : `If you earned ${eur(mine)} ${there}`,
      big: plain < 1 ? (bg ? "сред последните" : "near the bottom") : bg ? `${plain} от 100` : `${plain} of 100`,
      text: (plain < 1
        ? bg ? "Почти всички, които работят там на пълен работен ден, получават повече. " : "Almost everyone who works full-time there earns more. "
        : bg ? "Толкова работещи там получават по-малко от тази сума. " : "That is how many workers there earn less than this. ")
        + (bg
          ? `За да си купувате същите неща като тук, там ви трябват ${eur(mine / c.worth)}. ${fair < 1 ? "И с толкова бихте били сред най-ниско платените." : `С толкова бихте получавали повече от ${fair} от 100 работещи.`}`
          : `To buy the same things as here you would need ${eur(mine / c.worth)} there. ${fair < 1 ? "Even that would put you among the lowest paid." : `With that you would earn more than ${fair} of 100 workers.`}`),
    },
    {
      title: bg ? `Средната заплата ${there}` : `The average wage ${there}`,
      big: eur(avg),
      text: bg
        ? `В България е ${eur(avgHere)}. Тази ${there} е ${against(avg / avgHere, "по-висока", "по-ниска", "почти същата")}. Като отчетем цените, с нея се купува ${against((avg * c.worth) / avgHere, "повече", "по-малко", "почти същото")}.`
        : `In Bulgaria it is ${eur(avgHere)}. The one ${there} is ${against(avg / avgHere, "higher", "lower", "almost the same")}. Taking prices into account, it buys ${against((avg * c.worth) / avgHere, "more", "less", "almost the same")}.`,
    },
  ];
  return (
    <div className="grid gap-x-10 gap-y-7 md:grid-cols-3" aria-live="polite">
      {cards.map((k) => (
        <div key={k.title} className="space-y-1.5 border-t-2 border-series-2 pt-4">
          <p className="text-sm font-semibold">{k.title}</p>
          <p className="t-figure">{k.big}</p>
          <p className="text-ink-muted">{k.text}</p>
        </div>
      ))}
    </div>
  );
}
