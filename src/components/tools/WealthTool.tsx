"use client";
import { useMemo, useState } from "react";
import { fmt, fmtDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { shareBelow, valueAt } from "@/lib/pay";
import { wealthCard } from "@/lib/share";
import { countBelow, monthsToCatch, netWorth, squareWorth, wealthRank, type Holdings, type Official, type WealthData } from "@/lib/wealth";
import { Bars } from "../Bars";
import { Share } from "./Share";
import { Slider } from "./Slider";

const AGE_NAMES = { bg: ["до 34", "35–44", "45–54", "55–64", "65–74", "75+"], en: ["under 35", "35–44", "45–54", "55–64", "65–74", "75+"] };
const chip = (on: boolean) => `rounded-full px-4 py-2 text-sm font-semibold transition-colors ${on ? "bg-ink text-bg" : "bg-surface-2 text-ink-muted hover:text-ink"}`;

export function WealthTool({ lang, data }: { lang: Locale; data: WealthData }) {
  const bg = lang === "bg";
  const eur = (v: number) => `${v < 0 ? "−" : ""}€${fmt(Math.abs(v), lang)}`;
  const [age, setAge] = useState(1);
  const [own, setOwn] = useState({ home: 30_000, money: 5000, other: 3000, debts: 0 });
  /** false while the opening example is on screen */
  const [touched, setTouched] = useState(false);
  const set = (k: keyof typeof own) => (v: number) => {
    setOwn((o) => ({ ...o, [k]: v }));
    setTouched(true);
  };
  const net = netWorth(own), has = own.home + own.money + own.other;
  const points = data.ages[age], you = wealthRank(points, net), names = AGE_NAMES[lang];
  const ofAge = bg ? (age === 0 ? "души до 34 години" : age === 5 ? "души на 75 и повече години" : `души на ${names[age]} години`) : age === 0 ? "people under 35" : `people aged ${names[age]}`;
  const values = useMemo(() => Array.from({ length: 100 }, (_, i) => valueAt(points, (i + 0.5) / 100)), [points]);
  const ranks = data.ages.map((p) => wealthRank(p, net));
  // if people own more on average, everybody's place is lower
  const strict = Math.max(0, Math.min(99, Math.floor(shareBelow(points, net / data.times) * 100)));
  const verdict =
    net <= 0
      ? bg ? "Дълговете ви са колкото имуществото или повече от него." : "Your debts are as large as what you own, or larger."
      : you < 1
        ? bg ? `Вие сте в началото на редицата от 100 ${ofAge}.` : `You are at the start of the line of 100 ${ofAge}.`
        : bg ? `Имате повече от ${you} от 100 ${ofAge}.` : `You own more than ${you} of 100 ${ofAge}.`;
  const parts = [
    { k: "home", name: bg ? "имоти" : "property", v: own.home, c: "bg-ink" },
    { k: "money", name: bg ? "пари" : "money", v: own.money, c: "bg-series-2" },
    { k: "other", name: bg ? "друго" : "other", v: own.other, c: "bg-mist" },
  ];
  const widest = Math.max(has, own.debts, 1);

  return (
    <div className="space-y-16">
      <section id="mine" className="scroll-mt-24 space-y-10">
        <div className="grid gap-x-14 gap-y-10 lg:grid-cols-2">
          <div className="space-y-6">
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-semibold">{bg ? "На колко години сте?" : "How old are you?"}</legend>
              <div className="flex flex-wrap gap-2">
                {names.map((n, i) => <button key={n} type="button" aria-pressed={i === age} onClick={() => setAge(i)} className={chip(i === age)}>{n}</button>)}
              </div>
            </fieldset>
            <div className="space-y-5">
              <p className="t-small text-ink-muted">{bg ? "Ако имате нещо заедно с друг човек, въведете само вашата половина." : "If you own something together with somebody, enter only your half."}</p>
              <Slider lang={lang} label={bg ? "Жилища, земя и други имоти" : "Homes, land and other property"} note={bg ? "по днешни цени" : "at today's prices"} value={own.home} max={300_000} limit={50_000_000} step={5000} prefix="€" onChange={set("home")} />
              <Slider lang={lang} label={bg ? "Пари" : "Money"} note={bg ? "по сметки, в брой, фондове, крипто" : "accounts, cash, funds, crypto"} value={own.money} max={100_000} limit={50_000_000} step={500} prefix="€" onChange={set("money")} />
              <Slider lang={lang} label={bg ? "Друго" : "Other"} note={bg ? "кола, акции, фирма" : "car, shares, business"} value={own.other} max={100_000} limit={50_000_000} step={500} prefix="€" onChange={set("other")} />
              <Slider lang={lang} label={bg ? "Дългове" : "Debts"} note={bg ? "ипотека, кредити, карти" : "mortgage, loans, cards"} value={own.debts} max={200_000} limit={50_000_000} step={1000} prefix="€" onChange={set("debts")} />
            </div>
          </div>
          <div className="flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <p className="t-h1 text-balance" aria-live="polite">{verdict}</p>
              <Share lang={lang} card={wealthCard(lang, touched && net > 0 ? you : null)} />
            </div>
            <div className="space-y-3 rounded-2xl bg-surface p-5">
              <p className="flex items-baseline justify-between gap-4">
                <span className="text-sm font-semibold">{bg ? "Общо, без дълговете" : "In total, less debts"}</span>
                <span className="t-h2 tabular-nums">{eur(net)}</span>
              </p>
              <div className="space-y-1.5" aria-hidden>
                <div className="flex h-8 gap-px overflow-hidden rounded-lg bg-surface-2">
                  {parts.map((p) => <span key={p.k} className={`${p.c} transition-[width] duration-300`} style={{ width: `${(p.v / widest) * 100}%` }} />)}
                </div>
                {own.debts > 0 && <div className="h-3 overflow-hidden rounded-lg bg-surface-2"><span className="block h-full bg-bad transition-[width] duration-300" style={{ width: `${(own.debts / widest) * 100}%` }} /></div>}
              </div>
              <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-muted">
                {[...parts, ...(own.debts > 0 ? [{ k: "debts", name: bg ? "дългове" : "debts", v: -own.debts, c: "bg-bad" }] : [])].filter((p) => p.v).map((p) => (
                  <li key={p.k} className="flex items-center gap-2"><span className={`size-2.5 rounded-full ${p.c}`} aria-hidden />{p.name} {eur(p.v)}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <Bars
          values={values}
          you={net > 0 ? you : null}
          read={(i) => (i === you && net > 0 ? `${bg ? "Вие" : "You"}: ${eur(net)}` : eur(Math.round(values[i] / 100) * 100))}
          marks={[{ at: 0, label: bg ? "най-малко" : "least" }, { at: 0.5, label: bg ? "медианно" : "median", wide: true }, { at: 1, label: bg ? "най-много" : "most" }]}
          height={230}
          label={bg ? `Сто ${ofAge}, подредени от най-малкото към най-голямото имущество` : `A hundred ${ofAge}, lined up from the least wealth to the most`}
        />
        <div className="grid gap-x-14 gap-y-8 lg:grid-cols-2">
          <div className="measure t-small space-y-2 text-ink-muted">
            <p>
              {bg
                ? `Всяка лента е един от 100 ${ofAge}. Медианното имущество за тази възраст е около ${eur(Math.round(data.medians[age] / 1000) * 1000)}: половината имат повече, половината по-малко.`
                : `Each bar is one of 100 ${ofAge}. The median at this age is about ${eur(Math.round(data.medians[age] / 1000) * 1000)}: half own more, half own less.`}
            </p>
            <p>
              <b className="text-ink">{bg ? "Това е приблизителна оценка." : "This is an estimate."}</b>{" "}
              {bg
                ? `В България няма официално изследване на имуществото по възраст.${net > 0 ? ` Според друга сметка българите имат около два пъти повече. Ако тя е вярна, вие имате повече от ${strict} от 100.` : ""}`
                : `Bulgaria has no official survey of wealth by age.${net > 0 ? ` Another calculation says Bulgarians own about twice as much. If it is right, you own more than ${strict} of 100.` : ""}`}
            </p>
          </div>
          <div className="space-y-3">
            <h2 className="text-sm font-semibold">{bg ? "Със същото имущество на друга възраст" : "The same wealth at another age"}</h2>
            <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
              {ranks.map((r, i) => (
                <button key={names[i]} type="button" aria-pressed={i === age} onClick={() => setAge(i)} aria-label={bg ? `${names[i]} години: повече от ${r} от 100` : `${names[i]}: more than ${r} of 100`} className="group space-y-1.5 text-center">
                  <span className="relative block h-20 overflow-hidden rounded-lg bg-surface-2">
                    <span className={`absolute inset-x-0 bottom-0 transition-[height] duration-500 ${i === age ? "bg-ink" : "bg-mist group-hover:bg-ink-muted"}`} style={{ height: `${Math.max(2, r)}%` }} />
                  </span>
                  <span className="block font-bold tabular-nums">{r}</span>
                  <span className="block whitespace-nowrap text-xs text-ink-muted">{names[i]}</span>
                </button>
              ))}
            </div>
            <p className="t-small text-ink-muted">{bg ? "Колко от 100 души на всяка възраст имат по-малко от вас." : "How many of 100 people at each age own less than you."}</p>
          </div>
        </div>
      </section>
      <Officials lang={lang} data={data} mine={own} onMoney={set("money")} />
    </div>
  );
}

type Tab = "top" | "minister" | "leader" | "mayor" | "mp" | "mep" | "mayors";

type What = "all" | "money";
const eurIn = (lang: Locale) => (v: number) => `${v < 0 ? "−" : ""}€${fmt(Math.abs(v), lang)}`;
/** Totals with property in them are estimates, so they are shown to the nearest thousand. */
const about = (v: number, what: What) => (what === "all" && Math.abs(v) >= 10_000 ? Math.round(v / 1000) * 1000 : v);

/** What the reader owns next to what people in office have declared. */
function Officials({ lang, data, mine, onMoney }: { lang: Locale; data: WealthData; mine: Holdings; onMoney: (v: number) => void }) {
  const bg = lang === "bg", eur = eurIn(lang);
  const [tab, setTab] = useState<Tab>("top");
  const [what, setWhat] = useState<What>("all");
  const [at, setAt] = useState<Partial<Record<Tab, number>>>({});
  const tabs: [Tab, string][] = bg
    ? [["top", "Президент и премиер"], ["minister", "Министри"], ["leader", "Партийни лидери"], ["mayor", "Кметове на големи градове"], ["mp", "Всички депутати"], ["mayors", "Всички кметове"], ["mep", "Евродепутати"]]
    : [["top", "President and PM"], ["minister", "Ministers"], ["leader", "Party leaders"], ["mayor", "Mayors of large towns"], ["mp", "All members of parliament"], ["mayors", "All mayors"], ["mep", "MEPs"]];
  const people = data.people.filter((p) => p.group === tab), i = at[tab] ?? 0;
  const crowd = tab === "mp" || tab === "mep" ? data.groups[tab] : tab === "mayors" ? data.groups.mayor : null;
  const total = what === "all" ? netWorth(mine) : mine.money;
  return (
    <section className="space-y-8 border-t border-line pt-10">
      <div className="space-y-2">
        <h2 className="t-h1 text-balance">{bg ? "А спрямо политиците?" : "And next to the politicians?"}</h2>
        <p className="measure text-ink-muted">
          {bg
            ? "Броим всичко, което са декларирали на свое име: имоти, пари, коли, акции и дадени заеми, без дълговете. Имотите оценяваме по днешни цени, защото в декларациите стои цената от покупката, а често и нула."
            : "We count everything they declared in their own name: property, money, cars, shares and loans given, less debts. We value property at today's prices, because declarations give the price once paid, and often zero."}
        </p>
      </div>
      <div className="grid max-w-3xl items-center gap-x-10 gap-y-4 sm:grid-cols-[auto_1fr]">
        <div className="flex flex-wrap gap-2" role="group" aria-label={bg ? "Какво да сравним" : "What to compare"}>
          {([["all", bg ? "Всичко" : "Everything"], ["money", bg ? "Само парите" : "Money only"]] as const).map(([k, name]) => <button key={k} type="button" aria-pressed={k === what} onClick={() => setWhat(k)} className={chip(k === what)}>{name}</button>)}
        </div>
        {what === "money"
          ? <Slider lang={lang} label={bg ? "Вашите пари" : "Your money"} value={mine.money} max={100_000} limit={50_000_000} step={500} prefix="€" onChange={onMoney} />
          : <p>{bg ? "Вашето имущество без дълговете: " : "What you own, less debts: "}<b className="tabular-nums">{eur(total)}</b>. <a href="#mine" className="whitespace-nowrap underline underline-offset-2">{bg ? "Променете го" : "Change it"}</a></p>}
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label={bg ? "С кого да ви сравним" : "Who to compare with"}>
        {tabs.map(([k, name]) => <button key={k} type="button" aria-pressed={k === tab} onClick={() => setTab(k)} className={chip(k === tab)}>{name}</button>)}
      </div>
      {crowd ? <Crowd key={tab + what} lang={lang} kind={tab as "mp" | "mep" | "mayors"} what={what} amounts={crowd[what]} partial={crowd.partial} mine={total} /> : (
        <div className="space-y-6">
          {people.length > 3 ? (
            <label className="flex max-w-xl flex-col gap-1.5">
              <span className="text-sm font-semibold">{bg ? "Изберете човек" : "Pick a person"}</span>
              <select value={i} onChange={(e) => setAt((a) => ({ ...a, [tab]: Number(e.target.value) }))} className="field w-full rounded-lg px-3 py-2.5 font-bold">
                {people.map((p, k) => <option key={p.url + p.role} value={k}>{p.name}, {p.role}</option>)}
              </select>
            </label>
          ) : (
            <div className="flex flex-wrap gap-2">{people.map((p, k) => <button key={p.url} type="button" aria-pressed={k === i} onClick={() => setAt((a) => ({ ...a, [tab]: k }))} className={`rounded-xl border px-4 py-2.5 text-left transition-colors ${k === i ? "border-ink bg-surface" : "border-line hover:border-ink-muted"}`}><b className="block">{p.name}</b><span className="text-sm text-ink-muted">{p.role}</span></button>)}</div>
          )}
          <Duel lang={lang} them={people[i]} mine={mine} what={what} />
        </div>
      )}
      <p className="measure t-small text-ink-muted">
        {bg ? `Данните са от публичния регистър на декларациите до ${data.register.year} г. и са такива, каквито са ги вписали самите хора. Стойността на имотите е наша оценка по площ и място. ` : `The data come from the public register of declarations up to ${data.register.year} and are as filed by the people themselves. The value of property is our estimate from its area and place. `}
        <a href={data.register.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{bg ? "Към регистъра" : "Open the register"}</a>
      </p>
    </section>
  );
}

const KINDS = [
  { k: "home", bg: "имоти", en: "property", c: "bg-ink" },
  { k: "money", bg: "пари", en: "money", c: "bg-series-2" },
  { k: "other", bg: "друго", en: "other", c: "bg-mist" },
  { k: "debts", bg: "дългове", en: "debts", c: "bg-bad" },
] as const;

/** Two piles of squares, each square worth the same. */
function Duel({ lang, them, mine, what }: { lang: Locale; them: Official; mine: Holdings; what: What }) {
  const bg = lang === "bg", eur = eurIn(lang), all = what === "all";
  const [monthly, setMonthly] = useState(200);
  const only = (h: Holdings): Holdings => (all ? h : { home: 0, money: h.money, other: 0, debts: 0 });
  const you = only(mine), they = only(them.own), a = netWorth(you), b = about(netWorth(they), what);
  const gross = (h: Holdings) => h.home + h.money + h.other;
  const worth = squareWorth(Math.max(gross(you), gross(they), you.debts, they.debts));
  const times = a > 0 ? b / a : Infinity, months = b > 0 ? monthsToCatch(a, b, monthly) : 0, years = months / 12;
  const n = fmt(times, lang, times < 9.95 && Math.round(times * 10) % 10 ? 1 : 0), who = them.name;
  const verdict =
    b < 0
      ? bg ? `В декларациите на ${who} дълговете са повече от имуществото.` : `${who} declared more debts than possessions.`
      : b === 0
        ? bg ? `В декларациите на ${who} не намерихме ${all ? "имущество" : "пари"} на свое име.` : `We found no ${all ? "possessions" : "money"} filed in ${who}'s own name.`
        : a <= 0
          ? bg ? `По декларация ${who} има ${all ? "около " : ""}${eur(b)}, а вие засега нищо.` : `By declaration, ${who} has ${all ? "about " : ""}${eur(b)}, and you have nothing yet.`
          : times >= 1.95
            ? bg ? `По декларация ${who} има ${all ? "около " : ""}${n} пъти повече${all ? "" : " пари"} от вас.` : `By declaration, ${who} has ${all ? "about " : ""}${n} times as much${all ? "" : " money"} as you.`
            : times > 1.05
              ? bg ? `По декларация ${who} има с ${all ? "около " : ""}${fmt((times - 1) * 100, lang)}% повече${all ? "" : " пари"} от вас.` : `By declaration, ${who} has ${all ? "about " : ""}${fmt((times - 1) * 100, lang)}% more${all ? "" : " money"} than you.`
              : times >= 0.95
                ? bg ? `По декларация с ${who} имате почти еднакво.` : `By declaration, you and ${who} have about the same.`
                : bg ? `Имате повече${all ? "" : " пари"} от вписаното в декларациите на ${who}.` : `You have more${all ? "" : " money"} than ${who} declared.`;
  const pile = (name: string, h: Holdings, total: number) => (
    <div className="space-y-3">
      <p><b className="block">{name}</b><span className="t-h2 tabular-nums">{eur(total)}</span></p>
      {[KINDS.slice(0, 3), KINDS.slice(3)].map((kinds, row) => (row === 0 || h.debts > 0) && (
        <div key={row} className="flex min-h-4 flex-wrap content-start gap-1" aria-hidden>
          {kinds.flatMap(({ k, c }) => {
            const full = Math.floor(h[k] / worth), rest = h[k] / worth - full;
            return [
              ...Array.from({ length: full }, (_, i) => <span key={k + i} className={`hover-in size-3.5 rounded-[3px] ${c}`} />),
              ...(rest > 0.02 ? [<span key={k} className="size-3.5 overflow-hidden rounded-[3px] bg-surface-2"><span className={`block h-full ${c}`} style={{ width: `${rest * 100}%` }} /></span>] : []),
            ];
          })}
        </div>
      ))}
      {all && (
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-muted">
          {KINDS.filter(({ k }) => h[k] > 0).map(({ k, c, ...name }) => <li key={k} className="flex items-center gap-2"><span className={`size-2.5 rounded-full ${c}`} aria-hidden />{name[lang]} {eur(k === "debts" ? -h[k] : h[k])}</li>)}
        </ul>
      )}
    </div>
  );
  const family = all ? about(them.family, what) : them.familyMoney;
  const notes = [
    bg ? `Едно квадратче е ${eur(worth)}.` : `One square is ${eur(worth)}.`,
    family > b * 1.01 && family > 0 && (bg ? `Заедно със семейството са декларирани ${all ? "около " : ""}${eur(family)}.` : `With the family, ${all ? "about " : ""}${eur(family)} is declared.`),
    all && !them.own.home && (bg ? "Няма намерени имоти на свое име." : "We found no property in their own name."),
    all && !them.since && (bg ? "Не намерихме пълна декларация, а само годишните, в които се вписват промените. Затова може да липсват имоти и коли." : "We found no full declaration, only the yearly ones, which list changes. Property and cars may be missing."),
    all && them.companies > 0 && (bg ? `Има дял и в ${them.companies} ${them.companies === 1 ? "фирма" : "фирми"}. Броим вписания капитал, а истинската стойност може да е много по-голяма.` : `Also owns a stake in ${them.companies} ${them.companies === 1 ? "company" : "companies"}. We count the registered capital; the true value may be much higher.`),
    them.twice && (bg ? "В декларацията една и съща сума е вписана и в брой, и по сметка. Броим и двете." : "The same sum is filed both as cash and as a bank balance. We count both."),
  ].filter(Boolean).join(" ");
  return (
    <div className="space-y-6 rounded-2xl bg-surface p-5 sm:p-8">
      <p className="t-h2 text-balance" aria-live="polite">{verdict}</p>
      <div className="grid gap-8 sm:grid-cols-2">{pile(bg ? "Вие" : "You", you, a)}{pile(who, they, b)}</div>
      <p className="t-small text-ink-muted">
        {notes}{" "}
        <a href={them.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{bg ? `Декларация от ${fmtDate(them.date, lang)}` : `Declaration of ${fmtDate(them.date, lang)}`}</a>
      </p>
      {months > 0 && (
        <div className="grid items-end gap-6 border-t border-line pt-6 sm:grid-cols-2">
          <Slider lang={lang} label={bg ? "Ако спестявате на месец" : "If you save each month"} value={monthly} max={2000} limit={1_000_000} step={50} prefix="€" onChange={setMonthly} />
          <p className="text-lg font-bold" aria-live="polite">
            {years === Infinity
              ? bg ? "Без спестяване няма да стигнете сумата." : "Without saving you will not reach that sum."
              : years < 1
                ? bg ? `Ще стигнете сумата след ${months} ${months === 1 ? "месец" : "месеца"}.` : `You will reach that sum in ${months} ${months === 1 ? "month" : "months"}.`
                : bg ? `Ще стигнете сумата след ${fmt(years, lang)} ${Math.round(years) === 1 ? "година" : "години"}${years > 100 ? ". Едва ли." : "."}` : `You will reach that sum in ${fmt(years, lang)} ${Math.round(years) === 1 ? "year" : "years"}${years > 100 ? ". Unlikely." : "."}`}
          </p>
        </div>
      )}
    </div>
  );
}

/** Everyone in one kind of office lined up, with the reader standing among them. */
function Crowd({ lang, kind, what, amounts, partial, mine }: { lang: Locale; kind: "mp" | "mep" | "mayors"; what: What; amounts: number[]; partial: number; mine: number }) {
  const bg = lang === "bg", n = amounts.length, below = countBelow(amounts, mine), none = countBelow(amounts, 1);
  const all = what === "all", eur = (v: number) => eurIn(lang)(about(v, what));
  const who = { mp: bg ? "депутати" : "members of parliament", mep: bg ? "евродепутати" : "MEPs", mayors: bg ? "кметове" : "mayors" }[kind];
  // two hundred bars are too thin for a phone: every hundredth of the people gets one, and the reader another
  const bars = n > 100 ? Array.from({ length: 100 }, (_, i) => amounts[Math.floor(((i + 0.5) / 100) * n)]) : amounts;
  const you = countBelow(bars, mine), line = [...bars.slice(0, you), mine, ...bars.slice(you)];
  // the few richest would flatten everybody else
  const top = Math.max(line[Math.floor(line.length * 0.93)], mine), cut = amounts[n - 1] > top;
  return (
    <div className="space-y-6">
      <p className="t-h2 text-balance" aria-live="polite">{below === 0
        ? bg ? `Нито един от ${n} ${who} не е декларирал по-малко${all ? "" : " пари"} от вас.` : `None of ${n} ${who} declared less${all ? "" : " money"} than you have.`
        : bg ? `Имате повече${all ? "" : " пари"} от ${below} от ${n} ${who}.` : `You have more${all ? "" : " money"} than ${below} of ${n} ${who}.`}</p>
      <Bars
        values={line.map((v) => Math.max(0, Math.min(v, top)))}
        you={you}
        dim="none"
        read={(i) => (i === you ? `${bg ? "Вие" : "You"}: ${eur(mine)}` : eur(line[i]))}
        marks={[{ at: 0, label: bg ? "най-малко" : "least" }, { at: 1, label: bg ? "най-много" : "most" }]}
        label={bg ? `${n} ${who}, подредени по ${all ? "декларирано имущество" : "декларирани пари"}, и вие сред тях` : `${n} ${who} lined up by declared ${all ? "wealth" : "money"}, with you among them`}
      />
      <p className="measure t-small text-ink-muted">
        {bg ? `Медианната сума е ${eur(amounts[n >> 1])}: половината имат повече, половината по-малко.` : `The median is ${eur(amounts[n >> 1])}: half have more, half have less.`}
        {none > 0 && (bg ? all ? ` При ${none} няма вписано имущество на свое име или дълговете са повече.` : ` ${none} не са вписали никакви пари на свое име.` : all ? ` ${none} listed nothing in their own name, or more debts than possessions.` : ` ${none} listed no money in their own name.`)}
        {all && partial > 0 && (bg ? ` За ${partial} от тях няма пълна декларация в регистъра и може да липсват имоти.` : ` The register has no full declaration for ${partial} of them, so property may be missing.`)}
        {cut && (bg ? ` Най-високите ленти вдясно са отрязани. Най-голямата сума е ${eur(amounts[n - 1])}.` : ` The tallest bars on the right are cut off. The largest sum is ${eur(amounts[n - 1])}.`)}
      </p>
    </div>
  );
}
