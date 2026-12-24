import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Credit } from "@/components/Credit";
import { PageMap } from "@/components/PageMap";
import { isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { asset } from "@/lib/asset";
import { allSeries } from "@/lib/data";
import { formatPeriod } from "@/lib/format";
import { Accuracy } from "@/components/Accuracy";
import { Disclaimer } from "@/components/Disclaimer";

export async function generateMetadata({ params }: PageProps<"/[lang]/methodology">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(
    lang,
    "methodology",
    lang === "bg"
      ? { title: "Методология: източници, прогнози и точност", description: "Откъде идват данните за България, как се правят прогнозите и колко точни са били досега." }
      : { title: "Methodology: sources, forecasts and accuracy", description: "Where the data on Bulgaria come from, how the forecasts are made, and how accurate they have been." },
  );
}

export default async function Methodology({ params }: PageProps<"/[lang]/methodology">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg";
  const series = allSeries().filter((s) => !s.unlisted).sort((a, b) => (a.group ?? "").localeCompare(b.group ?? "") || a.id.localeCompare(b.id));
  const helped = series.filter((s) => s.forecast?.indicators?.kind === "variables");
  const biased = series.filter((s) => s.forecast?.indicators?.kind === "bias");
  const steps = bg
    ? [
        { title: "Гледаме накъде вървят числата", text: "Компютърът намира посоката от последните години и какво се повтаря всяка година. Нощувките например винаги скачат през лятото." },
        { title: "Питаме и другите показатели", text: `Инфлация, лихви, заплати, кредити и още. Използваме ги само там, където в миналото са правели прогнозата по-точна. В момента това са ${helped.length} прогнози.` },
        { title: "Смятаме бъдещето хиляди пъти", text: "Всеки път добавяме изненади, каквито е имало и преди. Едни сметки свършват по-високо, други по-ниско." },
        { title: "Показваме средата и границите", text: "Златното число е медианата: половината сметки дават повече, половината по-малко. „Вероятно между“ са границите, в които попадат 8 от 10 сметки. Колкото по-далеч са една от друга, толкова по-несигурно е бъдещето." },
        { title: "Проверяваме се", text: "Правим същата прогноза за минали години и гледаме с колко сме сгрешили. Резултатите са в таблицата по-долу." },
      ]
    : [
        { title: "We look at where the numbers are heading", text: "The computer finds the direction of recent years and whatever repeats every year. Hotel nights, for example, always jump in summer." },
        { title: "We ask the other statistics too", text: `Inflation, interest rates, pay, lending and more. We use them only where they made the forecast more accurate in the past. Right now that is ${helped.length} forecasts.` },
        { title: "We calculate the future thousands of times", text: "Each time we add surprises of the kind there have been before. Some runs end higher, others lower." },
        { title: "We show the middle and the bounds", text: "The gold number is the median: half the runs give more, half give less. “Likely between” gives the bounds that hold 8 out of 10 runs. The further apart they are, the less certain the future." },
        { title: "We check ourselves", text: "We make the same forecast for past years and see how far off we were. The results are in the table below." },
      ];
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-14 px-5 pt-10 sm:px-8 lg:pt-14">
      <header className="space-y-4">
        <h1 className="t-h1">{bg ? "Откъде идват числата" : "Where the numbers come from"}</h1>
        <P>
          {bg
            ? "Водещи са измерените данни от официалната статистика, показани както са публикувани. Прогнозите са наши и стоят отделно от тях. Кодът и данните са публични и всичко може да се провери."
            : "Measured official statistics come first, shown as published. The forecasts are ours and are kept apart from them. The code and data are public, so everything can be checked."}
        </P>
      </header>

      <section className="space-y-4">
        <h2 className="t-h2">{bg ? "Как да четете цветовете" : "How to read the colours"}</h2>
        <ul className="measure space-y-2 text-ink-muted">
          <li><b className="text-ink">{bg ? "Тъмна линия" : "Dark line"}</b>: {bg ? "измерено (светла линия в тъмната тема)." : "measured (a light line in the dark theme)."}</li>
          <li><b className="text-gold-text">{bg ? "Златно" : "Gold"}</b>: {bg ? "прогноза. Можете да я скриете от всяка графика." : "forecast. You can hide it on any chart."}</li>
          <li><b className="text-good">{bg ? "Зелено" : "Green"}</b> {bg ? "и" : "and"} <b className="text-bad">{bg ? "червено" : "red"}</b>: {bg ? "промяна към по-добро или по-лошо, а не просто нагоре или надолу. По-висока безработица е червена, по-ниска е зелена. Поскъпването на жилищата е зелено, защото повечето домакинства живеят в собствен дом, но за купувачите то е лоша новина. Където няма ясно добра посока, няма и цвят." : "a change for the better or worse, not simply up or down. Higher unemployment is red, lower is green. Rising house prices are green because most households own their home, though for buyers they are bad news. Where neither direction is clearly good, there is no colour."}</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="t-h2">{bg ? "Инструментите" : "The tools"}</h2>
        <P>
          {bg ? "Сметките стават на вашето устройство и въведеното не се изпраща никъде. Под всеки " : "They calculate on your device and nothing you enter is sent anywhere. Each "}
          <a href={asset(`/${lang}/tools/`)} className="text-ink underline underline-offset-2">{bg ? "инструмент" : "tool"}</a>
          {bg ? " пише как е сметнат. Мястото по заплата е оценка, защото пълното разпределение на заплатите не се публикува." : " explains its own method. The pay ranking is an estimate, because the full distribution of pay is not published."}
        </P>
      </section>

      <section className="space-y-4">
        <h2 className="t-h2">{bg ? "Медианно или средно?" : "Median or average?"}</h2>
        <P>
          {bg
            ? "Подредете 100 работещи по заплата, от най-ниската към най-високата. Медианната заплата е точно по средата: 50 души получават повече и 50 по-малко. Средната е друго: събираме всички заплати и делим на 100. Няколко много високи заплати стигат, за да я вдигнат, затова тя обикновено е над медианната. Когато искате да знаете как живее обикновеният човек, гледайте медианната."
            : "Line up 100 workers by pay, from lowest to highest. The median wage is exactly in the middle: 50 people earn more and 50 earn less. The average is something else: add up all the pay and divide by 100. A few very high salaries are enough to pull it up, so it is usually above the median. To see how an ordinary person lives, look at the median."}
        </P>
      </section>

      <h2 className="t-h1">{bg ? "Как работят прогнозите" : "How the forecasts work"}</h2>

      <ol className="measure space-y-5">
        {steps.map((x, i) => (
          <li key={x.title} className="flex gap-4">
            <span className="text-2xl font-extrabold leading-tight text-gold-text" aria-hidden>{i + 1}</span>
            <div className="space-y-1">
              <h3 className="font-bold">{x.title}</h3>
              <p className="text-ink-muted">{x.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className="space-y-4">
        <h2 className="t-h2">{bg ? "Какво не могат" : "What they cannot do"}</h2>
        <P>
          {bg
            ? "Прогнозата познава само миналото. Нов закон, криза, война или внезапна промяна в настроенията ще я изненадат. При жилищата най-несигурен е шансът за спад, защото проверяваме прогнозата върху години, в които цените само са растели."
            : "A forecast knows only the past. A new law, a crisis, a war or a sudden change of mood will catch it out. For homes, the least certain figure is the chance of a fall, because the years we test the forecast on are years when prices only rose."}
        </P>
      </section>

      <section className="space-y-4">
        <h2 className="t-h2">{bg ? "Колко точни са били" : "How accurate they have been"}</h2>
        <P>
          {bg
            ? "Връщаме се до 12 пъти назад, правим прогноза само с известното тогава и я сравняваме с това, което после се случи."
            : "We go back up to 12 times, make the forecast with only what was known then, and compare it with what happened next."}
        </P>
        <Accuracy lang={lang} series={allSeries()} />
      </section>

      <details className="rounded-xl bg-surface px-5 py-4">
        <summary className="cursor-pointer font-bold">{bg ? "Техническо описание на моделите" : "Technical description of the models"}</summary>
        <div className="mt-6 space-y-10">
        <section className="space-y-4">
          <h3 className="t-h2">{bg ? "1. Трендов модел (за всяка прогноза)" : "1. Trend model (every forecast)"}</h3>
          <P>
            {bg
              ? "Два прости модела върху логаритъма на стойностите, след премахване на сезонността (сезонният профил може да се променя с годините, затова за прогнозата се ползва този от последните години): експоненциално изглаждане със затихващ тренд и случайно блуждаене с дрейф от последните три години. Средната им стойност е точковата прогноза. Несигурността идва от 2000 симулирани пътя с исторически грешки, като ширината на лентите е калибрирана така, че в миналото 80% лентата да е съдържала поне 75% от реалните стойности."
              : "Two simple models on the logarithm of the values, after removing seasonality (the seasonal profile may change over the years, so the forecast uses the profile of recent years): exponential smoothing with a damped trend, and a random walk with drift from the last three years. Their average is the point forecast. Uncertainty comes from 2,000 simulated paths using past errors, with band width calibrated so that in the past the 80% band held at least 75% of actual outcomes."}
          </P>
        </section>

        <section className="space-y-4">
          <h3 className="t-h2">{bg ? "Подготовка на данните за модела" : "Preparing data for the model"}</h3>
          <P>
            {bg
              ? "Графиките винаги показват данните точно както са публикувани. Само за изчисляване на прогнозата: кратки липси (до 6 месеца) се попълват от същия период година по-рано, коригиран с изменението на съседните месеци; еднократни шокове като COVID-19 (март 2020 – декември 2021 г. при туризма) се заменят с плавен преход между годината преди и годината след тях; а стойност, която е над 3 пъти различна и от същия период година преди, и година след това, се приема за вероятна грешка в източника и не се използва. Всяко такова действие е записано в описанието на метода и отбелязано на страницата."
              : "Charts always show the data exactly as published. For computing forecasts only: short gaps (up to 6 months) are filled from the same period a year earlier, adjusted by the change in neighbouring months; one-off shocks such as COVID-19 (March 2020 to December 2021 for tourism) are replaced by a smooth bridge between the year before and the year after; and a value more than 3 times off both the same period a year before and a year after is treated as a likely source error and not used. Each such step is recorded in the method description and flagged on the page."}
          </P>
        </section>

        <section className="space-y-4">
          <h3 className="t-h2">{bg ? "2. Всички показатели заедно" : "2. All the statistics together"}</h3>
          <P>
            {bg
              ? `Трендът познава само миналото на самия показател. Затова за всяка месечна и тримесечна прогноза проверяваме и останалите показатели на сайта: инфлация, лихви, кредити, заплати, безработица, строителство, продажби, туризъм, икономически нагласи в България и ЕС и други. Моделът търси какво се е случвало с тях, преди трендът да сгреши нагоре или надолу, и поправя днешната прогноза според днешните им стойности.`
              : `The trend knows only a series' own past. So for every monthly and quarterly forecast we also test the other statistics on the site: inflation, interest rates, lending, wages, unemployment, construction, sales, tourism, economic sentiment in Bulgaria and the EU, and more. The model looks at how they were moving before the trend turned out too low or too high, and adjusts today's forecast by how they are moving now.`}
          </P>
          <P>
            {bg
              ? `С толкова много показатели е лесно да се намерят случайни съвпадения. Затова влиянието им е силно ограничено, всяка проверка ползва само грешките, известни към онзи момент, и поправката остава само ако е намалила грешката в миналото и е по-добра от просто „трендът обичайно подценява с толкова“. В момента те помагат в ${helped.length} прогнози; в още ${biased.length} е достатъчна простата поправка, а в останалите не подобряват нищо и не се ползват. Понеже изборът и оценката стъпват на едни и същи минали моменти, показаната точност при тези прогнози може да е леко по-оптимистична. Годишните данни и цените по градове имат твърде кратка история за тази проверка.`
              : `With this many statistics it is easy to find coincidences. So their influence is strongly limited, each test uses only the misses known at that time, and an adjustment stays only if it lowered past error and beats simply saying "the trend usually runs this much too low". Right now they help in ${helped.length} forecasts; in ${biased.length} more the simple adjustment is enough; in the rest they improve nothing and are not used. Because the choice and the score rely on the same past dates, the accuracy shown for these forecasts may be slightly optimistic. Yearly data and city house prices have too short a history for this test.`}
          </P>
          {helped.length > 0 && (
            <P>
              {bg ? "Помагат при: " : "They help with: "}
              {helped.map((s) => s.title[lang]).join("; ")}.
            </P>
          )}
        </section>

        <section className="space-y-4">
          <h3 className="t-h2">{bg ? "3. Няколко модела и сценарии (цени на жилищата и лихви)" : "3. Several models and scenarios (house prices and mortgage rates)"}</h3>
          <P>
            {bg
              ? "Тук един модел не стига, затова смесваме няколко с еднаква тежест. Простата средна трудно се побеждава: тежести, изчислени от десетина минали момента, са повече шум, отколкото знание. От общите симулирани пътища броим колко завършват във всеки сценарий и така получаваме вероятностите. Точността се мери за сместа, не за най-добрия ѝ участник."
              : "One model is not enough here, so we mix several with equal weight. The simple average is hard to beat: weights fitted to a dozen past dates are more noise than knowledge. We count how many of the pooled simulated paths end in each scenario, and that gives the probabilities. Accuracy is measured for the mix, not for its best member."}
          </P>
          <P>
            <b className="text-ink">{bg ? "Модел с фактори (цени за страната). " : "Driver model (national prices). "}</b>
            {bg
              ? "Тримесечното изменение на реалните цени се обяснява с инерцията им, новите ипотечни кредити, лихвата, разрешенията за строеж, реалния ръст на разходите за труд и разрива в достъпността (цени спрямо заплати, сравнено с дългосрочната им връзка). Коефициентите са от ridge регресия. Бъдещите стойности на факторите и инфлацията идват от трендовия модел."
              : "The quarterly change in real prices is explained by their momentum, new mortgage lending, the interest rate, building permits, real growth in labour costs and an affordability gap (prices relative to wages, against their long-run relation). Coefficients come from ridge regression. Future driver values and inflation come from the trend model."}
          </P>
          <P>
            <b className="text-ink">{bg ? "Модел „Европа“ (цени за страната и градовете). " : "Europe model (national and city prices). "}</b>
            {bg
              ? "Учи се от около двадесет европейски пазара, за които има и цени, и брой сделки. Средният път идва от досегашния ръст на цените. Сделките определят риска: най-голяма тежест получават моментите, в които продажбите са се движили като сегашните. Проверихме и по-простото „по-малко сделки, значи по-ниски цени“. То не направи прогнозата по-точна, а този подход намали общата грешка с около 5% и грешката при лошите сценарии с около 13%. Идеята е близка до „цени на жилищата под риск“ на МВФ. За старите и новите жилища в градовете се ползват общите сделки в града."
              : "It learns from some twenty European markets that publish both prices and the number of sales. The central path comes from recent price growth. Sales shape the risk: moments when sales were moving as they are now count most. We also tried the simpler \"fewer sales, so lower prices\". It did not make the forecast more accurate, while this approach cut the overall error by about 5% and the error in bad scenarios by about 13%. The idea is close to the IMF's \"house prices at risk\". For new and existing homes in cities, total sales in the city are used."}
          </P>
          <P>
            <b className="text-ink">{bg ? "Модел „Еврозона“ (лихви по жилищни кредити). " : "Euro-area model (mortgage rates). "}</b>
            {bg
              ? "Показва каква част от очакваната от пазарите промяна в краткосрочните лихви (по кривата на доходност на ЕЦБ) стига до новите жилищни кредити и колко бързо се възстановява необичайно малка надбавка над Euribor. Оценен е върху 21 държави. В тях сместа „без промяна“ и „като еврозоната“ е грешила по-малко от всеки от двата подхода поотделно."
              : "It shows how much of the change in short-term rates that markets expect (from the ECB yield curve) reaches new housing loans, and how fast an unusually thin margin over Euribor is rebuilt. It is estimated on 21 countries. Across them, a mix of \"no change\" and \"like the euro area\" missed by less than either on its own."}
          </P>
          <P>
            {bg
              ? "Какво не могат: данните за сделките в България започват от 2017 г., а проверките назад попадат в период, в който цените само са растели. Затова тренд моделът почти не допуска спад. Вероятността за него идва главно от модела с фактори, който помни спада след 2008 г., и по-малко от опита на другите държави. Тя е по-несигурна от останалите числа. Съседните тримесечия и държави си приличат, така че случаите са по-малко независими, отколкото изглеждат."
              : "What they cannot do: Bulgarian sales data start in 2017, and the past tests fall in a period when prices only rose. So the trend model barely allows for a fall. Its probability comes mainly from the driver model, which remembers the slump after 2008, and less from other countries' experience. It is less certain than the other figures. Neighbouring quarters and countries resemble each other, so the cases are less independent than they look."}
          </P>
        </section>
        </div>
      </details>

      <section className="space-y-4">
        <h2 className="t-h2">{bg ? "Данни" : "Data"}</h2>
        <p className="measure">
          {bg
            ? "Когато един показател е публикуван и от НСИ, и от Евростат, показваме данните на НСИ. Сверяваме ги с Евростат при всяко обновяване. Ако НСИ не е достъпен, изостава или двете редици се разминават, показваме Евростат. Източникът под всяка графика винаги е този, от който са числата в нея."
            : "When both NSI and Eurostat publish a figure, we show NSI's. We check it against Eurostat at every update. If NSI cannot be reached, falls behind, or the two disagree, we show Eurostat. The source under each chart is always the one its numbers came from."}
        </p>
        <div>
          <table className="stack-table w-full text-left text-sm [--stack:1.6fr_1fr_1fr]">
            <thead className="text-ink-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-4 font-semibold">{bg ? "Показател" : "Series"}</th>
                <th className="py-2 pr-4 font-semibold">{bg ? "Източник" : "Source"}</th>
                <th className="py-2 pr-4 font-semibold">{bg ? "От" : "From"}</th>
                <th className="py-2 font-semibold">{bg ? "Последно" : "Latest"}</th>
              </tr>
            </thead>
            <tbody>
              {series.map((s) => (
                <tr key={s.id} className="border-b border-line">
                  <td className="py-2.5 pr-4">{s.title[lang]}</td>
                  <td data-label={bg ? "Източник" : "Source"} className="py-2.5 pr-4">
                    <Credit of={[s]} lang={lang} />
                  </td>
                  <td data-label={bg ? "От" : "From"} className="py-2.5 pr-4">{formatPeriod(s.observations[0].period, lang)}</td>
                  <td data-label={bg ? "Последно" : "Latest"} className="py-2.5">{formatPeriod(s.observations.at(-1)!.period, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="disclaimer" className="space-y-4">
        <h2 className="t-h2">{bg ? "Важно" : "Important"}</h2>
        <Disclaimer lang={lang} />
      </section>
      <PageMap lang={lang} />
    </main>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="measure text-ink-muted">{children}</p>;
}
