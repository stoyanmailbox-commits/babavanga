import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AnswerPage, Block, Note, Source } from "@/components/AnswerPage";
import { Flag } from "@/components/Flag";
import { Grid } from "@/components/Grid";
import { minWagesEurope } from "@/lib/economy";
import { inPlace, placeName } from "@/lib/europe";
import { fmt, periodWords } from "@/lib/format";
import { ordinal } from "@/lib/format";
import { isLocale } from "@/lib/i18n";
import { minWageNext } from "@/lib/minwage";
import { minWageEuropeSeo, pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/minimum-wage-europe">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? pageMeta(lang, "minimum-wage-europe", minWageEuropeSeo(lang)) : {};
}

export default async function MinimumWageEurope({ params }: PageProps<"/[lang]/minimum-wage-europe">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg", { rows, at, priceYear, source, prices } = minWagesEurope(), next = minWageNext(), eur = (v: number) => `€${fmt(v, lang)}`;
  const home = rows.find((r) => r.code === "BG")!, top = rows[0], place = rows.indexOf(home) + 1, half = at.endsWith("S1") ? (bg ? "януари" : "January") : bg ? "юли" : "July";
  const best = [...rows].sort((a, b) => b.buys - a.buys);
  return (
    <AnswerPage
      lang={lang}
      topic="wages"
      path="minimum-wage-europe"
      name={bg ? "Минималните заплати в Европа" : "Minimum wages in Europe"}
      question={bg ? "Колко е минималната заплата в Европа?" : "What are the minimum wages in Europe?"}
      figures={[home, top].map((r) => ({ big: eur(r.v), label: placeName(r.code, lang), note: bg ? "бруто на месец" : "gross a month" }))}
      intro={
        <>
          <p>
            {bg
              ? `${place === rows.length ? "България е с най-ниската минимална заплата" : `България е на ${ordinal(place)} място`} сред ${rows.length}-те държави в ЕС, които имат такава по закон. Най-висока е ${inPlace(top.code, lang)}, ${fmt(top.v / home.v, lang, 1)} пъти повече. Щом сметнем и цените, разликата намалява на ${fmt(top.buys / home.buys, lang, 1)} пъти, а България е на ${ordinal(best.indexOf(home) + 1)} място.`
              : `${place === rows.length ? "Bulgaria has the lowest minimum wage" : `Bulgaria ranks ${place}`} among the ${rows.length} EU countries that set one by law. The highest is ${inPlace(top.code, lang)}, at ${fmt(top.v / home.v, lang, 1)} times as much. Once prices are counted, the gap narrows to ${fmt(top.buys / home.buys, lang, 1)} times and Bulgaria ranks ${best.indexOf(home) + 1}.`}
          </p>
          {next && <p className="text-base text-ink-muted">{bg ? `От 1 ${periodWords(next.from, lang)} минималната заплата в България става ${eur(next.gross)}.` : `From 1 ${periodWords(next.from, lang)} Bulgaria's minimum wage becomes ${eur(next.gross)}.`}</p>}
        </>
      }
      tool={{ path: "minimum-wage", text: bg ? "Минималната заплата в България: бруто, нето и по години" : "Bulgaria's minimum wage: gross, take-home and by year" }}
      topics={["wages", "prices", "living"]}
    >
      <Block title={bg ? "Минимална заплата по държави" : "Minimum wage by country"}>
        <Grid
          head={bg ? ["Държава", "Бруто на месец", "По български цени"] : ["Country", "Gross a month", "At Bulgarian prices"]}
          rows={rows.map((r) => ({ key: r.code, strong: r.code === "BG", name: <span className="flex items-center gap-2.5"><Flag code={r.code} className="size-5 shrink-0" />{placeName(r.code, lang)}</span>, cells: [eur(r.v), eur(r.buys)] }))}
        />
        <Note>
          {bg
            ? `Към 1 ${half} ${at.slice(0, 4)} г. Където се плащат 13 или 14 заплати, сумата е разделена на 12 месеца. „По български цени“ показва какво се купува с тези пари, по цени от ${priceYear} г. Австрия, Дания, Италия, Финландия и Швеция нямат обща минимална заплата по закон. Източници: `
            : `On 1 ${half} ${at.slice(0, 4)}. Where 13 or 14 salaries are paid, the amount is spread over 12 months. “At Bulgarian prices” shows what the money buys, at ${priceYear} prices. Austria, Denmark, Finland, Italy and Sweden have no general minimum wage in law. Sources: `}
          <Source of={source} lang={lang} />, <Source of={prices} lang={lang} />
        </Note>
      </Block>
    </AnswerPage>
  );
}
