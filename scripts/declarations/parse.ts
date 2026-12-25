// Reads a declaration of property and interests, as published by the public register (register.accbg.bg).

/** Money tables of the declaration: cash, bank accounts, investment and pension funds with crypto. */
const MONEY = ["4", "5", "8"];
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

export type Declared = { name: string; date: string; type: string; /** € in the official's own name */ own: number; /** € of the whole household */ family: number; /** the same sum is filed both as cash and as a bank balance; both are counted */ twice: boolean };

/** null for the declaration of interests, which carries no property. */
export function parseDeclaration(xml: string): Declared | null {
  if (tag(xml, "ExportVersion") !== "C1") return null;
  const name = tag(/<Personal>[\s\S]*?<\/Personal>/.exec(xml)?.[0] ?? "", "Name");
  // the date the register received it: the one typed by hand is sometimes last year's
  const d = /(\d{1,2})\.(\d{1,2})\.(20\d\d)/.exec(tag(xml, "EntryDate")) ?? /(\d{1,2})\.(\d{1,2})\.(20\d\d)/.exec(tag(xml, "DeclarationDate"));
  let own = 0, family = 0;
  const mine: Record<string, number[]> = { 4: [], 5: [], 8: [] };
  for (const [, num, body] of xml.matchAll(/<Table Num="([\d.]+)"[^>]*>([\s\S]*?)<\/Table>/g)) {
    if (!MONEY.includes(num)) continue;
    const head = [...body.slice(0, body.indexOf("</Row>")).matchAll(/Description="([^"]*)"/g)].map((m) => m[1]);
    const at = (start: string) => head.findIndex((h) => h.startsWith(start));
    const [sum, cur, worth, who] = [at("Размер"), at("Вид на валутата"), at("Равностойност"), at("Име")];
    if (Math.min(sum, cur, worth, who) < 0) throw new Error(`${name}: unexpected columns in table ${num}`);
    for (const [row] of body.matchAll(/<Row[\s\S]*?<\/Row>/g)) {
      const cells = [...row.matchAll(/<Cell[^>]*?(?:\/>|>([^<]*)<\/Cell>)/g)].map((m) => decode(m[1] ?? ""));
      if (!cells[sum]) continue;
      const rate = RATES[cells[cur].toUpperCase()], typed = amount(cells[sum]);
      const equivalent = (amount(cells[worth]) ?? 0) / (head[worth].includes("лв") || head[worth].includes("лева") ? LEV : 1);
      const euro = rate && typed !== null ? typed * rate : equivalent;
      family += euro;
      if (!sameName(cells[who], name)) continue;
      own += euro;
      mine[num].push(euro);
    }
  }
  return { name, date: d ? `${d[3]}-${d[2].padStart(2, "0")}-${d[1].padStart(2, "0")}` : "", type: tag(xml, "DeclarationType"), own: Math.round(own), family: Math.round(family), twice: mine[4].some((v) => v >= 1000 && v % 1000 !== 0 && mine[5].includes(v)) };
}
