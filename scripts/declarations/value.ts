// What declared property is worth today. Declarations give the price paid, often decades ago and often as 0,
// but nearly always the area, the place and the share owned.
import { readFileSync } from "node:fs";
import { amount } from "./parse";

const json = (f: string) => JSON.parse(readFileSync(`data/${f}`, "utf8"));
const towns: Record<string, number> = json("home-prices.json").towns;
type Municipality = { parent: string; name: { bg: string } };
const municipalities: Municipality[] = json("tables/pop-municipality.json").rows;
const lastValue = (id: string): number => json(`series/${id}.json`).observations.at(-1).value;
/** € per decare (1000 m²) */
const FIELD = lastValue("agri-land-price") / 10, PASTURE = lastValue("agri-pasture-price") / 10;

const key = (s: string) => s.toLowerCase().replace(/^(гр|общ|община)\.?\s+/, "").replace(/[^а-я]+/g, " ").trim();
const known = new Map(Object.entries(towns).map(([k, v]) => [key(k), v]));
/** The dearest town we have a price for in each district, which is the district centre nearly everywhere. */
const centre = new Map<string, number>();
for (const m of municipalities) centre.set(m.parent, Math.max(centre.get(m.parent) ?? 0, known.get(key(m.name.bg)) ?? 0));
const district = new Map(municipalities.map((m) => [key(m.name.bg), m.parent]));
/** Flats by the sea and in Bansko cost about as much as in the district centre. */
const RESORTS = ["несебър", "поморие", "созопол", "приморско", "царево", "балчик", "каварна", "банско"];

export const abroad = (municipality: string) => key(municipality) === "чужбина";
/** € per m² of a flat there; null when the municipality is unknown or abroad. */
export function flatPrice(municipality: string, place: string): number | null {
  const m = key(municipality).startsWith("софия") || key(municipality) === "столична" ? "софия" : key(municipality).replace(/^добричка$/, "добрич селска");
  const home = known.get(m) ?? (district.has(m) ? centre.get(district.get(m)!)! * (RESORTS.includes(m) ? 1 : 0.5) : undefined);
  return home ? home * (/^\s*(с|село|в\.? ?з)[.\s]/i.test(place) ? 0.5 : 1) : null;
}

/** The share owned as a fraction: "1/2", "50%", "0,25", "1/3 от 1/4". A married couple's joint property ("СИО") is half each. Anything unreadable counts as the whole. */
export function share(cell: string): number {
  const s = cell.toLowerCase().replace(/(\d),(\d)/g, "$1.$2").replace(/\s*[/\\]\s*/g, "/");
  const f = [...s.matchAll(/([\d.]+)\/([\d.]+)/g)].map((m) => Number(m[1]) / Number(m[2])).filter((x) => x > 0 && x <= 1);
  if (f.length) return /от\s*[\d.]+\/[\d.]+/.test(s) ? f.reduce((a, b) => a * b) : f[0];
  if (/сио|съпружеска|половин|една втора/.test(s)) return 0.5;
  const n = Number(/^[\d.]+/.exec(s.trim())?.[0]);
  if (!(n > 0)) return 1;
  if (s.includes("%")) return Math.min(1, n / 100);
  return n <= 1 ? n : n === 50 || n === 25 ? n / 100 : 1;
}

const plain = (cell: string) => Number(/\d+([.,]\d+)?/.exec(cell.replace(/\s/g, ""))?.[0].replace(",", ".") ?? 0);
/** Farm land is filed in decares, but some write square metres: a number past a thousand gives them away, and then their other long ones too. */
export const inMetres = (cells: string[]) => cells.some((c) => plain(c) >= 1000);
export function decares(cell: string, metres = false): number {
  const n = plain(cell);
  return n >= (metres ? 100 : 1000) ? n / 1000 : n;
}

/** Building land costs about a twentieth of a flat's price per m²; past two decares, a fifth of that. */
const plot = (m2: number, flat: number) => (Math.min(m2, 2000) + Math.max(0, m2 - 2000) * 0.2) * flat * 0.05;

export type Estate = { kind: string; place: string; municipality: string; area: string; built: string; paid: number; farm: boolean; /** this person files farm land in m² */ metres?: boolean };
/** Today's value of the whole property in €, never less than what was paid for it. */
export function estateValue(e: Estate): number {
  const kind = e.kind.toLowerCase(), has = (r: RegExp) => r.test(kind);
  if (has(/ползване|преминаване|сервитут/) && !has(/строеж/)) return 0;
  if (e.farm) {
    const wild = has(/гор|пасищ|мера|ливад|нелесо|изостав/);
    return Math.max(e.paid, decares(e.area, e.metres) * (wild ? PASTURE : FIELD));
  }
  const flat = flatPrice(e.municipality, e.place);
  if (flat === null) return e.paid;
  const area = amount(e.area) ?? 0, built = amount(e.built) ?? 0;
  // for a flat the larger of the two figures is sometimes the plot under the building
  const inside = built && area > built * 1.5 ? built : area || built;
  let worth: number;
  if (has(/^\s*(подзем\S*\s+)?(гараж|парк|част от парк)|^право на строеж.{0,4}(парк|гараж)/)) worth = Math.min(inside || 15, 60) * flat * 0.4;
  else if (has(/строеж/)) worth = inside * flat * 0.4;
  else if (has(/^\s*(мазе|таван|изб|склад|навес|стопан|селско|произв|сграда за|помощно)/)) worth = inside * flat * 0.3;
  else if (has(/ап[а-я]*т[а-я]*м|жилище\b|ателие|стая|студио|мезонет|магазин|офис|кабинет|кантора|ресторант|търговск|етаж(?!.*(двор|вила|къща))/)) worth = inside * flat;
  else if (has(/къща|вила|сграда|етаж|хотел/)) worth = (built || Math.min(area, 100)) * flat * 0.7 + (built && area !== built ? plot(area, flat) : 0);
  else worth = plot(area || built, flat);
  // a price ten times the going rate is a slip of the pen
  return worth && e.paid > worth * 10 ? worth : Math.max(worth, e.paid);
}

/** A car loses about 15% of its price a year. */
export const vehicleValue = (paid: number, bought: number, now: number) => paid * 0.85 ** Math.max(0, bought ? now - bought : 10);
