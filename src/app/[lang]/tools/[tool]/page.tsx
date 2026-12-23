import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Credit } from "@/components/Credit";
import { GenerationTool } from "@/components/tools/GenerationTool";
import { DistrictTool } from "@/components/tools/DistrictTool";
import { HomeTool } from "@/components/tools/HomeTool";
import { HouseholdTool } from "@/components/tools/HouseholdTool";
import { InflationTool } from "@/components/tools/InflationTool";
import { PayTool } from "@/components/tools/PayTool";
import { RaiseTool } from "@/components/tools/RaiseTool";
import { RetireTool } from "@/components/tools/RetireTool";
import { SavingsTool } from "@/components/tools/SavingsTool";
import { TaxTool } from "@/components/tools/TaxTool";
import { ToolList } from "@/components/ToolList";
import { fmt, formatPeriod } from "@/lib/format";
import { alternates, isLocale, locales, type Locale } from "@/lib/i18n";
import { PAYROLL } from "@/lib/pay";
import { getTable } from "@/lib/data";
import { FUEL_EXCISE } from "@/lib/tax";
import { EU } from "@/lib/europe";
import { BUDGET, TOOLS, districtData, europeData, generationData, homeData, householdData, inflationData, payData, raiseData, retireData, savingsData, taxData, toolBySlug, type ToolSlug } from "@/lib/tools";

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

const TableRef = ({ id, lang }: { id: string; lang: Locale }) => {
  const s = getTable(id)!.source;
  return <a className="underline underline-offset-2" href={s.url} target="_blank" rel="noreferrer">{s.name[lang]}{s.dataset ? ` (${s.dataset})` : ""}</a>;
};

const CONTENT: Record<ToolSlug, (lang: Locale) => { body: React.ReactNode; method: React.ReactNode }> = {
  pay(lang) {
    const bg = lang === "bg";
    const d = payData(lang);
    const e = europeData();
    const behind = e.behind.map((b) => `${EU[b.code][lang]} (${formatPeriod(b.last, lang)})`).join(", ");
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
          <p>
            За останалите държави от ЕС взимаме същото изследване от октомври {e.surveyYear} г. (<Ref set="earn_ses_monthly">Евростат</Ref>), само за пълен работен ден, защото на Запад много хора работят на непълен. Преместваме го до {formatPeriod(e.quarter, lang)} с ръста на заплатите за час (<Ref set="lc_lci_r2_q">Евростат</Ref>) и валутния курс.{behind && ` Последни данни с по-стара дата, продължени с ръста за целия ЕС: ${behind}.`} Известни са само три точки на държава, затова в двата края на редицата оценката е груба.
          </p>
          <p>
            „На ръка“ навън е за човек без деца по данъците през {e.taxYear} г. (<Ref set="earn_nt_net">Евростат</Ref>). „Според цените“ превръща сумите с разликата в цените за домакинствата през {e.priceYear} г. (<Ref set="prc_ppp_ind_1">Евростат</Ref>). Тя е средна за страната: в големите градове, най-вече за наем, животът е по-скъп.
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
          <p>
            For the other EU countries we take the same survey of October {e.surveyYear} (<Ref set="earn_ses_monthly">Eurostat</Ref>), full-time workers only, because in the West many people work part-time. We move it to {formatPeriod(e.quarter, lang)} with the growth of hourly wages (<Ref set="lc_lci_r2_q">Eurostat</Ref>) and the exchange rate.{behind && ` Latest figures of an older date, carried on with growth in the whole EU: ${behind}.`} Only three points per country are known, so at both ends of the line the estimate is rough.
          </p>
          <p>
            Take-home pay abroad is for a single person without children under {e.taxYear} taxes (<Ref set="earn_nt_net">Eurostat</Ref>). “By what it buys” converts the sums with the difference in household prices in {e.priceYear} (<Ref set="prc_ppp_ind_1">Eurostat</Ref>). That is a country average: large cities, rents above all, cost more.
          </p>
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
        </>
      ) : (
        <>
          <p>
            We take what you spend today and work out what the same shopping cost at the start of the period, from the prices of each group ({link}). The difference is your inflation. The average basket is worked out the same way with the official weights (<Ref set="prc_hicp_iw">Eurostat / NSI</Ref>), brought to today&apos;s prices, so it can differ slightly from published inflation, where the weights change every year.
          </p>
          <p>Prices are averages for the country and for the whole group. If you shop elsewhere or buy dearer brands, yours may have moved differently. Loan payments are not part of consumer prices. Rent weighs little in the average basket because most people own their home.</p>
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
        </>
      ) : (
        <>
          <p>
            The sum grows with average interest rates in Bulgaria: on instant-access accounts (<Credit of={["sav-overnight-rate"]} lang={lang} />) or on new term deposits (<Credit of={["sav-term-rate"]} lang={lang} />), with the deposit renewed every year at the rate of that time. We then divide it by the change in consumer prices (<Credit of={["hicp-total"]} lang={lang} />).
          </p>
          <p>Bank fees are left out, and so is the tax on interest that was charged until March 2022. Your bank may have paid more or less than average. For sums from before 2026, divide lev by 1.95583.</p>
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
        </>
      ) : (
        <>
          <p>
            Banks follow three limits set by the Bulgarian National Bank: the loan is capped as a share of the home&apos;s value, all loan payments as a share of income, and the term at 30 years. On 7 December 2026 the bank <a className="underline underline-offset-2" href="https://banker.bg/2026/12/07/bnb-krediti-obezpecheni-s-zhilisthni-imoti/" target="_blank" rel="noreferrer">decided to tighten them</a> from 1 February 2027. We take the smaller of the two possible loans and add your savings.
          </p>
          <p>The starting rate is the average on new housing loans (<Credit of={["mortgage-rate"]} lang={lang} />), with equal payments. A bank goes by its own valuation of the home, not the price, may refuse a smaller sum too, and can make an exception for a small part of its loans.</p>
          <p>Purchase tax, notary, insurance and fees are not included. Set aside a few percent of the price for them. This applies the rules; it is not advice on how much to borrow.</p>
        </>
      ),
    };
  },
  retirement(lang) {
    const bg = lang === "bg";
    const law = <a className="underline underline-offset-2" href="https://lex.bg/laws/ldoc/1597824512" target="_blank" rel="noreferrer">{bg ? "чл. 68 от Кодекса за социално осигуряване" : "article 68 of the Social Insurance Code"}</a>;
    return {
      body: <RetireTool lang={lang} {...retireData()} />,
      method: bg ? (
        <>
          <p>
            По общия ред ({law}) през 2027 г. жените се пенсионират на 62 години и 8 месеца с 37 години стаж, а мъжете на 64 години и 10 месеца с 40 години. Възрастта расте всяка година и стига 65 за мъжете през 2029 г. и за жените през 2037 г. С поне 15 години действителен стаж пенсия има и на 67. Търсим първия месец, в който имате и възрастта, и стажа, ако работите без друго прекъсване освен посоченото.
          </p>
          <p>За тежък труд (първа и втора категория), учители, военни и хора с увреждания има други, обикновено по-ранни срокове. Не смятаме размера на пенсията. Окончателно решава НОИ.</p>
          <p>Годините след пенсията са от таблицата за смъртност (<TableRef id="life-table-sex" lang={lang} />).</p>
        </>
      ) : (
        <>
          <p>
            Under the general rules ({law}), in 2027 women retire at 62 years and 8 months with 37 years of contributions, and men at 64 years and 10 months with 40. The age rises every year and reaches 65 for men in 2029 and for women in 2037. With at least 15 years of actual contributions a pension is also available at 67. We look for the first month when you have both the age and the contributions, if you work without any break beyond the one you set.
          </p>
          <p>Heavy work (first and second category), teachers, the military and people with disabilities have other, usually earlier, terms. We do not work out the size of the pension. The final word is the National Social Security Institute&apos;s.</p>
          <p>Years after retirement come from the life table (<TableRef id="life-table-sex" lang={lang} />).</p>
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
        </>
      ) : (
        <>
          <p>We rank the 28 districts on each measure from the highest value to the lowest. First place means “most”, not necessarily “best”. Sources: {links}.</p>
          <p>Pay is counted where the job is, incomes where people live. Prices differ too, so lower pay does not always mean a poorer life. District incomes come from a sample, and small differences may be chance. A permitted home is not yet built.</p>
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
    const { points, survey, income } = householdData();
    const incomes = Number(survey) - 1;
    return {
      body: <HouseholdTool lang={lang} points={points} income={income} />,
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
