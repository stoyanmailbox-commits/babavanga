/**
 * What a reader's result says when it is passed on: the words on the picture, the message and the link.
 * Each function takes only what may be shown. Pay, income, savings, loans, birth dates and years of
 * service are never among the arguments: a tool hands over the rank or percentage it worked out from them.
 */
import { fmt, fmtPct, ordinal, periodWords } from "./format";
import type { Locale } from "./i18n";
import { LEV, net, type Payroll } from "./pay";
import { toolBySlug, type ToolSlug } from "./tool-list";

export type Part = { label: string; share: number; text: string };
export type Visual =
  /** a hundred people, the first `below` of them filled; null when there is no result yet */
  | { kind: "people"; below: number | null }
  /** `n` places, one of them ours */
  | { kind: "places"; n: number; at: number }
  /** one bar cut in two; the first part is the one the big figure is about */
  | { kind: "split"; parts: [Part, Part] }
  /** bars from zero; `main` is the one the big figure is about */
  | { kind: "bars"; rows: { label: string; value: number; text: string; main?: boolean }[] };

export type ResultCard = {
  tool: ToolSlug;
  /** the tool's question */
  title: string;
  /** a few words before the big figure, where it needs them */
  over?: string;
  big: string;
  line: string;
  tone?: "good" | "bad";
  visual?: Visual;
  /** the message sent with the picture */
  text: string;
  /** what the link carries after "#"; empty for tools with personal inputs */
  hash?: string;
};

const card = (lang: Locale, tool: ToolSlug, rest: Omit<ResultCard, "tool" | "title">): ResultCard => ({ tool, title: toolBySlug(tool)!.title[lang], ...rest });
const whole = (v: number, lang: Locale) => `${fmt(v * 100, lang)}%`;
/** a change; tenths mean nothing once it is in the hundreds */
const change = (v: number, lang: Locale) => fmtPct(v, lang, Math.abs(v) >= 100 ? 0 : 1);
const tone = (v: number) => (Math.abs(v) < 0.05 ? undefined : v > 0 ? ("good" as const) : ("bad" as const));
const cut = (first: string, second: string, share: number, lang: Locale): Visual => {
  // the two rounded figures always add up to 100
  const a = Math.round(share * 100);
  return { kind: "split", parts: [{ label: first, share, text: `${fmt(a, lang)}%` }, { label: second, share: 1 - share, text: `${fmt(100 - a, lang)}%` }] };
};

/** Before the reader has entered anything of their own, the question is passed on instead of the example on screen. */
export function inviteCard(lang: Locale, tool: ToolSlug): ResultCard {
  const t = toolBySlug(tool)!, people = tool === "pay" || tool === "household" || tool === "wealth", bg = lang === "bg";
  return card(lang, tool, { big: people ? (bg ? "? от 100" : "? of 100") : "?", line: t.lead[lang], visual: people ? { kind: "people", below: null } : undefined, text: `${t.title[lang]} ${t.lead[lang]}` });
}

/** `below`: workers of 100 who earn less. The lowest places are not put on a picture: the question goes out instead. */
export function payCard(lang: Locale, below: number | null): ResultCard {
  if (below === null || below < 10) return inviteCard(lang, "pay");
  const bg = lang === "bg";
  return card(lang, "pay", {
    big: bg ? `${below} от 100` : `${below} of 100`,
    line: bg ? "работещи в България получават по-малко от мен" : "workers in Bulgaria earn less than I do",
    visual: { kind: "people", below },
    text: bg ? `Получавам повече от ${below} от 100 работещи в България. А вие?` : `I earn more than ${below} of 100 workers in Bulgaria. And you?`,
  });
}

export function householdCard(lang: Locale, below: number | null): ResultCard {
  if (below === null || below < 10) return inviteCard(lang, "household");
  const bg = lang === "bg";
  return card(lang, "household", {
    big: bg ? `${below} от 100` : `${below} of 100`,
    line: bg ? "души в България живеят с по-нисък доход от моя дом" : "people in Bulgaria live on less than my household does",
    visual: { kind: "people", below },
    text: bg ? `Домът ми живее по-добре от ${below} от всеки 100 души в България. А вашият?` : `My household is better off than ${below} of every 100 people in Bulgaria. And yours?`,
  });
}

/** `below`: people of 100 of the same age who own less. */
export function wealthCard(lang: Locale, below: number | null): ResultCard {
  if (below === null || below < 10) return inviteCard(lang, "wealth");
  const bg = lang === "bg";
  return card(lang, "wealth", {
    big: bg ? `${below} от 100` : `${below} of 100`,
    line: bg ? "мои връстници в България имат по-малко от мен" : "people my age in Bulgaria own less than I do",
    visual: { kind: "people", below },
    text: bg ? `Имам повече от ${below} от 100 свои връстници в България. А вие?` : `I own more than ${below} of 100 people my age in Bulgaria. And you?`,
  });
}

/** `rate`: share (0–1) of the labour cost. Only the total: the separate parts would give the pay away. */
export function taxCard(lang: Locale, rate: number | null): ResultCard {
  if (rate === null) return inviteCard(lang, "taxes");
  const bg = lang === "bg", big = whole(rate, lang);
  return card(lang, "taxes", {
    big,
    line: bg ? "от всичко, което работодателят плаща за мен, отиват за данъци и осигуровки" : "of everything my employer pays for me goes to taxes and contributions",
    visual: cut(bg ? "данъци и осигуровки" : "taxes and contributions", bg ? "остава за мен" : "left for me", rate, lang),
    text: bg ? `От това, което работодателят плаща за мен, ${big} отиват за данъци и осигуровки. А при вас?` : `Of what my employer pays for me, ${big} goes to taxes and contributions. And for you?`,
  });
}

/** The same for everyone: above the cap the exact share would give the pay away. */
export function salaryCard(lang: Locale, rules: Payroll): ResultCard {
  const bg = lang === "bg", share = net(rules.cap, rules) / rules.cap, big = `${fmt(share * 100, lang, 1)}%`, cap = `€${fmt(rules.cap, lang)}`;
  return card(lang, "net-salary", {
    big,
    line: bg ? `от брутната заплата остават чисто (нето). При заплата над ${cap} остава по-голяма част.` : `of gross pay is left to take home. Above ${cap} a month the share is larger.`,
    visual: {
      kind: "split",
      parts: [
        { label: bg ? "чисто (нето)" : "take-home", share, text: big },
        { label: bg ? "осигуровки и данък" : "contributions and tax", share: 1 - share, text: `${fmt(100 - Math.round(share * 1000) / 10, lang, 1)}%` },
      ],
    },
    text: bg ? `${big} от брутната заплата остават чисто (нето). А колко остава от вашата?` : `${big} of gross pay is left to take home in Bulgaria. How much of yours?`,
  });
}

/** `real`, `prices`, `pay`: changes in % since the month `from`. */
export function raiseCard(lang: Locale, r: { real: number; prices: number; pay: number; from: string } | null): ResultCard {
  if (!r) return inviteCard(lang, "raise");
  const bg = lang === "bg", big = change(r.real, lang), since = periodWords(r.from, lang), more = r.real > 0;
  const level = Math.abs(r.real) < 0.5;
  return card(lang, "raise", {
    big,
    tone: tone(r.real),
    line: level
      ? bg ? `Заплатата ми върви наравно с цените. Сравнението е с ${since}` : `My pay has kept level with prices since ${since}.`
      : bg ? `Толкова ${more ? "повече" : "по-малко"} мога да купя със заплатата си в сравнение с ${since}` : `That is how much ${more ? "more" : "less"} my pay buys than in ${since}.`,
    visual: {
      kind: "bars",
      rows: [
        { label: bg ? "тогава" : "back then", value: 100, text: "" },
        { label: bg ? "цените сега" : "prices now", value: 100 + r.prices, text: change(r.prices, lang) },
        { label: bg ? "заплатата ми сега" : "my pay now", value: 100 + r.pay, text: change(r.pay, lang), main: true },
      ],
    },
    text: level
      ? bg ? `От ${since} насам заплатата ми върви наравно с цените. А вашата?` : `Since ${since} my pay has kept level with prices. And yours?`
      : bg ? `Със заплатата си купувам с ${change(Math.abs(r.real), lang).slice(1)} ${more ? "повече" : "по-малко"} в сравнение с ${since} А вие?` : `My pay buys ${change(Math.abs(r.real), lang).slice(1)} ${more ? "more" : "less"} than in ${since}. And yours?`,
  });
}

/** `own`: false while the average basket is on screen. */
export function inflationCard(lang: Locale, { mine, average, years, own }: { mine: number; average: number; years: number; own: boolean }): ResultCard {
  const bg = lang === "bg", big = change(mine, lang), up = mine >= 0;
  const span = bg ? `${years} ${years === 1 ? "година" : "години"}` : years === 1 ? "a year" : `${years} years`;
  const moved = bg ? (up ? "поскъпнаха" : "поевтиняха") : up ? "dearer" : "cheaper";
  const rows = [{ label: bg ? "средното домакинство" : "average household", value: average, text: change(average, lang), main: !own }];
  if (own) rows.unshift({ label: bg ? "моите покупки" : "my shopping", value: mine, text: big, main: true });
  return card(lang, "inflation", {
    big,
    tone: tone(-mine),
    line: own
      ? bg ? `Толкова ${moved} моите покупки за ${span}` : `That is how much ${moved} my shopping got in ${span}`
      : bg ? `Толкова ${moved} покупките на средното домакинство за ${span}. А вашите?` : `That is how much ${moved} the average household's shopping got in ${span}. And yours?`,
    visual: own ? { kind: "bars", rows } : undefined,
    text: own
      ? bg ? `Моята инфлация за ${span} е ${big}, а средната е ${change(average, lang)}. А вашата?` : `My own inflation over ${span} is ${big}, against ${change(average, lang)} on average. And yours?`
      : bg ? `Инфлацията за ${span} е ${big} за средното домакинство. А вашата?` : `Inflation over ${span} is ${big} for the average household. And yours?`,
  });
}

/** `real`: change in % of what the money buys, for each place, since January of `year`. */
export function savingsCard(lang: Locale, { place, real, year }: { place: "cash" | "account" | "deposit"; real: Record<"cash" | "account" | "deposit", number>; year: string }): ResultCard {
  const bg = lang === "bg", v = real[place], big = change(v, lang), since = periodWords(`${year}-01`, lang), less = v < 0;
  const names = bg ? { cash: "вкъщи, в брой", account: "по сметка без срок", deposit: "на едногодишни депозити" } : { cash: "at home, in cash", account: "in an instant-access account", deposit: "in one-year deposits" };
  const size = change(Math.abs(v), lang).replace("+", ""), kept = names[place].replace(",", "");
  return card(lang, "savings", {
    big,
    tone: tone(v),
    line: bg ? `Толкова ${less ? "по-малко" : "повече"} купуват днес парите, стояли ${kept} от ${since} насам` : `That is how much ${less ? "less" : "more"} money kept ${kept} since ${since} buys today`,
    visual: { kind: "bars", rows: [{ label: since, value: 100, text: "" }, ...(["cash", "account", "deposit"] as const).map((p) => ({ label: names[p], value: 100 + real[p], text: change(real[p], lang), main: p === place }))] },
    text: bg ? `Парите, стояли ${kept} от ${since} насам, днес купуват с ${size} ${less ? "по-малко" : "повече"}. А вашите?` : `Money kept ${kept} since ${since} buys ${size} ${less ? "less" : "more"} today. And yours?`,
  });
}

/** `years`: price of the home in years of the household's income; `loan`: share (0–1) of the price paid with the loan. */
export function homeCard(lang: Locale, r: { years: number; loan: number } | null): ResultCard {
  if (!r) return inviteCard(lang, "home");
  const bg = lang === "bg", y = fmt(r.years, lang, r.years >= 100 ? 0 : 1);
  return card(lang, "home", {
    big: bg ? `${y} години` : `${y} years`,
    line: bg ? "доход на дома ми струва най-скъпото жилище, за което правилата допускат кредит" : "of my household's income: the price of the dearest home the loan rules allow me",
    visual: cut(bg ? "кредит" : "loan", bg ? "собствени пари" : "own money", r.loan, lang),
    text: bg ? `Най-скъпото жилище, което мога да си позволя с кредит, струва колкото ${y} години доход на дома ми. А вашето?` : `The dearest home I can afford with a loan costs ${y} years of my household's income. And yours?`,
  });
}

/**
 * `age`: full years at retirement, "now" when already entitled. Months are left out, since for women they
 * point to the birth year. `after`: years of life left at that age for women and men together.
 */
export function retireCard(lang: Locale, r: { age: number; after: number } | "now" | null): ResultCard {
  if (!r) return inviteCard(lang, "retirement");
  const bg = lang === "bg";
  if (r === "now") return card(lang, "retirement", { big: bg ? "Вече мога" : "I already can", line: bg ? "Имам право на пенсия. А вие?" : "I am entitled to a pension. And you?", text: bg ? "Вече имам право на пенсия. А вие кога?" : "I can already retire. When can you?" });
  const after = fmt(r.after, lang);
  return card(lang, "retirement", {
    big: bg ? `На ${r.age} години` : `At ${r.age}`,
    line: bg ? "мога да се пенсионирам най-рано" : "is the earliest I can retire",
    visual: { kind: "split", parts: [{ label: bg ? "преди пенсията" : "before retirement", share: r.age / (r.age + r.after), text: bg ? `${r.age} г.` : `${r.age} yrs` }, { label: bg ? "след нея, средно" : "after it, on average", share: r.after / (r.age + r.after), text: bg ? `${after} г.` : `${after} yrs` }] },
    text: bg ? `Най-рано мога да се пенсионирам на ${r.age} години. А вие?` : `The earliest I can retire is at ${r.age}. And you?`,
  });
}

/** `younger`: share (0–1) of the population. The birth year itself is not shown. */
export function generationCard(lang: Locale, younger: number): ResultCard {
  const bg = lang === "bg", below = Math.max(1, Math.min(99, Math.round(younger * 100))), big = `${below}%`;
  return card(lang, "generation", {
    big,
    line: bg ? "от хората в България са по-млади от мен" : "of people in Bulgaria are younger than me",
    visual: { kind: "people", below },
    text: bg ? `${big} от хората в България са по-млади от мен. А от вас?` : `${big} of people in Bulgaria are younger than me. And than you?`,
  });
}

export function districtCard(lang: Locale, { code, name, metric, at, n }: { code: string; name: string; metric: string; at: number; n: number }): ResultCard {
  const bg = lang === "bg";
  return card(lang, "district", {
    over: name,
    big: bg ? `${ordinal(at)} място` : `${at} of ${n}`,
    line: bg ? `от ${n} области по ${metric}` : `districts on ${metric}`,
    visual: { kind: "places", n, at },
    text: bg ? `${name} е на ${ordinal(at)} място от ${n} области по ${metric}. А вашата област?` : `${name} is ${at} of ${n} districts on ${metric}. And yours?`,
    hash: districtHash(code),
  });
}

export type MoneyState = { amount: number; lev: boolean; from: string; to: string };
/** Here the sum is the point of the question and nobody's own pay or savings, so it is shown. `ratio`: prices in `to` over `from`. */
export function moneyCard(lang: Locale, s: MoneyState, ratio: number): ResultCard {
  const bg = lang === "bg", from = periodWords(s.from, lang), to = periodWords(s.to, lang), pct = change((ratio - 1) * 100, lang);
  const digits = (v: number) => fmt(v, lang, Number.isInteger(v) ? 0 : 2);
  const was = s.lev ? (bg ? `${digits(s.amount)} лв.` : `${digits(s.amount)} lev`) : `€${digits(s.amount)}`;
  const now = (s.lev ? s.amount / LEV : s.amount) * ratio, big = `€${fmt(now, lang, now < 100 ? 2 : 0)}`;
  return card(lang, "money-then", {
    over: bg ? `${was} през ${from} са купували колкото` : `${was} in ${from} bought as much as`,
    big,
    line: bg ? `през ${to}` : `in ${to}`,
    visual: { kind: "bars", rows: [{ label: bg ? `цените през ${from}` : `prices in ${from}`, value: 1, text: "" }, { label: bg ? `през ${to}` : `in ${to}`, value: ratio, text: pct, main: true }] },
    text: bg ? `${was} през ${from} са купували колкото ${big} през ${to}` : `${was} in ${from} bought as much as ${big} in ${to}.`,
    hash: moneyHash(s),
  });
}

/* Links that reopen a result. The state stays after "#", so it never reaches the server. Anything unexpected is ignored. */

const params = (hash: string) => new URLSearchParams(hash.replace(/^#/, ""));
export const districtHash = (code: string) => `d=${code}`;
export function readDistrict(hash: string, codes: string[]): string | null {
  const d = params(hash).get("d");
  return d !== null && codes.includes(d) ? d : null;
}

export const moneyHash = (s: MoneyState) => `a=${s.amount}&c=${s.lev ? "lev" : "eur"}&f=${s.from}&t=${s.to}`;
/** `months`: every month with a price, oldest first. */
export function readMoney(hash: string, months: string[]): MoneyState | null {
  const p = params(hash), a = p.get("a") ?? "", c = p.get("c"), from = p.get("f") ?? "", to = p.get("t") ?? "";
  if (!/^\d{1,12}(\.\d{1,6})?$/.test(a) || !(Number(a) > 0)) return null;
  if (c !== "lev" && c !== "eur") return null;
  if (!months.includes(from) || !months.includes(to) || from >= to) return null;
  // no lev since the euro came in
  if (c === "lev" && from >= "2026-01") return null;
  return { amount: Number(a), lev: c === "lev", from, to };
}
