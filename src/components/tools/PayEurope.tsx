"use client";
import { fmt } from "@/lib/format";
import { EU_AVERAGE, against, inPlace, seen, type Country } from "@/lib/europe";
import type { Locale } from "@/lib/i18n";
import { net, shareBelow, valueAt } from "@/lib/pay";
import { EuropeCards, EuropePicker, EuropeRanking, type Picked } from "./Europe";
import type { PayMode } from "./usePay";

const MONEY_HINT = {
  bg: {
    real: "Сумите навън са превърнати по нашите цени: толкова пари биха ви трябвали в България, за да купите същото.",
    euro: "Това са парите, които хората получават. Навън обаче повечето неща са по-скъпи: натиснете „Какво купуват“, за да го отчетем.",
  },
  en: {
    real: "Amounts abroad are converted to our prices: the money you would need in Bulgaria to buy the same things.",
    euro: "This is the money people receive. But most things cost more abroad: press “What it buys” to take that into account.",
  },
};

/** The flags for tools that compare money: in plain euro, or in what it buys. */
export function MoneyPicker({ lang, codes, picked, onPick, real, onReal }: { lang: Locale; codes: string[]; picked: Picked; onPick: (p: Picked) => void; real: boolean; onReal: (v: boolean) => void }) {
  const bg = lang === "bg";
  return (
    <EuropePicker lang={lang} codes={codes} picked={picked} onPick={onPick} hint={MONEY_HINT[lang][real ? "real" : "euro"]}>
      <div className="flex gap-0.5 rounded-xl bg-surface-2 p-1" role="group" aria-label={bg ? "Как да сравним парите" : "How to compare the money"}>
        {[false, true].map((r) => (
          <button key={String(r)} type="button" aria-pressed={real === r} onClick={() => onReal(r)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${real === r ? "bg-ink text-bg" : "text-ink-muted hover:text-ink"}`}>
            {r ? (bg ? "Какво купуват" : "What it buys") : bg ? "В евро" : "In euros"}
          </button>
        ))}
      </div>
    </EuropePicker>
  );
}

/** What the comparison says: the same place in the line there, the reader's own pay there, and the averages. */
export function EuropeResult({ lang, countries, picked, onPick, onPoint, amount, share, average, mode, real }: { lang: Locale; countries: Country[]; picked: string; onPick: (p: Picked) => void; /** a country in the ranking is pointed at: light up its line */ onPoint: (code: string | null) => void; amount: number; /** the reader's place among Bulgarian workers */ share: number; average: number; mode: PayMode; real: boolean }) {
  const bg = lang === "bg";
  const eur = (v: number) => `€${fmt(v, lang)}`;
  const mine = mode === "net" ? net(amount) : amount;
  const than = (ratio: number, more: string, less: string, same: string) => against(lang, ratio, more, less, same);
  const ahead = Math.min(99, Math.floor(share * 100));
  const here = ahead < 1
    ? bg ? "В България сте сред най-ниско платените." : "In Bulgaria you are among the lowest paid."
    : bg ? `В България получавате повече от ${ahead} от 100 работещи.` : `In Bulgaria you earn more than ${ahead} of 100 workers.`;

  if (picked === "ALL") {
    const rows = countries.map((c) => ({ code: c.code, v: seen(c, valueAt(c.points, share), mode, real) }));
    const others = countries.length - 1, richer = rows.filter((r) => r.code !== EU_AVERAGE && r.v > mine).length;
    return (
      <EuropeRanking
        lang={lang}
        title={
          richer === others
            ? bg ? `Във всички други ${others} държави човек на вашето място получава повече` : `In all ${others} other countries someone in your position earns more`
            : bg ? `В ${richer} от другите ${others} държави човек на вашето място получава повече` : `In ${richer} of the ${others} other countries someone in your position earns more`
        }
        text={
          bg
            ? `${here} Ето колко получава човек на същото място в другите държави${real ? ", превърнато по нашите цени" : ""}.`
            : `${here} This is what someone in the same position earns in the other countries${real ? ", converted to our prices" : ""}.`
        }
        rows={rows}
        mine={mine}
        show={eur}
        onPick={onPick}
        onPoint={onPoint}
      />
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
        ? `${here} Който е на същото място ${there}, получава ${eur(same)}: ${than(same / mine, "повече", "по-малко", "колкото вас")}. ${prices}: с тези пари се купува толкова, колкото с ${eur(same * c.worth)} у нас.`
        : `${here} Someone in the same position ${there} gets ${eur(same)}: ${than(same / mine, "more", "less", "the same as you")}. ${prices}: that money buys what ${eur(same * c.worth)} buys here.`,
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
        ? `В България е ${eur(avgHere)}. Тази ${there} е ${than(avg / avgHere, "по-висока", "по-ниска", "почти същата")}. Като отчетем цените, с нея се купува ${than((avg * c.worth) / avgHere, "повече", "по-малко", "почти същото")}.`
        : `In Bulgaria it is ${eur(avgHere)}. The one ${there} is ${than(avg / avgHere, "higher", "lower", "almost the same")}. Taking prices into account, it buys ${than((avg * c.worth) / avgHere, "more", "less", "almost the same")}.`,
    },
  ];
  return <EuropeCards cards={cards} />;
}
