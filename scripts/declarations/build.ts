/**
 * Builds data/declarations.json from the public register of declarations.
 * Run by hand once a year, after the register is published in August:
 *   npm run declarations -- 2026
 * People are named only for the few most senior offices and the mayors of district centres; members of
 * parliament, MEPs and the other mayors go in as sorted amounts without names.
 * Property is valued at today's prices (value.ts). Set LINES=1 to print what each named person's figures are made of.
 * Check OFFICES and the printed list before committing: it says who holds each office today.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { combine, isFull, parseFiling, type Declared, type Filing, type Holdings } from "./parse";

const year = process.argv[2] ?? "2026";
const REGISTER = "https://register.accbg.bg/";
const cache = process.env.DECLARATIONS_CACHE ?? join(tmpdir(), "declarations");
mkdirSync(cache, { recursive: true });
/**
 * Yearly filings list only what changed, so older registers are read until a full filing turns up, newest first.
 * Those ending in "y" also hold what is filed on taking and leaving office; 2023y2 and 2019e follow the local elections. Until 2017
 * every filing was a full one.
 */
const EARLIER = ["2025y", "2024y", "2023y2", "2023y", "2022y", "2021y", "2020", "2019e", "2019y", "2018y", "2017", "2016", "2015y"].filter((r) => r.slice(0, 4) < year);

type Role = { bg: string; en: string };
const leader = (bg: string, en: string): Role => ({ bg: `лидер, ${bg}`, en: `leader, ${en}` });
const minister = (bg: string, en: string): Role => ({ bg: `министър, ${bg}`, en: `minister, ${en}` });
/** [group, name as in the register, name in Latin letters, office] as of December 2026 */
const OFFICES: [string, string, string, Role][] = [
  ["top", "Илияна Малинова Йотова", "Iliana Yotova", { bg: "президент", en: "president" }],
  ["top", "Румен Георгиев Радев", "Rumen Radev", { bg: "министър-председател", en: "prime minister" }],
  ["top", "Михаела Милчева Доцова", "Mihaela Dotsova", { bg: "председател на Народното събрание", en: "speaker of parliament" }],
  ["minister", "Гълъб Спасов Донев", "Galab Donev", minister("финанси", "finance")],
  ["minister", "Александър Георгиев Пулев", "Aleksandar Pulev", minister("икономика", "economy")],
  ["minister", "Атанас Ангелов Пеканов", "Atanas Pekanov", { bg: "вицепремиер, европейски средства", en: "deputy prime minister, EU funds" }],
  ["minister", "Иван Петев Демерджиев", "Ivan Demerdzhiev", minister("вътрешни работи", "interior")],
  ["minister", "Димитър Желязков Стоянов", "Dimitar Stoyanov", minister("отбрана", "defence")],
  ["minister", "Велислава Николаева Петрова-Чамова", "Velislava Petrova-Chamova", minister("външни работи", "foreign affairs")],
  ["minister", "Николай Найденов Найденов", "Nikolay Naydenov", minister("правосъдие", "justice")],
  ["minister", "Георги Александров Вълчев", "Georgi Valchev", minister("образование", "education")],
  ["minister", "Катя Георгиева Ивкова", "Katya Ivkova", minister("здравеопазване", "health")],
  ["minister", "Иван Руменов Василев", "Ivan Vasilev", minister("дигитална трансформация", "digital transformation")],
  ["minister", "Иван Димитров Шишков", "Ivan Shishkov", minister("регионално развитие", "regional development")],
  ["minister", "Георги Генчев Пеев", "Georgi Peev", minister("транспорт", "transport")],
  ["minister", "Пламен Николаев Абровски", "Plamen Abrovski", minister("земеделие", "agriculture")],
  ["minister", "Евтим Петров Милошев", "Evtim Miloshev", minister("култура", "culture")],
  ["minister", "Росица Атанасова Карамфилова-Благова", "Rositsa Karamfilova-Blagova", minister("околна среда", "environment")],
  ["minister", "Енчо Ангелов Керязов", "Encho Keryazov", minister("спорт", "sport")],
  ["leader", "Бойко Методиев Борисов", "Boyko Borisov", leader("ГЕРБ", "GERB")],
  ["leader", "Делян Славчев Пеевски", "Delyan Peevski", leader("ДПС", "DPS")],
  ["leader", "Асен Васков Василев", "Asen Vasilev", leader("ПП", "PP")],
  ["leader", "Божидар Пламенов Божанов", "Bozhidar Bozhanov", leader("Да, България", "Yes, Bulgaria")],
  ["leader", "Ивайло Николаев Мирчев", "Ivaylo Mirchev", leader("Да, България", "Yes, Bulgaria")],
  ["leader", "Атанас Петров Атанасов", "Atanas Atanasov", leader("ДСБ", "DSB")],
  ["leader", "Костадин Тодоров Костадинов", "Kostadin Kostadinov", leader("Възраждане", "Vazrazhdane")],
  ["leader", "Станислав Тодоров Трифонов", "Slavi Trifonov", leader("ИТН", "ITN")],
];
const CENTRES: Record<string, string> = { Столична: "Sofia", Благоевград: "Blagoevgrad", Бургас: "Burgas", Варна: "Varna", "Велико Търново": "Veliko Tarnovo", Видин: "Vidin", Враца: "Vratsa", Габрово: "Gabrovo", Добрич: "Dobrich", Кърджали: "Kardzhali", Кюстендил: "Kyustendil", Ловеч: "Lovech", Монтана: "Montana", Пазарджик: "Pazardzhik", Перник: "Pernik", Плевен: "Pleven", Пловдив: "Plovdiv", Разград: "Razgrad", Русе: "Ruse", Силистра: "Silistra", Сливен: "Sliven", Смолян: "Smolyan", "Стара Загора": "Stara Zagora", Търговище: "Targovishte", Хасково: "Haskovo", Шумен: "Shumen", Ямбол: "Yambol" };

async function get(file: string, of = year): Promise<string> {
  // the same filing keeps its name in every register that holds it
  const path = join(cache, file === "list.xml" ? `list-${of}.xml` : file);
  if (!existsSync(path)) {
    const r = await fetch(`${REGISTER}${of}/${file}`, { signal: AbortSignal.timeout(30_000) });
    if (!r.ok) throw new Error(`${file}: ${r.status}`);
    writeFileSync(path, Buffer.from(await r.arrayBuffer()));
  }
  return readFileSync(path, "utf8");
}

const LETTERS: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sht", ъ: "a", ь: "y", ю: "yu", я: "ya" };
/** The official way of writing Bulgarian names in Latin letters. */
const latin = (s: string) => s.replace(/ия(?![а-я])/g, "ia").replace(/[а-яА-Я]/g, (c) => {
  const l = LETTERS[c.toLowerCase()];
  return c === c.toLowerCase() ? l : l[0].toUpperCase() + l.slice(1);
});

type Entry = { category: string; institution: string; name: string; position: string; files: string[] };
const text = (s: string) => s.replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();
function entries(xml: string): Entry[] {
  const out: Entry[] = [];
  for (const [, category, body] of xml.matchAll(/<Category Name="([^"]*)"(?:[^>]*[^/>])?>([\s\S]*?)<\/Category>/g))
    for (const [, institution, people] of body.matchAll(/<Institution Name="([^"]*)"(?:[^>]*[^/>])?>([\s\S]*?)<\/Institution>/g))
      for (const [person] of people.matchAll(/<Person>[\s\S]*?<\/Person>/g))
        for (const [post] of person.matchAll(/<Position>[\s\S]*?<\/Position>/g))
          out.push({ category, institution: text(institution), name: text(/<Name>([^<]*)/.exec(person)![1]).replace(/\d+$/, ""), position: text(/<Name>([^<]*)/.exec(post)![1]), files: [...post.matchAll(/<xmlFile>([^<]+)/g)].map((m) => m[1]) });
  return out;
}

const ORDER = ["Vacate", "Annualy", "Entry"];
type Found = Filing & { file: string };
const byDate = (a: Filing, b: Filing) => a.date.localeCompare(b.date) || ORDER.indexOf(a.type) - ORDER.indexOf(b.type);
async function read(files: string[], of = year): Promise<Found[]> {
  const list = await Promise.all([...new Set(files)].map(async (file) => ({ file, d: parseFiling(await get(file, of).catch(() => "")) })));
  return list.flatMap(({ file, d }) => (d ? [{ ...d, file }] : [])).sort(byDate);
}
/** Every file name starts with an id of the person, the same in every year. */
const person = (file: string) => file.slice(0, 36);
const earlier = new Map<string, Map<string, string[]>>();
async function loadEarlier() {
  for (const y of EARLIER) {
    const files = new Map<string, string[]>();
    for (const [, f] of (await get("list.xml", y)).matchAll(/<xmlFile>([^<]+)/g)) files.set(person(f), [...(files.get(person(f)) ?? []), f]);
    earlier.set(y, files);
  }
}
/** This year's filings and as many older ones as it takes to reach a full one. */
async function history(now: Found[]): Promise<Declared> {
  const all: Filing[] = [...now], ids = new Set(now.map((f) => person(f.file)));
  for (const y of EARLIER) {
    if (all.some(isFull)) break;
    all.unshift(...(await read([...ids].flatMap((id) => earlier.get(y)!.get(id) ?? []), y)));
  }
  return combine(all);
}
/** A few at a time, so as not to press the register's server. */
async function each<T, R>(list: T[], work: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < list.length; i += 6) out.push(...(await Promise.all(list.slice(i, i + 6).map(work))));
  return out;
}

const net = (h: Holdings) => h.home + h.money + h.other - h.debts;
function print(d: Declared) {
  console.log(`\n## ${d.name}`, net(d.own), JSON.stringify(d.own), "family", net(d.family), "since", d.since);
  for (const l of d.lines) if (!["4", "5", "8"].includes(l.table)) console.log("  ", l.table, l.whole, `x${l.part.toFixed(3)}`, l.what);
}

async function main() {
  await loadEarlier();
  const all = entries(await get("list.xml"));
  // the same name can turn up lower down the list, on somebody else
  const senior = all.filter((e) => /^(Президент|Народни представители|Министър-председател|Председателите на политическите)/.test(e.category));
  const mps = all.filter((e) => e.category === "Народни представители");
  const meps = all.filter((e) => e.category.startsWith("Членове на ЕП"));
  const mayors = all.filter((e) => e.category.startsWith("Кметове, и") && e.position === "Кмет");

  /** Amounts of those in office, lowest first: whoever has filed a declaration on leaving is out, unless they came back. */
  async function group(list: Entry[]) {
    const found = (await each(list, (e) => read(e.files))).filter((d) => d.length && d.at(-1)!.type !== "Vacate" && !(d.some((x) => x.type === "Vacate") && !d.some((x) => x.type === "Entry")));
    const last = await each(found, history), up = (v: number[]) => v.sort((a, b) => a - b);
    console.log(`no full filing found: ${last.filter((d) => !d.since).length} of ${last.length}`);
    if (process.env.LINES) for (const d of last.toSorted((a, b) => net(b.own) - net(a.own)).slice(0, 6)) print(d);
    return { all: up(last.map((d) => net(d.own))), money: up(last.map((d) => d.own.money)), partial: last.filter((d) => !d.since).length };
  }

  const people: { group: string; name: { bg: string; en: string }; role: Role; date: string; own: Holdings; family: number; familyMoney: number; since: string | null; companies: number; twice?: true; url: string }[] = [];
  const add = async (group: string, name: string, en: string, role: Role, from: Entry[]) => {
    const now = (await each(from, (e) => read(e.files))).flat().sort(byDate);
    if (!now.length) return console.warn(`no declaration of property: ${name}`);
    const d = await history(now);
    if (process.env.LINES) print(d);
    const w = name.split(" ");
    people.push({ group, name: { bg: `${w[0]} ${w.at(-1)}`, en }, role, date: d.date, own: d.own, family: net(d.family), familyMoney: Math.round(d.family.money), since: d.since, companies: d.companies, ...(d.twice && { twice: true as const }), url: `${REGISTER}${year}/${now.at(-1)!.file}` });
  };
  for (const [g, name, en, role] of OFFICES) await add(g, name, en, role, senior.filter((e) => e.name === name));
  for (const [town, en] of Object.entries(CENTRES)) {
    const e = mayors.filter((m) => m.institution === town || m.institution === `${town} община`);
    if (e.length !== 1) console.warn(`${town}: ${e.length} mayors`, mayors.filter((m) => m.institution.includes(town)).map((m) => m.institution));
    else await add("mayor", e[0].name, latin(`${e[0].name.split(" ")[0]} ${e[0].name.split(" ").at(-1)}`), { bg: `кмет, ${town === "Столична" ? "София" : town}`, en: `mayor, ${en}` }, e);
  }

  const out = { year, source: REGISTER, people, groups: { mp: await group(mps), mayor: await group(mayors), mep: await group(meps) } };
  writeFileSync("data/declarations.json", JSON.stringify(out, null, 1).replace(/\n\s+(-?\d+,?)(?=\n)/g, " $1") + "\n");
  for (const p of people) console.log(p.group.padEnd(9), p.name.bg.padEnd(28), p.role.bg.padEnd(38), p.date, ...[net(p.own), ...Object.values(p.own), p.family].map((v) => String(v).padStart(9)));
  for (const [k, g] of Object.entries(out.groups)) for (const [what, v] of [["all", g.all], ["money", g.money]] as const) console.log(k, what, v.length, "median", v[v.length >> 1], "none", v.filter((x) => x <= 0).length, "top", v.slice(-5));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
