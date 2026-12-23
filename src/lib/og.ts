// What each page's share image says: a heading, and its main figure where there is one.
import { headline } from "./cards";
import { cityBySlug, cityChange } from "./cities";
import { changeText } from "@/components/SeriesPanel";
import { districtBySlug, districtName, districtPay } from "./districts";
import { getTable } from "./data";
import { fmt, fmtPct } from "./format";
import type { Locale } from "./i18n";
import { capChange } from "./caps";
import { gdpYears, minWagesEurope } from "./economy";
import { sectorPay } from "./sectors";
import { minWageNext, minWageNow } from "./minwage";
import { toolBySlug, wagesEurope } from "./tools";
import { topicBySlug } from "./topics";

export type ShareCard = { title: string; big?: string; label?: string };
/** File name of a page's image: "bg-regions-ruse.png". */
export const shareImage = (lang: Locale, path: string) => `${lang}-${path.replaceAll("/", "-") || "home"}.png`;

export function shareCard(lang: Locale, path: string): ShareCard {
  const bg = lang === "bg", [head, sub] = path.split("/"), eur = (v: number) => `€${fmt(v, lang)}`;
  if (head === "tools") return { title: sub ? toolBySlug(sub)!.title[lang] : bg ? "Къде сте вие?" : "Where do you stand?" };
  if (head === "methodology") return { title: bg ? "Откъде са числата и как се правят прогнозите" : "Where the numbers come from and how forecasts are made" };
  if (head === "terms") return { title: bg ? "Условия за ползване" : "Terms of use" };
  if (head === "minimum-wage") {
    const n = minWageNext(), w = n ?? minWageNow(), y = w.from.slice(0, 4);
    return { title: bg ? "Минимална заплата" : "Minimum wage in Bulgaria", big: eur(w.gross), label: bg ? `бруто на месец през ${y} г.` : `gross a month in ${y}` };
  }
  if (head === "insurance-cap") {
    const { main } = capChange(), y = main.from.slice(0, 4);
    return { title: bg ? "Максимален осигурителен доход" : "Social security cap in Bulgaria", big: eur(main.value), label: bg ? `на месец през ${y} г.` : `a month in ${y}` };
  }
  if (head === "wages-sectors") {
    const { rows } = sectorPay(lang);
    return { title: bg ? "Къде се плаща най-добре?" : "Which sectors pay best in Bulgaria?", big: `${eur(rows.at(-1)!.pay)} – ${eur(rows[0].pay)}`, label: bg ? "средна брутна заплата, от последния до първия сектор" : "average gross pay, from the lowest to the highest sector" };
  }
  if (head === "gdp") {
    const n = gdpYears()[0];
    return { title: bg ? "Колко е БВП на България?" : "What is Bulgaria's GDP?", big: `€${fmt(n.total / 1000, lang, 1)} ${bg ? "млрд." : "bn"}`, label: bg ? `за ${n.year} г.` : `in ${n.year}` };
  }
  if (head === "minimum-wage-europe") {
    const all = minWagesEurope().rows;
    return { title: bg ? "Минималните заплати в Европа" : "Minimum wages in Europe", big: `${eur(all.at(-1)!.v)} – ${eur(all[0].v)}`, label: bg ? "бруто на месец, от най-ниската до най-високата" : "gross a month, from the lowest to the highest" };
  }
  if (head === "wages-europe") {
    const all = wagesEurope().rows, top = all[0], home = all.find((r) => r.code === "BG")!;
    return { title: bg ? "Средните заплати в Европа" : "Average pay across Europe", big: `${eur(home.gross)} – ${eur(top.gross)}`, label: bg ? "бруто на месец, от България до първата в списъка" : "gross a month, from Bulgaria to the top of the list" };
  }
  if (head === "regions" && sub) {
    const d = districtBySlug(sub)!;
    return { title: districtName(d.code, lang), big: eur(districtPay(d.code).value), label: bg ? "средна брутна заплата на месец" : "average gross pay a month" };
  }
  if (head === "housing" && sub) {
    const c = cityBySlug(sub)!;
    return { title: bg ? `Цени на имотите ${c.in.bg}` : `House prices ${c.in.en}`, big: fmtPct(cityChange(sub, 1)!, lang), label: bg ? "за една година" : "in a year" };
  }
  if (head === "population" && sub) return { title: bg ? "Население по общини" : "Population by municipality", big: String(getTable("pop-municipality")!.rows.length), label: bg ? "общини, подредени по брой жители" : "municipalities, ranked by size" };
  const t = topicBySlug(head);
  if (!t) return { title: bg ? "България в числа. Къде сте вие?" : "Bulgaria in numbers. Where are you?" };
  const { s, obs, show } = headline(t, lang), label = t.headline.label[lang];
  const c = t.headline.mode === "change" ? changeText({ ...s, observations: obs }, 1, lang) : null;
  return { title: t.question[lang], big: c ? c.text : show(obs.at(-1)!.value), label: c ? `${label}, ${bg ? "за една година" : "in a year"}` : label };
}
