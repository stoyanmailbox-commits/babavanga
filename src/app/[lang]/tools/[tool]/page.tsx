import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Credit } from "@/components/Credit";
import { GenerationTool } from "@/components/tools/GenerationTool";
import { HouseholdTool } from "@/components/tools/HouseholdTool";
import { PayTool } from "@/components/tools/PayTool";
import { RaiseTool } from "@/components/tools/RaiseTool";
import { ToolList } from "@/components/ToolList";
import { fmt, formatPeriod } from "@/lib/format";
import { alternates, isLocale, locales, type Locale } from "@/lib/i18n";
import { PAYROLL } from "@/lib/pay";
import { TOOLS, generationData, householdData, payData, raiseData, toolBySlug, type ToolSlug } from "@/lib/tools";

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.flatMap((lang) => TOOLS.map((t) => ({ lang, tool: t.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/tools/[tool]">): Promise<Metadata> {
  const { lang, tool } = await params;
  const t = toolBySlug(tool);
  return t && isLocale(lang) ? { title: t.title[lang], description: t.lead[lang], alternates: alternates(`tools/${tool}`) } : {};
}

export default async function ToolPage({ params }: PageProps<"/[lang]/tools/[tool]">) {
  const { lang, tool } = await params;
  const t = toolBySlug(tool);
  if (!isLocale(lang) || !t) notFound();
  const bg = lang === "bg";
  const { body, method } = CONTENT[t.slug](lang);
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <header className="space-y-3 pb-8 pt-8 lg:pt-12">
        <h1 className="t-h1 text-balance">{t.title[lang]}</h1>
        <p className="measure text-lg text-ink-muted">{t.lead[lang]}</p>
      </header>
      {body}
      <section className="mt-14 border-t border-line pt-8">
        <h2 className="t-h2">{bg ? "Как е сметнато" : "How it is worked out"}</h2>
        <div className="measure mt-3 space-y-3 text-ink-muted">{method}</div>
      </section>
      <section className="mt-14">
        <h2 className="t-h2 mb-5">{bg ? "Още инструменти" : "More tools"}</h2>
        <ToolList lang={lang} without={t.slug} />
      </section>
    </main>
  );
}

const Ref = ({ set, children }: { set: string; children: React.ReactNode }) => (
  <a className="underline underline-offset-2" href={`https://ec.europa.eu/eurostat/databrowser/view/${set}/default/table`} target="_blank" rel="noreferrer">
    {children}
  </a>
);

const CONTENT: Record<ToolSlug, (lang: Locale) => { body: React.ReactNode; method: React.ReactNode }> = {
  pay(lang) {
    const bg = lang === "bg";
    const d = payData(lang);
    const check = d.check.rows.map((r) => `${r.label} €${fmt(r.estimate, lang)} (${bg ? "измерено" : "measured"} €${fmt(r.actual, lang)})`).join("; ");
    return {
      body: <PayTool lang={lang} data={d} full />,
      method: bg ? (
        <>
          <p>
            Това е оценка, не преброяване. Последното голямо изследване на заплатите е от октомври {d.surveyYear} г. и публикува само няколко точки: под колко получават най-ниско платените 10%, половината и 90% от работещите (<Ref set="earn_ses22_mdeci">Евростат / НСИ</Ref>). Преместваме ги до {formatPeriod(d.period, lang)} с ръста на средната заплата ({fmt(d.growthPct, lang)}%), държим най-ниските над минималната заплата и попълваме между тях с обичайната форма на разпределението. Над най-високите 10% оценката е най-груба.
          </p>
          <p>
            Проверка: същият метод, приложен към изследването от {d.check.from} г., дава за {d.check.to} г. {check}. Двете изследвания не са напълно съпоставими: това от {d.check.from} г. обхваща само фирми с поне 10 души.
          </p>
          <p>Изследването включва работещите на пълно и непълно време, без държавната администрация. Средните по образование са от него, осъвременени по същия начин. Средните по дейност и област са от месечната статистика на заплатите, средно за последните три месеца.</p>
          <p>
            „На ръка“ е за обикновен трудов договор, родени след 1959 г.: {fmt(PAYROLL.employee * 100, lang, 2)}% осигуровки до €{fmt(PAYROLL.cap, lang)} месечно и 10% данък, без облекчения (правила от {formatPeriod(PAYROLL.from, lang)}).
          </p>
        </>
      ) : (
        <>
          <p>
            This is an estimate, not a count. The last large pay survey is from October {d.surveyYear} and publishes only a few points: what the lowest-paid 10%, half, and 90% of workers earn less than (<Ref set="earn_ses22_mdeci">Eurostat / NSI</Ref>). We move them to {formatPeriod(d.period, lang)} with the growth of the average wage ({fmt(d.growthPct, lang)}%), keep the lowest above the minimum wage, and fill in between with the usual shape of pay. Above the top 10% the estimate is at its roughest.
          </p>
          <p>
            A check: the same method applied to the {d.check.from} survey gives, for {d.check.to}: {check}. The two surveys are not fully comparable: the {d.check.from} one covers only firms with at least 10 people.
          </p>
          <p>The survey includes full-time and part-time workers, without public administration. Averages by education come from it, updated the same way. Averages by sector and district come from monthly wage statistics, over the last three months.</p>
          <p>
            Take-home pay assumes a standard contract for someone born after 1959: {fmt(PAYROLL.employee * 100, lang, 2)}% contributions up to €{fmt(PAYROLL.cap, lang)} a month and 10% tax, no reliefs (rules from {formatPeriod(PAYROLL.from, lang)}).
          </p>
        </>
      ),
    };
  },
  raise(lang) {
    const bg = lang === "bg";
    return {
      body: <RaiseTool lang={lang} {...raiseData()} />,
      method: bg ? (
        <p>
          Старата заплата се умножава по промяната в потребителските цени между двата месеца (<Credit of={["hicp-total"]} lang={lang} />). Това е средната кошница за страната. Ако харчите повече за храна или наем, вашата инфлация е друга.
        </p>
      ) : (
        <p>
          Your old pay is multiplied by the change in consumer prices between the two months (<Credit of={["hicp-total"]} lang={lang} />). That is the average basket for the country. If you spend more on food or rent, your own inflation differs.
        </p>
      ),
    };
  },
  household(lang) {
    const bg = lang === "bg";
    const { points, survey } = householdData();
    const incomes = Number(survey) - 1;
    return {
      body: <HouseholdTool lang={lang} points={points} />,
      method: bg ? (
        <>
          <p>
            Голям дом харчи повече, но не толкова пъти повече. Затова официалната статистика брои първия възрастен за 1, всеки следващ над 14 години за 0,5 и всяко дете за 0,3, и дели дохода на сбора. Сравняваме резултата с публикуваните граници на доходите (<Ref set="ilc_di01">Евростат / НСИ</Ref>).
          </p>
          <p>Границите са от изследването през {survey} г. и отразяват доходите през {incomes} г. Оттогава доходите растат, затова с днешни пари излизате малко по-нагоре, отколкото сте.</p>
          <p>Броят се всички пари след данъци: заплати, пенсии, помощи, наеми. Линията на бедност е 60% от дохода по средата.</p>
        </>
      ) : (
        <>
          <p>
            A bigger household spends more, but not proportionally more. So official statistics count the first adult as 1, everyone else over 14 as 0.5 and each child as 0.3, and divide income by the sum. We compare the result with the published income cut-offs (<Ref set="ilc_di01">Eurostat / NSI</Ref>).
          </p>
          <p>The cut-offs come from the {survey} survey and reflect incomes in {incomes}. Incomes have grown since, so in today&apos;s money you come out a little higher than you are.</p>
          <p>Count all money after tax: wages, pensions, benefits, rents. The poverty line is 60% of the middle income.</p>
        </>
      ),
    };
  },
  generation(lang) {
    const bg = lang === "bg";
    return {
      body: <GenerationTool lang={lang} {...generationData()} />,
      method: bg ? (
        <p>
          Населението по възраст е към 1 януари (<Ref set="demo_pjan">Евростат / НСИ</Ref>), родените са по години (<Credit of={["pop-births"]} lang={lang} />), а оставащите години живот са по таблицата за смъртност (<Ref set="demo_mlexpec">demo_mlexpec</Ref>): средно за мъже и жени, ако смъртността остане като днешната.
        </p>
      ) : (
        <p>
          Population by age is for 1 January (<Ref set="demo_pjan">Eurostat / NSI</Ref>), births are by year (<Credit of={["pop-births"]} lang={lang} />), and remaining years of life come from the life table (<Ref set="demo_mlexpec">demo_mlexpec</Ref>): the average for men and women if mortality stays as it is today.
        </p>
      ),
    };
  },
};
