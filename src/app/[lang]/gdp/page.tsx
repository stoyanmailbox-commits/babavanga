import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AnswerPage, Block, Note, Source } from "@/components/AnswerPage";
import { Credit } from "@/components/Credit";
import { Flag } from "@/components/Flag";
import { Grid } from "@/components/Grid";
import { toneText } from "@/components/tone";
import { getSeries } from "@/lib/data";
import { gdpEurope, gdpYears } from "@/lib/economy";
import { EU_AVERAGE, placeName } from "@/lib/europe";
import { fmt, fmtPct, periodWords } from "@/lib/format";
import { ordinal } from "@/lib/format";
import { isLocale } from "@/lib/i18n";
import { gdpSeo, pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/gdp">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? pageMeta(lang, "gdp", gdpSeo(lang)) : {};
}

export default async function Gdp({ params }: PageProps<"/[lang]/gdp">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg", years = gdpYears(), now = years[0], eu = gdpEurope(), quarter = getSeries("gdp-growth")!.observations.at(-1)!;
  const eur = (v: number) => `€${fmt(v, lang)}`, bn = (v: number) => (bg ? `€${fmt(v / 1000, lang, 1)} млрд.` : `€${fmt(v / 1000, lang, 1)} bn`);
  const countries = eu.rows.filter((r) => r.code !== EU_AVERAGE), home = eu.rows.find((r) => r.code === "BG")!, place = countries.indexOf(home) + 1;
  return (
    <AnswerPage
      lang={lang}
      topic="labour"
      path="gdp"
      name={bg ? "БВП на България" : "GDP of Bulgaria"}
      question={bg ? "Колко е БВП на България?" : "What is Bulgaria's GDP?"}
      figures={[
        { big: bn(now.total), label: bg ? `за ${now.year} г.` : `in ${now.year}` },
        ...(now.person ? [{ big: eur(now.person), label: bg ? "на човек от населението" : "per person" }] : []),
      ]}
      intro={
        <>
          <p>
            {now.real !== null && (bg ? `През ${now.year} г. икономиката е ${now.real < 0 ? "намаляла" : "нараснала"} с ${fmt(Math.abs(now.real), lang, 1)}%, без поскъпването. ` : `In ${now.year} the economy ${now.real < 0 ? "shrank" : "grew"} by ${fmt(Math.abs(now.real), lang, 1)}%, not counting price rises. `)}
            {bg ? `Последно, през ${periodWords(quarter.period, lang)}, промяната е ${fmtPct(quarter.value, lang)} спрямо година по-рано.` : `Most recently, in ${periodWords(quarter.period, lang)}, the change was ${fmtPct(quarter.value, lang)} on a year earlier.`}
          </p>
          <p className="text-base text-ink-muted">{bg ? "Брутният вътрешен продукт (БВП) е стойността на всичко произведено в страната за годината. Не е доход на хората." : "Gross domestic product (GDP) is the value of everything produced in the country in a year. It is not people's income."}</p>
        </>
      }
      tool={{ path: "tools/pay", text: bg ? "Вижте къде сте със заплатата си" : "See where your own pay puts you" }}
      topics={["labour", "finance", "regions"]}
    >
      <Block title={bg ? "БВП на България по години" : "Bulgaria's GDP year by year"}>
        <Grid
          head={bg ? ["Година", "Общо, млрд.", "На човек", "Растеж", "Спрямо ЕС"] : ["Year", "Total, bn", "Per person", "Growth", "Of the EU"]}
          rows={years.map((y) => ({ key: y.year, name: y.year, cells: [`€${fmt(y.total / 1000, lang, 1)}`, y.person ? eur(y.person) : "–", y.real === null ? "–" : <span key="r" className={toneText(y.real)}>{fmtPct(y.real, lang)}</span>, y.eu ? `${fmt(y.eu, lang)}%` : "–"] }))}
        />
        <Note>
          {bg ? "„Общо“ и „На човек“ са по цените за съответната година. „Растеж“ е без поскъпването. „Спрямо ЕС“ е БВП на човек като дял от средния за ЕС, изравнен по цени. Източник: " : "Total and per person are at each year's prices. Growth leaves price rises out. “Of the EU” is GDP per person as a share of the EU average, adjusted for prices. Source: "}
          <Credit of={["gdp-total", "reg-gdp"]} lang={lang} />
        </Note>
      </Block>
      <Block title={bg ? `БВП на човек в Европа, ${eu.year} г.` : `GDP per person in Europe, ${eu.year}`}>
        <p className="measure mt-3 text-lg">{bg ? `България е на ${ordinal(place)} място от ${countries.length} държави в ЕС.` : `Bulgaria ranks ${place} of ${countries.length} EU countries.`}</p>
        <Grid
          head={bg ? ["Държава", "На човек", "Спрямо България"] : ["Country", "Per person", "Against Bulgaria"]}
          rows={eu.rows.map((r) => ({ key: r.code, strong: r.code === "BG" || r.code === EU_AVERAGE, name: <span className="flex items-center gap-2.5"><Flag code={r.code} className="size-5 shrink-0" />{placeName(r.code, lang)}</span>, cells: [eur(r.v), r.code === "BG" ? "–" : bg ? `${fmt(r.v / home.v, lang, 1)} пъти` : `${fmt(r.v / home.v, lang, 1)}×`] }))}
        />
        <Note>{bg ? "В евро, без да се изравняват цените. Източник: " : "In euro, not adjusted for prices. Source: "}<Source of={{ ...eu.source, dataset: "nama_10_pc" }} lang={lang} /></Note>
      </Block>
    </AnswerPage>
  );
}
