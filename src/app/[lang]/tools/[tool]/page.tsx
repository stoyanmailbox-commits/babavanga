import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Credit } from "@/components/Credit";
import { GenerationTool } from "@/components/tools/GenerationTool";
import { DistrictTool } from "@/components/tools/DistrictTool";
import { HomeTool } from "@/components/tools/HomeTool";
import { HouseholdTool } from "@/components/tools/HouseholdTool";
import { MoneyThenTool } from "@/components/tools/MoneyThenTool";
import { SalaryTool } from "@/components/tools/SalaryTool";
import { InflationTable, RetireTables, SalaryTable } from "@/components/tools/Tables";
import { InflationTool } from "@/components/tools/InflationTool";
import { PayTool } from "@/components/tools/PayTool";
import { RaiseTool } from "@/components/tools/RaiseTool";
import { RetireTool } from "@/components/tools/RetireTool";
import { SavingsTool } from "@/components/tools/SavingsTool";
import { WealthTool } from "@/components/tools/WealthTool";
import { TaxTool } from "@/components/tools/TaxTool";
import { ToolList } from "@/components/ToolList";
import { TrailLd } from "@/components/JsonLd";
import { TopicLinks } from "@/components/NextUp";
import { fmt, formatPeriod, periodWords } from "@/lib/format";
import { isLocale, locales, type Locale } from "@/lib/i18n";
import { AFTER_TOOL } from "@/lib/next";
import { pageMeta, toolSeo } from "@/lib/seo";
import { COMING_RULES, LEV, PAYROLL } from "@/lib/pay";
import { minWageNext, minWageNow } from "@/lib/minwage";
import { byYear } from "@/lib/years";
import { getSeries, getTable } from "@/lib/data";
import { FUEL_EXCISE } from "@/lib/tax";
import { pensionAbroad } from "@/lib/abroad";
import { EU } from "@/lib/europe";
import { BUDGET, TOOLS, districtData, europeData, generationData, homeData, householdData, inflationData, payData, raiseData, retireData, savingsData, taxData, toolBySlug, wealthData, wealthSources, type ToolSlug } from "@/lib/tools";

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.flatMap((lang) => TOOLS.map((t) => ({ lang, tool: t.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/tools/[tool]">): Promise<Metadata> {
  const { lang, tool } = await params;
  const t = toolBySlug(tool);
  return t && isLocale(lang) ? pageMeta(lang, `tools/${tool}`, toolSeo(t.slug, lang)) : {};
}

export default async function ToolPage({ params }: PageProps<"/[lang]/tools/[tool]">) {
  const { lang, tool } = await params;
  const t = toolBySlug(tool);
  if (!isLocale(lang) || !t) notFound();
  const bg = lang === "bg";
  const { body, method } = CONTENT[t.slug](lang);
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <TrailLd lang={lang} steps={[{ name: bg ? "Инструменти" : "Tools", path: "tools" }, { name: t.title[lang], path: `tools/${t.slug}` }]} />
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
        <h2 className="t-h2 mb-5">{bg ? "Данните зад сметката" : "The figures behind it"}</h2>
        <TopicLinks lang={lang} slugs={AFTER_TOOL[t.slug]} />
      </section>
      <section className="mt-14">
        <h2 className="t-h2 mb-5">{bg ? "Още инструменти" : "More tools"}</h2>
        <ToolList lang={lang} without={t.slug} />
      </section>
    </main>
  );
}

/** A question that opens a paragraph, so the notes can be skimmed. */
const Q = ({ children }: { children: React.ReactNode }) => <b className="block text-ink">{children}</b>;

const Ref = ({ set, children }: { set: string; children: React.ReactNode }) => (
  <a className="underline underline-offset-2" href={`https://ec.europa.eu/eurostat/databrowser/view/${set}/default/table`} target="_blank" rel="noreferrer">
    {children}
  </a>
);

const TableRef = ({ id, lang }: { id: string; lang: Locale }) => {
  const s = getTable(id)!.source;
  return <a className="underline underline-offset-2" href={s.url} target="_blank" rel="noreferrer">{s.name[lang]}{s.dataset ? ` (${s.dataset})` : ""}</a>;
};

const CONTENT: Record<ToolSlug, (lang: Locale) => { body: React.ReactNode; method: React.ReactNode }> = {
  pay(lang) {
    const bg = lang === "bg";
    const d = payData(lang);
    const e = europeData();
    const behind = e.behind.map((b) => `${EU[b.code][lang]} (${periodWords(b.last, lang)})`).join(", ");
    const check = d.check.rows.map((r) => `${r.label} €${fmt(r.estimate, lang)} (${bg ? "в действителност" : "in reality"} €${fmt(r.actual, lang)})`).join("; ");
    return {
      body: <PayTool lang={lang} data={d} full />,
      method: bg ? (
        <>
          <p>
            <Q>Откъде са числата?</Q> От голямо изследване на заплатите от октомври {d.surveyYear} г. (<Ref set="earn_ses22_mdeci">Евростат / НСИ</Ref>), последното досега. От него знаем три неща: под каква сума получават 10, 50 и 90 от всеки 100 работещи. Останалите суми са наша сметка.
          </p>
          <p>
            <Q>Как стигаме до днес?</Q> Оттогава средната заплата е нараснала с {fmt(d.growthPct, lang)}%. С толкова увеличаваме и сумите от изследването, до {periodWords(d.period, lang)} Внимаваме най-ниските да не паднат под минималната заплата.
          </p>
          <p>
            <Q>Колко е точно?</Q> Сумите са приблизителни. Най-несигурни са сумите за десетте най-високо платени от 100. Проверихме метода върху миналото: с данните от {d.check.from} г. опитахме да познаем {d.check.to} г. Ето какво сметнахме: {check}. Изследването от {d.check.from} г. обаче обхваща само фирми с поне 10 души, затова сравнението не е съвсем точно.
          </p>
          <p>
            <Q>Кои хора са включени?</Q> Работещите на пълен и на непълен работен ден, без държавната администрация. Средните заплати по образование са от същото изследване, увеличени по същия начин. Средните по бранш и област са от месечната статистика на заплатите и са за последните три месеца.
          </p>
          <p>
            <Q>Какво значи „чисто (нето)“?</Q> Парите, които остават след осигуровки и данък. Смятаме за обикновен трудов договор и човек, роден след 1959 г.: {fmt(PAYROLL.employee * 100, lang, 2)}% осигуровки (само върху първите €{fmt(PAYROLL.cap, lang)} от заплатата) и после 10% данък. Не включваме данъчни облекчения, например за деца. Правилата са от {periodWords(PAYROLL.from, lang)}
          </p>
          <p>
            <Q>Откъде са заплатите в другите държави?</Q> От същото изследване от {e.surveyYear} г. (<Ref set="earn_ses_monthly">Евростат</Ref>), но само за хора на пълен работен ден, защото на Запад много хора работят на непълен. Увеличаваме ги с ръста на заплатите във всяка държава до {periodWords(e.quarter, lang)} (<Ref set="lc_lci_r2_q">Евростат</Ref>). Където не плащат в евро, превръщаме по курса.{behind && ` За някои държави няма толкова нови данни и за последните месеци използваме средния ръст в ЕС: ${behind}.`} И тук най-ниските и най-високите заплати са най-несигурни.
          </p>
          <p>
            <Q>А „чисто (нето)“ в другите държави?</Q> За човек без деца, по данъците там през {e.taxYear} г. (<Ref set="earn_nt_net">Евростат</Ref>).
          </p>
          <p>
            <Q>Какво значи „какво купуват“?</Q> Едни и същи покупки струват различно в различните държави. Затова превръщаме сумите по българските цени, с данни за цените от {e.priceYear} г. (<Ref set="prc_ppp_ind_1">Евростат</Ref>). Те са средни за цялата държава. В големите градове е по-скъпо, най-вече наемът.
          </p>
        </>
      ) : (
        <>
          <p>
            <Q>Where do the numbers come from?</Q> From a large pay survey of October {d.surveyYear} (<Ref set="earn_ses22_mdeci">Eurostat / NSI</Ref>), the latest so far. It tells us three things: the amounts that 10, 50 and 90 of every 100 workers earn less than. The other amounts are our own calculation.
          </p>
          <p>
            <Q>How do we get to today?</Q> Since then the average wage has grown by {fmt(d.growthPct, lang)}%. We raise the survey&apos;s amounts by the same, up to {periodWords(d.period, lang)}, and make sure the lowest do not fall below the minimum wage.
          </p>
          <p>
            <Q>How accurate is it?</Q> The amounts are approximate. The amounts for the ten best paid of 100 are the least certain. We tested the method on the past, using the {d.check.from} figures to guess {d.check.to}. This is what we worked out: {check}. The {d.check.from} survey covers only firms with at least 10 people, though, so the comparison is not quite exact.
          </p>
          <p>
            <Q>Who is included?</Q> Full-time and part-time workers, without public administration. Average wages by education come from the same survey, raised the same way. Averages by sector and district come from monthly wage statistics and cover the last three months.
          </p>
          <p>
            <Q>What is take-home pay?</Q> The money left after contributions and tax. We assume a standard contract and someone born after 1959: {fmt(PAYROLL.employee * 100, lang, 2)}% contributions (only on the first €{fmt(PAYROLL.cap, lang)} of pay), then 10% tax. Tax reliefs, for children for example, are not included. The rules are from {periodWords(PAYROLL.from, lang)}.
          </p>
          <p>
            <Q>Where does pay in other countries come from?</Q> From the same {e.surveyYear} survey (<Ref set="earn_ses_monthly">Eurostat</Ref>), but only for full-time workers, because in the West many people work part-time. We raise it with wage growth in each country up to {periodWords(e.quarter, lang)} (<Ref set="lc_lci_r2_q">Eurostat</Ref>). Where pay is not in euros, we convert it at the exchange rate.{behind && ` Some countries have no figures that recent, so for the last months we use average growth in the EU: ${behind}.`} Here too, the lowest and highest pay is the least certain.
          </p>
          <p>
            <Q>And take-home pay in other countries?</Q> For a person without children, under that country&apos;s taxes in {e.taxYear} (<Ref set="earn_nt_net">Eurostat</Ref>).
          </p>
          <p>
            <Q>What does “what it buys” mean?</Q> The same shopping costs different amounts in different countries. So we convert the sums to Bulgarian prices, using price data for {e.priceYear} (<Ref set="prc_ppp_ind_1">Eurostat</Ref>). They are averages for the whole country. Large cities cost more, rent above all.
          </p>
        </>
      ),
    };
  },
  wealth(lang) {
    const bg = lang === "bg", d = wealthData(lang), s = wealthSources();
    const link = (href: string, text: string) => <a className="underline underline-offset-2" href={href} target="_blank" rel="noreferrer">{text}</a>;
    return {
      body: <WealthTool lang={lang} data={d} />,
      method: bg ? (
        <>
          <p>
            <Q>Откъде са числата за връстниците ми?</Q> Никой не е изследвал имуществото по възраст в България, затова го сглобяваме от две неща. Първото е колко има средно един пълнолетен в България: €{fmt(d.mean, lang)} през {d.year} г. ({link(s.average, "World Inequality Database")}). Второто е как се променя имуществото с възрастта и колко се различават хората помежду си. Него взимаме от {link(s.survey, "изследването на Европейската централна банка")} за Хърватия, Литва, Унгария и Словакия. В тях, както в България, поне 85 от 100 домакинства живеят в собствено жилище.
          </p>
          <p>
            <Q>Колко е точно?</Q> Приемайте го за ориентир. Проверихме метода върху четирите държави, все едно и за тях няма изследване: сметнатата медиана за всяка възраст се разминава с истинската средно с {fmt(s.off, lang)}%. По-голямата неяснота е колко имат българите общо. {link(s.other.url, s.other.name)} дава около два пъти повече, най-вече заради по-високата стойност на жилищата. Затова показваме и какво се получава с нея.
          </p>
          <p>
            <Q>Какво още да имам предвид?</Q> Изследването пита домакинства, а ние го прилагаме за отделен човек. Хората до 34 години в него вече живеят в свой дом, а младите при родителите си не се броят отделно. Затова при най-младите мястото ви вероятно е малко по-високо от показаното.
          </p>
          <p>
            <Q>Откъде е имуществото на политиците?</Q> От {link(d.register.url, "публичния регистър")} на декларациите за имущество и интереси. Броим вписаното на името на човека: имоти, пари, коли, ценни книжа, дялове във фирми и дадени заеми, без дълговете. Годишната декларация показва само промените, затова тръгваме от последната пълна декларация, добавяме купеното след нея и махаме продаденото. Кредитните карти не броим за дълг, защото се вписва лимитът, а не колко е изхарчено.
          </p>
          <p>
            <Q>Как оценявате имотите им?</Q> В декларациите стои цената от покупката, понякога отпреди 30 години, а при наследство често няма никаква. Затова умножаваме площта по днешната цена на квадратен метър в града ({link(s.homes, "ImotiTrend")}). За малките общини и селата намаляваме цената наполовина, а къщите, гаражите и дворовете смятаме по-евтино от апартаментите. Нивите са по средната цена на земята в страната. Ако човекът е платил повече, вземаме платеното. За имоти в чужбина знаем само платеното. Не знаем квартала и състоянието, затова истинската стойност на отделен имот може да е доста различна.
          </p>
          <p>
            <Q>Какво още не се вижда?</Q> Дяловете във фирми са по вписания капитал, а една фирма може да струва много повече. Колите поевтиняват с 15% на година от покупката. За част от кметовете и няколко депутати няма пълна декларация в регистъра, затова може да им липсват имоти. Общите имоти на съпрузи делим наполовина.
          </p>
          <p>
            <Q>Кои политици са включени?</Q> Депутатите, кметовете и евродепутатите без подадена декларация за напускане. По име показваме само най-високите постове, партийните лидери и кметовете на областните градове. Липсват няколко министри, за които не намерихме подходяща декларация за имущество. Сумите са към датата на декларацията и може вече да са други.
          </p>
          <p>Това, което въвеждате, остава във вашия браузър и не се изпраща никъде.</p>
        </>
      ) : (
        <>
          <p>
            <Q>Where do the figures for people my age come from?</Q> Nobody has surveyed wealth by age in Bulgaria, so we put it together from two things. The first is what an adult in Bulgaria owns on average: €{fmt(d.mean, lang)} in {d.year} ({link(s.average, "World Inequality Database")}). The second is how wealth changes with age and how far apart people are. That comes from {link(s.survey, "the European Central Bank's survey")} for Croatia, Lithuania, Hungary and Slovakia, where, as in Bulgaria, at least 85 of 100 households own their home.
          </p>
          <p>
            <Q>How accurate is it?</Q> Treat it as a guide. We tried the method on the four countries as if they had no survey either: the median we work out for each age is off by {fmt(s.off, lang)}% on average. The larger doubt is how much Bulgarians own in total. {link(s.other.url, "The Bulgarian Wealth Index 2026")} puts it at about twice as much, mostly because it values homes higher. That is why we also show your place on that figure.
          </p>
          <p>
            <Q>What else should I keep in mind?</Q> The survey asks households, and we apply it to one person. Its people under 35 already have a home of their own; young people living with their parents are not counted separately. So for the youngest, your true place is probably a little higher than shown.
          </p>
          <p>
            <Q>Where do the politicians&apos; possessions come from?</Q> From the {link(d.register.url, "public register")} of declarations of property and interests. We count what is filed in the person&apos;s own name: property, money, cars, securities, stakes in companies and loans given, less debts. The yearly declaration lists only changes, so we start from the last full one, add what was bought since and take out what was sold. Credit cards are not counted as debt, because people file the limit, not what they have spent.
          </p>
          <p>
            <Q>How do you value their property?</Q> Declarations give the price once paid, sometimes 30 years ago, and for inheritances often none at all. So we multiply the area by today&apos;s price per square metre in the town ({link(s.homes, "ImotiTrend")}). For small municipalities and villages we halve the price, and houses, garages and yards count for less than flats. Fields are at the country&apos;s average land price. If the person paid more, we take what they paid. For property abroad we know only the price paid. We do not know the neighbourhood or the condition, so the true value of a single property may be quite different.
          </p>
          <p>
            <Q>What does not show?</Q> Stakes in companies are at their registered capital, and a company may be worth far more. Cars lose 15% a year from the purchase. For some of the mayors and a few members of parliament the register has no full declaration, so property may be missing. We split a couple&apos;s joint property in half.
          </p>
          <p>
            <Q>Which politicians are included?</Q> Members of parliament, mayors and MEPs who have not filed a declaration on leaving. We name only the highest offices, party leaders and the mayors of district centres. A few ministers are missing because we found no suitable declaration of property. Amounts are as of the date of the declaration and may have changed.
          </p>
          <p>What you enter stays in your browser and is not sent anywhere.</p>
        </>
      ),
    };
  },
  taxes(lang) {
    const bg = lang === "bg";
    const p = (v: number) => `${fmt(v * 100, lang, 2)}%`;
    return {
      body: <TaxTool lang={lang} data={taxData(lang)} />,
      method: bg ? (
        <>
          <p>
            Сметката е за обикновен трудов договор, родени след 1959 г., по правилата от {formatPeriod(PAYROLL.from, lang)}: работодателят плаща {p(PAYROLL.employer)} осигуровки над брутната заплата, от нея се удържат {p(PAYROLL.employee)}, и двете до €{fmt(PAYROLL.cap, lang)} месечно, а върху остатъка се плаща 10% данък. При рисков труд работодателят плаща до 0,7 пункта повече. Данъчните облекчения, например за деца, не са включени.
          </p>
          <p>
            ДДС е 20% върху цената без данък, тоест една шеста от това, което плащате на касата. Малкото стоки и услуги с 9% (книги, бебешки храни, нощувки) броим с 20%. Акцизът е около €{fmt(FUEL_EXCISE, lang, 2)} на литър, между този за бензин и този за дизел. Не броим акциза в цигарите, алкохола и тока, нито местните данъци, затова истинският дял е малко по-висок.
          </p>
          <p>Осигуровките не са точно данък: срещу тях получавате пенсия, лечение и обезщетения. Броим ги, защото са задължителни.</p>
          <p>Заплатите на стоте работещи са оценка, същата като в „Къде съм със заплатата си?“. Разходите на държавата са по функции (<Credit of={BUDGET} lang={lang} />).</p>
          <p>
            За другите държави: частта от разхода на работодателя е за човек без деца със заплата около две трети от средната (<Ref set="earn_nt_taxwedge">Евростат</Ref>). Какво остава от заплатата на човек на вашето място смятаме като в „Къде съм със заплатата си?“. Всички данъци са като дял от БВП (<Ref set="gov_10a_taxag">Евростат</Ref>).
          </p>
        </>
      ) : (
        <>
          <p>
            This is for a standard contract, for someone born after 1959, under the rules from {formatPeriod(PAYROLL.from, lang)}: the employer pays {p(PAYROLL.employer)} contributions on top of gross pay, {p(PAYROLL.employee)} is taken out of it, both up to €{fmt(PAYROLL.cap, lang)} a month, and the rest is taxed at 10%. For risky work the employer pays up to 0.7 points more. Tax reliefs, such as those for children, are not included.
          </p>
          <p>
            VAT is 20% on the price before tax, so one sixth of what you pay at the till. The few things taxed at 9% (books, baby food, hotel nights) are counted at 20%. Excise is about €{fmt(FUEL_EXCISE, lang, 2)} a litre, between the rates for petrol and diesel. Excise on tobacco, alcohol and electricity and local taxes are not counted, so the true share is slightly higher.
          </p>
          <p>Contributions are not quite a tax: they buy you a pension, treatment and benefits. We count them because they are compulsory.</p>
          <p>The pay of the hundred workers is an estimate, the same as in “Where does my pay put me?”. State spending is by function (<Credit of={BUDGET} lang={lang} />).</p>
          <p>
            For other countries: the share of the employer&apos;s cost is for a person without children on about two thirds of average pay (<Ref set="earn_nt_taxwedge">Eurostat</Ref>). What is left of the pay of someone in your position is worked out as in “Where does my pay put me?”. All taxes are a share of GDP (<Ref set="gov_10a_taxag">Eurostat</Ref>).
          </p>
        </>
      ),
    };
  },
  "net-salary"(lang) {
    const bg = lang === "bg", next = COMING_RULES[1], min = (minWageNext() ?? minWageNow()).gross;
    const pc = (v: number) => `${fmt(v * 100, lang, 2)}%`;
    return {
      body: <><SalaryTool lang={lang} rules={COMING_RULES} start={1000} /><SalaryTable lang={lang} rules={COMING_RULES} min={min} /></>,
      method: bg ? (
        <>
          <p>Сметката е за обикновен трудов договор и човек, роден след 1959 г. От брутната заплата се удържат {pc(PAYROLL.employee)} осигуровки, а върху остатъка се плаща {fmt(PAYROLL.tax * 100, lang)}% данък. Работодателят плаща отгоре още {pc(PAYROLL.employer)}, а при рисков труд до 0,7 пункта повече.</p>
          <p>Осигуровки се дължат само до един таван: €{fmt(PAYROLL.cap, lang)} на месец{next && `, а от ${periodWords(next.from, lang)} €${fmt(next.cap, lang)}`}. {next && "Процентите не се променят. "}Заплатите над тавана плащат за разликата само данък.</p>
          <p>Не включваме данъчни облекчения, например за деца, нито добавки, ваучери за храна и болнични.</p>
        </>
      ) : (
        <>
          <p>This is for a standard contract and someone born after 1959. {pc(PAYROLL.employee)} contributions are taken from gross pay, then {fmt(PAYROLL.tax * 100, lang)}% tax from the rest. The employer pays another {pc(PAYROLL.employer)} on top, and up to 0.7 points more for risky work.</p>
          <p>Contributions stop at a ceiling: €{fmt(PAYROLL.cap, lang)} a month{next && `, and €${fmt(next.cap, lang)} from ${periodWords(next.from, lang)}`}. {next && "The percentages do not change. "}Above it, only tax is paid.</p>
          <p>Tax reliefs, such as those for children, and extras such as food vouchers and sick pay are not included.</p>
        </>
      ),
    };
  },
  "money-then"(lang) {
    const bg = lang === "bg", s = getSeries("hicp-total")!, o = s.observations;
    return {
      body: (
        <>
          <MoneyThenTool lang={lang} cpi={o.filter((x) => x.period >= "2000").map((x) => [x.period, x.value])} />
          <InflationTable lang={lang} years={byYear(o, "M", "mean").filter((y) => y.year >= "2000")} latest={o.at(-1)!} lev={LEV} source={<Credit of={["hicp-total"]} lang={lang} />} />
        </>
      ),
      method: bg ? (
        <>
          <p>Делим индекса на потребителските цени за единия месец на индекса за другия и умножаваме по сумата. Левовете превръщаме в евро по фиксирания курс 1,95583. Данните започват от 2000 г., защото преди деноминацията от 1999 г. левът беше друг.</p>
          <p>Ползваме хармонизирания индекс (<Credit of={["hicp-total"]} lang={lang} />), по който се сравняват държавите в ЕС. За наеми, договори и дела обикновено се иска националният индекс. Двата леко се различават, затова за официална справка вземете него.</p>
        </>
      ) : (
        <>
          <p>We divide the consumer price index for one month by the index for the other and multiply by the amount. Lev are converted at the fixed rate of 1.95583. Figures start in 2000, because the lev was a different unit before it was redenominated in 1999.</p>
          <p>We use the harmonised index (<Credit of={["hicp-total"]} lang={lang} />), which is the one compared across the EU. Rents, contracts and courts usually call for the national index. The two differ slightly, so use that one for anything official.</p>
        </>
      ),
    };
  },
  inflation(lang) {
    const bg = lang === "bg";
    const prices = getTable("price-groups")!.source;
    const link = <a className="underline underline-offset-2" href={prices.url} target="_blank" rel="noreferrer">{prices.name[lang]}</a>;
    return {
      body: <InflationTool lang={lang} {...inflationData()} />,
      method: bg ? (
        <>
          <p>
            Взимаме днешните ви разходи и смятаме колко са стрували същите покупки в началото на периода, според цените за всяка група ({link}). Разликата е вашата инфлация. Средната кошница е сметната по същия начин с официалните тегла (<Ref set="prc_hicp_iw">Евростат / НСИ</Ref>), преизчислени по днешни цени, затова може да се различава леко от публикуваната инфлация, при която теглата се сменят всяка година.
          </p>
          <p>Цените са средни за страната и за цялата група. Ако пазарувате другаде или избирате по-скъпи марки, вашите може да са се променили различно. Вноските по кредити не влизат в потребителските цени. Наемът тежи малко в средната кошница, защото повечето хора живеят в собствен дом.</p>
          <p>За другите държави взимаме цените на същите групи там (<Ref set="prc_hicp_minr">Евростат</Ref>) и ги прилагаме към вашите разходи. Това показва само с колко са се променили цените, а не къде е по-скъпо.</p>
        </>
      ) : (
        <>
          <p>
            We take what you spend today and work out what the same shopping cost at the start of the period, from the prices of each group ({link}). The difference is your inflation. The average basket is worked out the same way with the official weights (<Ref set="prc_hicp_iw">Eurostat / NSI</Ref>), brought to today&apos;s prices, so it can differ slightly from published inflation, where the weights change every year.
          </p>
          <p>Prices are averages for the country and for the whole group. If you shop elsewhere or buy dearer brands, yours may have moved differently. Loan payments are not part of consumer prices. Rent weighs little in the average basket because most people own their home.</p>
          <p>For other countries we take the prices of the same groups there (<Ref set="prc_hicp_minr">Eurostat</Ref>) and apply them to your spending. This shows only how much prices changed, not where things cost more.</p>
        </>
      ),
    };
  },
  savings(lang) {
    const bg = lang === "bg";
    return {
      body: <SavingsTool lang={lang} {...savingsData()} />,
      method: bg ? (
        <>
          <p>
            Сумата расте със средните лихви в България: по сметки без срок (<Credit of={["sav-overnight-rate"]} lang={lang} />) или по нови срочни депозити (<Credit of={["sav-term-rate"]} lang={lang} />), като депозитът се подновява всяка година с тогавашната лихва. После я делим на промяната в потребителските цени (<Credit of={["hicp-total"]} lang={lang} />).
          </p>
          <p>Без таксите на банките и без данъка върху лихвите, който се плащаше до март 2022 г. Вашата банка може да е давала повече или по-малко от средното. За суми отпреди 2026 г. разделете левовете на 1,95583.</p>
          <p>За другите държави лихвите са средните там (<TableRef id="bank-rates-eu" lang={lang} />), а цените са от <Ref set="prc_hicp_minr">Евростат</Ref>. Данъците върху лихвите не са извадени, а в повечето държави ги има.</p>
        </>
      ) : (
        <>
          <p>
            The sum grows with average interest rates in Bulgaria: on instant-access accounts (<Credit of={["sav-overnight-rate"]} lang={lang} />) or on new term deposits (<Credit of={["sav-term-rate"]} lang={lang} />), with the deposit renewed every year at the rate of that time. We then divide it by the change in consumer prices (<Credit of={["hicp-total"]} lang={lang} />).
          </p>
          <p>Bank fees are left out, and so is the tax on interest that was charged until March 2022. Your bank may have paid more or less than average. For sums from before 2026, divide lev by 1.95583.</p>
          <p>For other countries the rates are the averages there (<TableRef id="bank-rates-eu" lang={lang} />) and prices come from <Ref set="prc_hicp_minr">Eurostat</Ref>. Taxes on interest are not taken off, though most countries have them.</p>
        </>
      ),
    };
  },
  home(lang) {
    const bg = lang === "bg";
    return {
      body: <HomeTool lang={lang} {...homeData()} />,
      method: bg ? (
        <>
          <p>
            Банките спазват три граници на Българската народна банка: кредитът е до определен дял от стойността на жилището, всички вноски по кредити са до определен дял от дохода, а срокът е до 30 години. На 7 декември 2026 г. БНБ <a className="underline underline-offset-2" href="https://banker.bg/2026/12/07/bnb-krediti-obezpecheni-s-zhilisthni-imoti/" target="_blank" rel="noreferrer">реши да ги затегне</a> от 1 февруари 2027 г. Взимаме по-малкия от двата възможни кредита и добавяме спестяванията ви.
          </p>
          <p>Началната лихва е средната по новите жилищни кредити (<Credit of={["mortgage-rate"]} lang={lang} />), вноските са равни. Банката гледа своята оценка на жилището, а не цената, може да откаже и по-малка сума, а за малка част от кредитите може да направи изключение.</p>
          <p>Данъкът при покупката, нотариусът, застраховките и таксите не са включени. Оставете за тях няколко процента от цената. Това е сметка по правилата, а не съвет колко да заемете.</p>
          <p>Лихвите в другите държави са средните по новите жилищни кредити там (<TableRef id="bank-rates-eu" lang={lang} />). Не сравняваме цените на жилищата и правилата на другите централни банки.</p>
        </>
      ) : (
        <>
          <p>
            Banks follow three limits set by the Bulgarian National Bank: the loan is capped as a share of the home&apos;s value, all loan payments as a share of income, and the term at 30 years. On 7 December 2026 the bank <a className="underline underline-offset-2" href="https://banker.bg/2026/12/07/bnb-krediti-obezpecheni-s-zhilisthni-imoti/" target="_blank" rel="noreferrer">decided to tighten them</a> from 1 February 2027. We take the smaller of the two possible loans and add your savings.
          </p>
          <p>The starting rate is the average on new housing loans (<Credit of={["mortgage-rate"]} lang={lang} />), with equal payments. A bank goes by its own valuation of the home, not the price, may refuse a smaller sum too, and can make an exception for a small part of its loans.</p>
          <p>Purchase tax, notary, insurance and fees are not included. Set aside a few percent of the price for them. This applies the rules; it is not advice on how much to borrow.</p>
          <p>Rates in other countries are the averages on new home loans there (<TableRef id="bank-rates-eu" lang={lang} />). Home prices and other central banks&apos; rules are not compared.</p>
        </>
      ),
    };
  },
  retirement(lang) {
    const bg = lang === "bg";
    const law = <a className="underline underline-offset-2" href="https://lex.bg/laws/ldoc/1597824512" target="_blank" rel="noreferrer">{bg ? "чл. 68 от Кодекса за социално осигуряване" : "article 68 of the Social Insurance Code"}</a>;
    return {
      body: <><RetireTool lang={lang} {...retireData()} /><RetireTables lang={lang} /></>,
      method: bg ? (
        <>
          <p>
            По общия ред ({law}) през 2027 г. жените се пенсионират на 62 години и 8 месеца с 37 години стаж, а мъжете на 64 години и 10 месеца с 40 години. Възрастта расте всяка година и стига 65 за мъжете през 2029 г. и за жените през 2037 г. С поне 15 години действителен стаж пенсия има и на 67. Търсим първия месец, в който имате и възрастта, и стажа, ако работите без друго прекъсване освен посоченото.
          </p>
          <p>За тежък труд (първа и втора категория), учители, военни и хора с увреждания има други, обикновено по-ранни срокове. Не смятаме размера на пенсията. Окончателно решава НОИ.</p>
          <p>Годините след пенсията са от таблицата за смъртност (<TableRef id="life-table-sex" lang={lang} />).</p>
          <p>Възрастта, на която хората в другите държави са получили първата си пенсия, е от анкета през {pensionAbroad().startYear} г. сред хора на 50–74 години (<Ref set="lfso_23pens03">Евростат</Ref>). Годините живот след нея са за {pensionAbroad().lifeYear} г. (<Ref set="demo_mlexpec">Евростат</Ref>). Не показваме какво гласят законите там.</p>
        </>
      ) : (
        <>
          <p>
            Under the general rules ({law}), in 2027 women retire at 62 years and 8 months with 37 years of contributions, and men at 64 years and 10 months with 40. The age rises every year and reaches 65 for men in 2029 and for women in 2037. With at least 15 years of actual contributions a pension is also available at 67. We look for the first month when you have both the age and the contributions, if you work without any break beyond the one you set.
          </p>
          <p>Heavy work (first and second category), teachers, the military and people with disabilities have other, usually earlier, terms. We do not work out the size of the pension. The final word is the National Social Security Institute&apos;s.</p>
          <p>Years after retirement come from the life table (<TableRef id="life-table-sex" lang={lang} />).</p>
          <p>The age at which people in other countries got their first pension comes from a {pensionAbroad().startYear} survey of people aged 50 to 74 (<Ref set="lfso_23pens03">Eurostat</Ref>). Years of life after it are for {pensionAbroad().lifeYear} (<Ref set="demo_mlexpec">Eurostat</Ref>). We do not show what the law says there.</p>
        </>
      ),
    };
  },
  district(lang) {
    const bg = lang === "bg";
    const links = (
      <>
        <TableRef id="wage-district" lang={lang} />, <TableRef id="income-district" lang={lang} />, <Credit of={["reg-gdp-bg411", "pop-district-bg411", "nsi-permits-district-bg411", "tour-district-bg411"]} lang={lang} />
      </>
    );
    return {
      body: <DistrictTool lang={lang} data={districtData(lang)} />,
      method: bg ? (
        <>
          <p>Подреждаме 28-те области по всеки показател, от най-високата към най-ниската стойност. Първо място значи „най-много“, не непременно „най-добре“. Източници: {links}.</p>
          <p>Заплатите се броят там, където е работното място, а доходите там, където живеят хората. Цените също са различни, затова по-ниска заплата не значи непременно по-беден живот. Доходите по области идват от извадка и малките разлики може да са случайни. Разрешеното жилище още не е построено.</p>
          <p>За целите държави данните са от Евростат: <Ref set="nama_10_pc">БВП</Ref>, <Ref set="demo_pjan">население</Ref>, <Ref set="tour_occ_ninat">нощувки</Ref>, <Ref set="ilc_di01">доходи</Ref>. Заплатите там са само за пълен работен ден, а ръстът им е за час работа и в парите на държавата, затова сравнението с областите е приблизително. За новите жилища няма сравнимо число.</p>
        </>
      ) : (
        <>
          <p>We rank the 28 districts on each measure from the highest value to the lowest. First place means “most”, not necessarily “best”. Sources: {links}.</p>
          <p>Pay is counted where the job is, incomes where people live. Prices differ too, so lower pay does not always mean a poorer life. District incomes come from a sample, and small differences may be chance. A permitted home is not yet built.</p>
          <p>Figures for whole countries come from Eurostat: <Ref set="nama_10_pc">GDP</Ref>, <Ref set="demo_pjan">population</Ref>, <Ref set="tour_occ_ninat">nights</Ref>, <Ref set="ilc_di01">incomes</Ref>. Pay there covers full-time work only, and its growth is per hour and in the country&apos;s own money, so the comparison with districts is approximate. There is no comparable figure for new homes.</p>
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
          Старата заплата се умножава по промяната в потребителските цени между двата месеца (<Credit of={["hicp-total"]} lang={lang} />). Това е средната кошница за страната. Ако харчите повече за храна или наем, вашата инфлация е друга. За другите държави цените са от <Ref set="prc_hicp_minr">Евростат</Ref>, а заплатите са за час работа (<Ref set="lc_lci_r2_q">Евростат</Ref>), до последното тримесечие с данни.
        </p>
      ) : (
        <p>
          Your old pay is multiplied by the change in consumer prices between the two months (<Credit of={["hicp-total"]} lang={lang} />). That is the average basket for the country. If you spend more on food or rent, your own inflation differs. For other countries prices come from <Ref set="prc_hicp_minr">Eurostat</Ref> and pay is per hour worked (<Ref set="lc_lci_r2_q">Eurostat</Ref>), up to the latest quarter with data.
        </p>
      ),
    };
  },
  household(lang) {
    const bg = lang === "bg";
    const { points, survey, income, europe } = householdData();
    const incomes = Number(survey) - 1;
    return {
      body: <HouseholdTool lang={lang} points={points} income={income} europe={europe} />,
      method: bg ? (
        <>
          <p>
            Голям дом харчи повече, но не толкова пъти повече. Затова официалната статистика брои първия възрастен за 1, всеки следващ над 14 години за 0,5 и всяко дете за 0,3, и дели дохода на сбора. Сравняваме резултата с публикуваните граници на доходите (<Ref set="ilc_di01">Евростат / НСИ</Ref>).
          </p>
          <p>Границите са от изследването през {survey} г. и отразяват доходите през {incomes} г. Оттогава доходите растат, затова с днешни пари излизате малко по-нагоре, отколкото сте.</p>
          <p>Броят се всички пари след данъци: заплати, пенсии, помощи, наеми. Линията на бедност е 60% от медианния доход, тоест от дохода на човека точно по средата.</p>
          <p>За другите държави числата са от същото изследване (<Ref set="ilc_di01">Евростат</Ref>). „Какво купуват“ превръща сумите по българските цени (<Ref set="prc_ppp_ind_1">Евростат</Ref>).</p>
        </>
      ) : (
        <>
          <p>
            A bigger household spends more, but not proportionally more. So official statistics count the first adult as 1, everyone else over 14 as 0.5 and each child as 0.3, and divide income by the sum. We compare the result with the published income cut-offs (<Ref set="ilc_di01">Eurostat / NSI</Ref>).
          </p>
          <p>The cut-offs come from the {survey} survey and reflect incomes in {incomes}. Incomes have grown since, so in today&apos;s money you come out a little higher than you are.</p>
          <p>Count all money after tax: wages, pensions, benefits, rents. The poverty line is 60% of the median income, that is, the income of the person exactly in the middle.</p>
          <p>Figures for other countries come from the same survey (<Ref set="ilc_di01">Eurostat</Ref>). “What it buys” converts amounts to Bulgarian prices (<Ref set="prc_ppp_ind_1">Eurostat</Ref>).</p>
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
          Населението по възраст е към 1 януари (<Ref set="demo_pjan">Евростат / НСИ</Ref>), родените са по години (<Credit of={["pop-births"]} lang={lang} />), а оставащите години живот са по таблицата за смъртност (<Ref set="demo_mlexpec">demo_mlexpec</Ref>): средно за мъже и жени, ако смъртността остане като днешната. Хората по възраст в другите държави са от същия източник.
        </p>
      ) : (
        <p>
          Population by age is for 1 January (<Ref set="demo_pjan">Eurostat / NSI</Ref>), births are by year (<Credit of={["pop-births"]} lang={lang} />), and remaining years of life come from the life table (<Ref set="demo_mlexpec">demo_mlexpec</Ref>): the average for men and women if mortality stays as it is today. Ages in other countries come from the same source.
        </p>
      ),
    };
  },
};
