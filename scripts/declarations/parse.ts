// Reads a declaration of property and interests, as published by the public register (register.accbg.bg).

import { estateValue, inMetres, share, vehicleValue } from "./value";

const LEV = 1.95583;
/** euro for one unit, 31 December 2025 (ECB reference rates, rounded) */
const RATES: Record<string, number> = { EUR: 1, ЕВРО: 1, BGN: 1 / LEV, ЛВ: 1 / LEV, "ЛВ.": 1 / LEV, ЛЕВА: 1 / LEV, USD: 0.851, GBP: 1.146, CHF: 1.074 };

const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&apos;/g, "'").replace(/&amp;/g, "&").trim();
const tag = (xml: string, name: string) => decode(new RegExp(`<${name}>([^<]*)</${name}>`).exec(xml)?.[1] ?? "");
const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\s-]/gu, " ").split(/\s+/).filter(Boolean);

/** "1 032 931", "10.100", "3068,12": the number at the start of a cell. Bank account numbers typed there by mistake are not amounts. */
export function amount(cell: string): number | null {
  if (/[A-Z]{2}\d{2}\s?[A-Z]{4}/.test(cell)) return null;
  const run = /\d[\d\s.,']*/.exec(cell)?.[0].replace(/[\s']/g, "").replace(/,/g, ".").replace(/\.+$/, "");
  if (!run) return null;
  const g = run.split(".").filter(Boolean);
  if (g.length === 1) return Number(g[0]);
  const thousands = g[0] !== "0" && g[0].length <= 3 && g.slice(1).every((x) => x.length === 3);
  return Number(thousands ? g.join("") : `${g.slice(0, -1).join("")}.${g.at(-1)}`);
}

/** Letters to change, add or drop to turn one text into the other. */
function slips(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
/** Whether a cell names the official. Up to two typing slips pass; a wife, child or parent differs by more. Notes may follow the name. */
export function sameName(cell: string, name: string): boolean {
  const a = words(cell), b = words(name), whole = b.join("");
  return a.join("").startsWith(whole) || slips(a.slice(0, b.length).join(""), whole) <= 2 || (a.length === 2 && a[0] === b[0] && a[1] === b.at(-1));
}

/** Who a row belongs to: the official's part of it, and how many people are named together. "Иван и Мария Стоеви" is two people. */
export function owners(cell: string, name: string): { mine: boolean; people: number } {
  const parts = cell.split(/\s+и\s+|[,;&+]/).map((p) => p.trim()).filter((p) => /^[А-Яа-я-]{2,}/.test(p) && !/^(съпруг|дете|деца|други)/i.test(p));
  if (parts.length < 2) return { mine: sameName(cell, name), people: 1 };
  const first = words(name)[0];
  return { mine: parts.some((p) => sameName(p, name) || (words(p).length === 1 && words(p)[0] === first)), people: parts.length };
}

/** € of each kind. Property is valued at today's prices, the rest as filed. */
export type Holdings = { home: number; money: number; other: number; debts: number };
/** Something that stays owned until it is declared as sold. */
type Thing = { table: string; /** tells the same thing apart from others, from one filing to the next */ key: string; what: string; whole: number; /** the official's part */ mine: number; /** the household's part */ ours: number; /** a married couple's joint property */ couple?: boolean; /** year a vehicle was bought */ bought?: number };
export type Filing = {
  name: string; date: string; type: string;
  /** cash, accounts, loans given and debts: filed in full every year */
  own: Holdings; family: Holdings; twice: boolean;
  /** property, vehicles, shares and companies: in full on taking or leaving office, only what changed in the yearly filing */
  things: Thing[];
  /** until 2017 the yearly filing listed everything too */
  whole: boolean;
  /** keys of what was sold or given away */
  gone: string[];
};
export type Declared = Omit<Filing, "things" | "gone" | "whole"> & { /** how many years back the last full filing is; null when none was found */ since: string | null; companies: number; lines: { table: string; what: string; whole: number; part: number }[] };

const none = (): Holdings => ({ home: 0, money: 0, other: 0, debts: 0 });
const SUMS: Record<string, keyof Holdings> = { "4": "money", "5": "money", "6": "other", "7": "debts", "8": "money" };
const THINGS = ["1", "1.1", "3", "3.1", "3.2", "3.3", "9", "10"];
const SOLD: Record<string, string> = { "2": "1", "3.5": "3", "11": "10" };
/** The forms up to 2017 number the tables differently. Their money is long out of date, so it is skipped. */
const OLD: Record<string, string> = { "1": "1", "1.1": "1.1", "2": "2", "3": "3", "3.1": "3.1", "4": "3.2", "5": "3.5", "10": "9", "11": "10", "12": "11" };
/** People file the limit of a card or an overdraft, not what they owe on it. */
const LIMIT = /карт|овърдр|overdr|лимит/i;
const short = (s: string, n = 1) => words(s).slice(0, n).join(" ");

/** One filing as it stands. null for the declaration of interests, which carries no property. */
export function parseFiling(xml: string): Filing | null {
  const version = tag(xml, "ExportVersion");
  // the forms up to 2017 name no version
  if (version !== "C1" && (version || !xml.includes('<Table Num="1"'))) return null;
  const name = tag(/<Personal>[\s\S]*?<\/Personal>/.exec(xml)?.[0] ?? "", "Name");
  // the date the register received it: the one typed by hand is sometimes last year's
  const d = /(\d{1,2})\.(\d{1,2})\.(20\d\d)/.exec(tag(xml, "EntryDate")) ?? /(\d{1,2})\.(\d{1,2})\.(20\d\d)/.exec(tag(xml, "DeclarationDate"));
  const own = none(), family = none(), things: Thing[] = [], gone: string[] = [];
  const mine: Record<string, number[]> = { 4: [], 5: [], 8: [] };
  for (const [, printed, body] of xml.matchAll(/<Table Num="([\d.]+)"[^>]*>([\s\S]*?)<\/Table>/g)) {
    const num = version ? printed : (OLD[printed] ?? "");
    if (!(num in SUMS || THINGS.includes(num) || num in SOLD) || !body.includes("</Row>")) continue;
    const head = [...body.slice(0, body.indexOf("</Row>")).matchAll(/Description="([^"]*)"/g)].map((m) => m[1].replace(/\s+/g, " "));
    const at = (start: string) => {
      const i = head.findIndex((h) => h.startsWith(start));
      if (i < 0) throw new Error(`${name}: no column "${start}" in table ${num}`);
      return i;
    };
    const lev = (start: string) => (/лв|лева/.test(head[at(start)]) ? LEV : 1);
    const rows = [...body.matchAll(/<Row[\s\S]*?<\/Row>/g)].map(([row]) => [...row.matchAll(/<Cell[^>]*?(?:\/>|>([^<]*)<\/Cell>)/g)].map((m) => decode(m[1] ?? "")));
    const metres = num === "1.1" && inMetres(rows.map((r) => r[at("Площ")] ?? ""));
    for (const cells of rows) {
      const get = (start: string) => cells[at(start)] ?? "";
      const o = owners(get("Име"), name), who = short(get("Име"));
      if (num in SUMS) {
        const kind = SUMS[num];
        if (!get("Размер") || (num === "7" && LIMIT.test(get("Вид на задължението")))) continue;
        const rate = RATES[get("Вид на валутата").toUpperCase()], typed = amount(get("Размер"));
        const euro = rate && typed !== null ? typed * rate : (amount(get("Равностойност")) ?? 0) / lev("Равностойност");
        family[kind] += euro;
        if (o.mine) own[kind] += euro / o.people;
        if (o.mine && mine[num]) mine[num].push(euro);
        continue;
      }
      const base = SOLD[num] ?? num, home = base.startsWith("1") && base !== "10", vehicle = base.startsWith("3");
      const what = home ? get("Вид на имота") : vehicle ? `${get("Вид на")} ${get("Марка")}` : base === "9" ? `${get("Вид на")} ${get("Емитент")}` : get("Наименование");
      if (!what.trim()) continue;
      const area = home ? Math.round(amount(get("Площ")) ?? 0) || Math.round(amount(get("Разгъната")) ?? 0) : 0;
      const key = [home ? "home" : vehicle ? "car" : base, home ? `${short(get("Община"), 3)} ${area}` : vehicle ? short(get("Марка")) : short(base === "9" ? get("Емитент") : what, 4), who].join("|");
      if (num in SOLD) {
        gone.push(key);
        continue;
      }
      let whole: number, part = 1;
      const price = (start: string) => (amount(get(start)) ?? 0) / lev(start);
      if (home) whole = estateValue({ kind: what, place: get("Местонахождение"), municipality: get("Община"), area: get("Площ"), built: get("Разгъната"), paid: price("Цена"), farm: num === "1.1", metres });
      else if (vehicle) whole = price("Цена");
      // the forms before the euro ask for this one without naming a currency
      else whole = num === "9" ? price("Цена") : (amount(get("Стойност")) ?? 0) / (/придобиване \/(лева|лв)/.test(xml) ? LEV : 1);
      if (home || vehicle) part = share(get("Идеална част"));
      const couple = (home || vehicle) && /сио|съпружеска/i.test(cells.join(" "));
      // named together, or a married couple's joint property: an equal part each
      const each = o.people > 1 ? Math.min(part, 1 / o.people) : couple ? Math.min(part, 0.5) : part;
      const ours = o.people > 1 ? Math.min(1, each * o.people) : couple ? 1 : part;
      things.push({ table: num, key, what: home ? `${what}, ${get("Местонахождение")}, ${get("Община")}, ${get("Площ")}/${get("Разгъната")}, ${get("Идеална част")}, ${get("Цена")}` : what, whole, mine: o.mine || couple ? each : 0, ours, ...(couple && { couple }), ...(vehicle && { bought: Number(/(19|20)\d\d/.exec(get("Година"))?.[0] ?? 0) }) });
    }
  }
  // joint property is sometimes filed once under each spouse: then each row is that spouse's half
  const twin = (t: Thing) => things.some((x) => x !== t && x.key !== t.key && x.key.split("|").slice(0, 2).join() === t.key.split("|").slice(0, 2).join() && x.what === t.what);
  for (const t of things.filter((x) => x.couple)) if (twin(t)) Object.assign(t, { ours: 0.5, mine: t.key.endsWith(`|${short(name)}`) ? 0.5 : 0 });
  return { name, date: d ? `${d[3]}-${d[2].padStart(2, "0")}-${d[1].padStart(2, "0")}` : "", type: tag(xml, "DeclarationType"), own, family, twice: mine[4].some((v) => v >= 1000 && v % 1000 !== 0 && mine[5].includes(v)), things, gone, whole: !version };
}

/** Whether a filing lists everything the person owns, so that older ones are not needed. */
export const isFull = (f: Filing) => (f.whole || f.type !== "Annualy") && f.things.length > 0;

/** What a person owns today: the last full filing, with later purchases added and sales taken out. Oldest filing first. */
export function combine(filings: Filing[]): Declared {
  const last = filings.at(-1)!, from = Math.max(0, filings.findLastIndex(isFull));
  let held: Thing[] = [];
  for (const [i, f] of filings.slice(from).entries()) {
    // a yearly filing covers the year before, which a full one from the same year already includes
    if (i > 0 && isFull(filings[from]) && f.date.slice(0, 4) <= filings[from].date.slice(0, 4)) continue;
    for (const k of f.gone) {
      const i = held.findIndex((t) => t.key === k);
      if (i >= 0) held.splice(i, 1);
    }
    // some repeat the whole list every year: the newer row replaces the older one
    const old = [...held];
    held = [...f.things];
    for (const t of f.things) {
      const i = old.findIndex((x) => x.key === t.key);
      if (i >= 0) old.splice(i, 1);
    }
    held = [...old, ...held];
  }
  const own = { ...last.own }, family = { ...last.family }, now = Number(last.date.slice(0, 4)), lines: Declared["lines"] = [];
  for (const t of held) {
    const kind = t.table.startsWith("1") && t.table !== "10" ? "home" : "other";
    const whole = t.bought === undefined ? t.whole : vehicleValue(t.whole, t.bought, now);
    own[kind] += whole * t.mine;
    family[kind] += whole * t.ours;
    lines.push({ table: t.table, what: t.what, whole: Math.round(whole), part: t.mine });
  }
  const round = (h: Holdings): Holdings => ({ home: Math.round(h.home / 1000) * 1000, money: Math.round(h.money), other: Math.round(h.other), debts: Math.round(h.debts) });
  return { name: last.name, date: last.date, type: last.type, own: round(own), family: round(family), twice: last.twice, since: isFull(filings[from]) ? filings[from].date : null, companies: new Set(held.filter((t) => t.table === "10" && t.mine).map((t) => t.key)).size, lines };
}
