import type { L10n } from "./i18n";
import { DISTRICTS, REGIONS } from "./regions";

/**
 * The site is a hub for Bulgarian official statistics. Each topic is one page.
 * Adding a topic = add series to the ingest adapters + an entry here.
 * Topics with `custom: true` have their own page folder (e.g. housing);
 * the rest render through the generic topic page from `sections`.
 *
 * Questions ask about the present: measured figures lead, the forecast only supports.
 */
export type GroupId = "money" | "economy" | "people";
export const GROUPS: { id: GroupId; title: L10n }[] = [
  { id: "money", title: { bg: "Пари", en: "Money" } },
  { id: "people", title: { bg: "Хора", en: "People" } },
  { id: "economy", title: { bg: "Икономика", en: "Economy" } },
];

/** The figure that stands for the topic, on its card and at the top of its page. */
export type Headline = {
  series: string;
  /** "change": an index, where only its change means something; "level": the value itself */
  mode: "change" | "level";
  /** monthly flows (nights, exports) read better as the total of the last twelve months */
  sum12?: boolean;
  /** what the number is, in a few words */
  label: L10n;
  prefix?: string;
  suffix?: L10n;
  divide?: number;
  decimals?: number;
};

export type Section = {
  title: L10n;
  lead?: L10n;
  series?: string[];
  /** latest values side by side as bars, with an earlier year for comparison */
  bars?: {
    series: string[];
    /** row names in the order of `series`, when the series' own titles are too long */
    labels?: L10n[];
    then: string;
    total?: string;
    note?: L10n;
    /** the total is the full width of the bar and gets its own row, so a bar shows its true share */
    whole?: boolean;
    /** the full width of a bar, e.g. 100 when each figure is a separate share of all people */
    outOf?: number;
    /** what is left of the total after `series`, as a last row */
    rest?: L10n;
    /** keep the order of `series` (e.g. ages) instead of largest first */
    ordered?: boolean;
    /** the same bars per group, picked with buttons; series ids get `-<id>` appended */
    groups?: { all: L10n; label: L10n; items: { id: string; label: L10n }[] };
  };
};

export type Topic = {
  slug: string;
  group: GroupId;
  title: L10n;
  /** the question the page answers, shown on the card */
  question: L10n;
  lead?: L10n;
  headline: Headline;
  custom?: boolean;
  sections?: Section[];
};

/** Age groups for deaths; together they cover everyone once. */
export const DEATH_AGES: { id: string; eurostat: string; label: L10n }[] = [
  { id: "0-14", eurostat: "Y_LT15", label: { bg: "до 14 г.", en: "under 15" } },
  { id: "15-29", eurostat: "Y15-29", label: { bg: "15–29 г.", en: "15–29" } },
  { id: "30-44", eurostat: "Y30-44", label: { bg: "30–44 г.", en: "30–44" } },
  { id: "45-64", eurostat: "Y45-64", label: { bg: "45–64 г.", en: "45–64" } },
  { id: "65-74", eurostat: "Y65-74", label: { bg: "65–74 г.", en: "65–74" } },
  { id: "75-84", eurostat: "Y75-84", label: { bg: "75–84 г.", en: "75–84" } },
  { id: "85", eurostat: "Y_GE85", label: { bg: "85 и повече г.", en: "85 and over" } },
];

const PCT = { bg: "%", en: "%" };
const MLN = { bg: " млн.", en: " million" };
/** The same figure for every district or region, as rows for the bars. */
const places = (id: string, names: Record<string, L10n>) => ({ series: Object.keys(names).map((c) => `${id}-${c.toLowerCase()}`), labels: Object.values(names) });
const BLN = { bg: " млрд.", en: " billion" };

export const topics: Topic[] = [
  {
    slug: "housing",
    group: "money",
    custom: true,
    title: { bg: "Жилища и ипотеки", en: "Housing and mortgages" },
    question: { bg: "Колко поскъпнаха жилищата?", en: "How much have homes gone up?" },
    headline: { series: "hpi-total", mode: "change", label: { bg: "цени на жилищата", en: "house prices" } },
  },
  {
    slug: "prices",
    group: "money",
    title: { bg: "Цени и инфлация", en: "Prices and inflation" },
    question: { bg: "Колко поскъпна животът?", en: "How much dearer is living?" },
    lead: {
      bg: "Хармонизираният индекс на потребителските цени: общо и по групи, които най-много тежат в семейния бюджет.",
      en: "The harmonised index of consumer prices: overall, and the groups that weigh most on a household budget.",
    },
    headline: { series: "hicp-total", mode: "change", label: { bg: "потребителски цени", en: "consumer prices" } },
    sections: [
      { title: { bg: "Общо", en: "Overall" }, series: ["hicp-total"] },
      {
        title: { bg: "По групи", en: "By group" },
        lead: { bg: "Храните и енергията движат усещането за поскъпване.", en: "Food and energy drive how inflation feels." },
        series: ["hicp-food", "hicp-energy", "hicp-utilities", "hicp-services"],
      },
    ],
  },
  {
    slug: "wages",
    group: "money",
    custom: true,
    title: { bg: "Заплати и доходи", en: "Wages and income" },
    question: { bg: "Колко се получава в България?", en: "What do people earn in Bulgaria?" },
    headline: { series: "wage-month", mode: "level", prefix: "€", label: { bg: "средна брутна заплата", en: "average gross monthly wage" } },
  },
  {
    slug: "savings",
    group: "money",
    title: { bg: "Спестявания и кредити", en: "Savings and loans" },
    question: { bg: "Колко пари държим в банката?", en: "How much do we keep in the bank?" },
    lead: {
      bg: "Влоговете и потребителските кредити на домакинствата и лихвите по тях.",
      en: "Household deposits and consumer loans, and the interest on them.",
    },
    headline: { series: "sav-deposits", mode: "level", prefix: "€", divide: 1e3, decimals: 1, suffix: BLN, label: { bg: "спестявания на домакинствата в банките", en: "household savings in banks" } },
    sections: [
      {
        title: { bg: "Къде стоят парите", en: "Where the money sits" },
        lead: { bg: "Повечето пари са по сметки без срок, които почти не носят лихва.", en: "Most of the money is in accounts without a term, which pay almost no interest." },
        series: ["sav-deposits", "sav-overnight", "sav-term"],
      },
      { title: { bg: "Какво носят", en: "What they earn" }, series: ["sav-overnight-rate", "sav-term-rate"] },
      {
        title: { bg: "Потребителски кредити", en: "Consumer loans" },
        lead: { bg: "Без жилищните: те са на страницата за жилища.", en: "Without housing loans, which are on the housing page." },
        series: ["sav-consumer-loans", "sav-consumer-rate"],
      },
    ],
  },
  {
    slug: "pensions",
    group: "money",
    title: { bg: "Пенсии", en: "Pensions" },
    question: { bg: "Кой ще плаща пенсиите?", en: "Who will pay the pensions?" },
    lead: {
      bg: "Колко са възрастните спрямо хората в трудоспособна възраст, колко струват пенсиите и докога работим.",
      en: "How many older people there are for those of working age, what pensions cost, and how long we work.",
    },
    headline: { series: "pen-old-ratio", mode: "level", decimals: 1, label: { bg: "души над 65 г. на всеки 100 в трудоспособна възраст", en: "people aged 65+ for every 100 of working age" } },
    sections: [
      {
        title: { bg: "Колко са пенсионерите", en: "How many pensioners" },
        lead: { bg: "Възрастните стават повече, но хората с пенсия са по-малко, отколкото преди десет години.", en: "There are more older people, yet fewer people receive a pension than ten years ago." },
        series: ["pen-old-ratio", "pen-recipients"],
      },
      {
        title: { bg: "Колко струват", en: "What they cost" },
        lead: { bg: "За десет години разходите в евро са се увеличили над два пъти. Спрямо икономиката растат много по-малко.", en: "In ten years spending in euro has more than doubled. Against the economy it has grown far less." },
        series: ["pen-spending", "pen-spending-gdp"],
      },
      { title: { bg: "Стига ли пенсията", en: "Is the pension enough" }, series: ["pen-pay-ratio", "living-poverty-old"] },
      { title: { bg: "Докога работим", en: "How long we work" }, series: ["pen-work-older", "pen-working-life", "pen-years-left"] },
    ],
  },
  {
    slug: "living",
    group: "money",
    title: { bg: "Бедност и условия на живот", en: "Poverty and living conditions" },
    question: { bg: "Колко хора живеят в бедност?", en: "How many people live in poverty?" },
    lead: {
      bg: "Кой живее под прага на бедност, какво не можем да си позволим и колко доволни сме.",
      en: "Who lives below the poverty line, what we cannot afford, and how satisfied we are.",
    },
    headline: { series: "living-poverty", mode: "level", decimals: 1, suffix: PCT, label: { bg: "от хората живеят под прага на бедност", en: "of people live below the poverty line" } },
    sections: [
      {
        title: { bg: "Под прага", en: "Below the line" },
        lead: { bg: "Тежките лишения намаляват бързо, но делът на бедните почти не се мени: доходите растат, а разликите остават.", en: "Severe hardship is falling fast, but the share of poor people barely moves: incomes grow, and the gaps remain." },
        series: ["living-poverty", "living-poverty-kids", "living-poverty-old", "living-deprived"],
      },
      {
        title: { bg: "Какво не можем да си позволим", en: "What we cannot afford" },
        lead: { bg: "Дял от хората, за които това е непосилно.", en: "Share of people for whom this is out of reach." },
        bars: {
          series: ["living-unexpected", "living-holiday", "living-meat", "energy-cold-homes"],
          labels: [
            { bg: "Неочакван по-голям разход", en: "A larger unexpected bill" },
            { bg: "Една седмица почивка годишно", en: "One week of holiday a year" },
            { bg: "Месо или риба през ден", en: "Meat or fish every other day" },
            { bg: "Топъл дом през зимата", en: "A warm home in winter" },
          ],
          then: "2015",
          outOf: 100,
        },
      },
      { title: { bg: "У дома", en: "At home" }, series: ["living-overcrowded", "living-housing-burden", "living-hard"] },
      { title: { bg: "Как се чувстваме", en: "How we feel" }, series: ["living-satisfaction"] },
    ],
  },
  {
    slug: "finance",
    group: "money",
    title: { bg: "Държавни пари", en: "Public finances" },
    question: { bg: "Колко дължи държавата?", en: "How much does the state owe?" },
    lead: {
      bg: "Дългът, дефицитът и за какво отиват парите, които държавата събира и харчи.",
      en: "The debt, the deficit, and where the money the state collects ends up.",
    },
    headline: { series: "fin-debt", mode: "level", suffix: { bg: "% от БВП", en: "% of GDP" }, decimals: 1, label: { bg: "държавен дълг", en: "government debt" } },
    sections: [
      { title: { bg: "Дълг и дефицит", en: "Debt and deficit" }, series: ["fin-debt", "fin-debt-eur", "fin-balance"] },
      {
        title: { bg: "За какво се харчат", en: "Where it goes" },
        lead: { bg: "Как се разпределят всеки 100 евро държавни разходи.", en: "How every €100 of government spending is split." },
        bars: { series: ["gf10", "gf07", "gf04", "gf09", "gf01", "gf03", "gf02", "gf06", "gf08", "gf05"].map((c) => `fin-spend-${c}`), then: "2015" },
      },
      {
        title: { bg: "Колко голяма е държавата", en: "How big the state is" },
        lead: { bg: "Приходите и разходите на държавата спрямо цялата икономика.", en: "Government revenue and spending against the whole economy." },
        series: ["fin-revenue", "fin-spending"],
      },
    ],
  },
  {
    slug: "population",
    group: "people",
    custom: true,
    title: { bg: "Население", en: "Population" },
    question: { bg: "Колко сме?", en: "How many of us are there?" },
    headline: { series: "pop-total", mode: "level", divide: 1e6, decimals: 2, suffix: MLN, label: { bg: "души живеят в България", en: "people live in Bulgaria" } },
  },
  {
    slug: "family",
    group: "people",
    title: { bg: "Семейство", en: "Family" },
    question: { bg: "Кога създаваме семейство?", en: "When do we start a family?" },
    lead: {
      bg: "На колко години се женим и ставаме родители, колко са сватбите и разводите и как живеем заедно.",
      en: "How old we are when we marry and become parents, how many weddings and divorces there are, and how we live together.",
    },
    headline: { series: "fam-age-women", mode: "level", decimals: 1, suffix: { bg: " г.", en: " years" }, label: { bg: "средна възраст на жените при първи брак", en: "women's average age at first marriage" } },
    sections: [
      { title: { bg: "На каква възраст", en: "At what age" }, series: ["fam-age-women", "fam-age-men", "fam-age-first-child", "fam-leave-home"] },
      { title: { bg: "Сватби и разводи", en: "Weddings and divorces" }, series: ["fam-marriages", "fam-divorces"] },
      {
        title: { bg: "Как живеем", en: "How we live" },
        lead: { bg: "Повечето деца вече се раждат извън брак, а домакинствата стават все по-малки.", en: "Most children are now born outside marriage, and households keep getting smaller." },
        series: ["fam-outside-marriage", "fam-household"],
      },
    ],
  },
  {
    slug: "health",
    group: "people",
    title: { bg: "Здраве", en: "Health" },
    question: { bg: "Живеем ли по-дълго?", en: "Are we living longer?" },
    lead: {
      bg: "Колко живеем и колко от годините са здрави, от какво умираме и кой ни лекува.",
      en: "How long we live and how many of those years are healthy, what we die of, and who treats us.",
    },
    headline: { series: "pop-life-expectancy", mode: "level", decimals: 1, suffix: { bg: " г.", en: " years" }, label: { bg: "очаквана продължителност на живота", en: "life expectancy at birth" } },
    sections: [
      { title: { bg: "Колко живеем", en: "How long we live" }, series: ["pop-life-expectancy", "health-healthy-years", "health-infant"] },
      {
        title: { bg: "От какво умираме", en: "What we die of" },
        lead: { bg: "Починали за годината според основната причина. Осем от десет са на 65 или повече години.", en: "Deaths in the year by main cause. Eight in ten are people aged 65 or over." },
        bars: {
          series: ["health-d-circulatory", "health-d-cancer", "health-d-respiratory", "health-d-digestive", "health-d-external", "health-d-covid"],
          then: "2019",
          total: "health-d-total",
          whole: true,
          rest: { bg: "Всички други причини", en: "All other causes" },
          groups: { all: { bg: "Всички възрасти", en: "All ages" }, label: { bg: "Възраст", en: "Age" }, items: DEATH_AGES },
          note: {
            bg: "„Старост“ не е отделна причина в тази графика. Когато много възрастен човек почине, обикновено се записва болест, най-често на сърцето. 86% от починалите от сърдечносъдови болести са на 65 или повече години. Процентите в графиката са от всички починали в избраната възраст.",
            en: "“Old age” is not a separate cause in this chart. When a very old person dies, a disease is usually recorded, most often of the heart. 86% of those who die of heart and circulatory disease are 65 or over. Percentages in the chart are of all deaths at the chosen age.",
          },
        },
      },
      {
        title: { bg: "На каква възраст умираме", en: "How old we are when we die" },
        lead: { bg: "Починали за годината от всички причини, по възраст.", en: "Deaths in the year from all causes, by age." },
        bars: {
          series: DEATH_AGES.map((a) => `health-d-total-${a.id}`),
          labels: DEATH_AGES.map((a) => a.label),
          then: "2019",
          total: "health-d-total",
          whole: true,
          ordered: true,
          note: { bg: "Процентите са от всички починали.", en: "Percentages are of all deaths." },
        },
      },
      {
        title: { bg: "Кой ни лекува", en: "Who treats us" },
        lead: { bg: "В България има повече лекари, отколкото медицински сестри.", en: "Bulgaria has more doctors than nurses." },
        series: ["health-doctors", "health-nurses", "health-beds", "health-pocket"],
      },
    ],
  },
  {
    slug: "education",
    group: "people",
    title: { bg: "Образование", en: "Education" },
    question: { bg: "Колко от младите имат висше?", en: "How many young people have a degree?" },
    lead: {
      bg: "Колко деца и младежи учат, колко завършват и колко остават извън училище и работа.",
      en: "How many children and young people study, how many finish, and how many are left without school or work.",
    },
    headline: { series: "edu-degree", mode: "level", decimals: 1, suffix: PCT, label: { bg: "от хората на 25–34 г. са висшисти", en: "of people aged 25–34 have a degree" } },
    sections: [
      { title: { bg: "Докъде стигат младите", en: "How far young people get" }, series: ["edu-degree", "edu-leavers", "edu-neet"] },
      {
        title: { bg: "Колко деца учат", en: "How many children study" },
        lead: { bg: "Броят им следва раждаемостта отпреди години.", en: "Their number follows the births of years ago." },
        series: ["edu-kindergarten", "edu-primary", "edu-secondary", "edu-enrolled"],
      },
    ],
  },
  {
    slug: "safety",
    group: "people",
    title: { bg: "Пътища и престъпност", en: "Roads and crime" },
    question: { bg: "По-безопасно ли е?", en: "Is it getting safer?" },
    lead: {
      bg: "Загиналите на пътя и престъпленията, регистрирани от полицията.",
      en: "Deaths on the road, and the crimes recorded by the police.",
    },
    headline: { series: "safe-road-deaths", mode: "level", label: { bg: "загинали на пътя за годината", en: "people killed on the road in the year" } },
    sections: [
      { title: { bg: "На пътя", en: "On the road" }, series: ["safe-road-deaths", "safe-road-injured"] },
      {
        title: { bg: "Престъпления", en: "Crime" },
        lead: { bg: "Само регистрираните от полицията. Когато хората подават по-малко сигнали, числото пада, без да е станало по-безопасно.", en: "Only what the police recorded. When people report less, the number falls without life getting safer." },
        series: ["safe-homicide", "safe-robbery", "safe-burglary", "safe-theft", "safe-fraud"],
      },
    ],
  },
  {
    slug: "environment",
    group: "people",
    title: { bg: "Въздух и природа", en: "Air and nature" },
    question: { bg: "Колко чист е въздухът?", en: "How clean is the air?" },
    lead: {
      bg: "Какво изпускаме във въздуха, колко живота струва и какво правим с отпадъците си.",
      en: "What we release into the air, how many lives it costs, and what we do with our waste.",
    },
    headline: { series: "env-pm25-deaths", mode: "level", label: { bg: "преждевременни смъртни случая заради фин прах, оценка", en: "early deaths from fine dust, estimated" } },
    sections: [
      {
        title: { bg: "Въздухът", en: "The air" },
        lead: { bg: "Над половината фин прах идва от печките и камините в домовете, не от колите.", en: "More than half of the fine dust comes from stoves and fireplaces at home, not from cars." },
        series: ["env-pm25", "env-pm25-homes", "env-sox", "env-nox"],
      },
      {
        title: { bg: "Отпадъците", en: "Waste" },
        lead: { bg: "Изхвърляме повече, а рециклираме по-малко, отколкото преди пет години.", en: "We throw away more and recycle less than five years ago." },
        series: ["env-waste", "env-recycling"],
      },
      { title: { bg: "Морето", en: "The sea" }, series: ["env-bathing"] },
    ],
  },
  {
    slug: "transport",
    group: "people",
    title: { bg: "Коли и пътувания", en: "Cars and travel" },
    question: { bg: "Колко коли караме?", en: "How many cars do we drive?" },
    lead: {
      bg: "Колко са колите и с какво се движат, колко хора летят и колко се возят с влак.",
      en: "How many cars there are and what they run on, how many people fly and how many take the train.",
    },
    headline: { series: "trans-cars", mode: "level", label: { bg: "леки автомобила на 1000 души", en: "passenger cars per 1,000 people" } },
    sections: [
      { title: { bg: "Колите", en: "Cars" }, series: ["trans-cars", "trans-new-cars", "trans-electric"] },
      {
        title: { bg: "С какво се движат", en: "What they run on" },
        lead: { bg: "Дизелът изпревари бензина. Електромобилите растат бързо, но още са под 1% от колите.", en: "Diesel has overtaken petrol. Electric cars are growing fast, but are still under 1% of all cars." },
        bars: {
          series: ["trans-fuel-diesel", "trans-fuel-petrol", "trans-fuel-lpg", "trans-electric"],
          then: "2018",
          note: { bg: "Хибридите се броят към бензина или дизела.", en: "Hybrids are counted under petrol or diesel." },
        },
      },
      { title: { bg: "Самолет, влак и магистрала", en: "Plane, train and motorway" }, series: ["trans-air", "trans-rail", "trans-motorways"] },
      { title: { bg: "Следата във въздуха", en: "The trace in the air" }, series: ["trans-road-ghg"] },
    ],
  },
  {
    slug: "digital",
    group: "people",
    title: { bg: "Интернет и технологии", en: "Internet and technology" },
    question: { bg: "Колко от нас са онлайн?", en: "How many of us are online?" },
    lead: {
      bg: "Кой ползва интернет, какво прави там и колко уверено се справя.",
      en: "Who uses the internet, what they do there, and how well they manage.",
    },
    headline: { series: "digi-online", mode: "level", decimals: 1, suffix: PCT, label: { bg: "от хората на 16–74 г. ползват интернет", en: "of people aged 16–74 use the internet" } },
    sections: [
      { title: { bg: "Кой е онлайн", en: "Who is online" }, series: ["digi-online", "digi-homes", "digi-skills"] },
      {
        title: { bg: "Какво правим онлайн", en: "What we do online" },
        lead: { bg: "Най-много говорим и общуваме.", en: "Mostly we talk and keep in touch." },
        bars: { series: ["digi-calls", "digi-social", "digi-news", "digi-health", "digi-bank", "digi-sell"], then: "2016", outOf: 100 },
      },
      {
        title: { bg: "Пари и услуги", en: "Money and services" },
        lead: { bg: "Онлайн банкирането тръгна късно, но за десет години порасна многократно.", en: "Online banking started late, but has multiplied in ten years." },
        series: ["digi-shop", "digi-bank", "digi-gov"],
      },
      { title: { bg: "Във фирмите", en: "In firms" }, series: ["digi-ai-firms"] },
    ],
  },
  {
    slug: "culture",
    group: "people",
    title: { bg: "Култура", en: "Culture" },
    question: { bg: "Ходим ли на кино, театър и музей?", en: "Do we go to the cinema, theatre and museums?" },
    lead: {
      bg: "Колко са посещенията в кината, театрите, музеите и на концертите и колко книги и вестници излизат.",
      en: "How many visits cinemas, theatres, museums and concerts get, and how many books and newspapers come out.",
    },
    headline: { series: "cul-museums", mode: "level", divide: 1e6, decimals: 1, suffix: MLN, label: { bg: "посещения в музеите за годината", en: "museum visits in the year" } },
    sections: [
      {
        title: { bg: "Посещения", en: "Visits" },
        lead: { bg: "През 2020 г. залите се изпразниха заради COVID-19. Музеите вече са над нивото отпреди, а кината още не са го стигнали.", en: "COVID-19 emptied the halls in 2020. Museums are now above their earlier level, and cinemas have not reached it yet." },
        series: ["cul-cinema", "cul-theatre", "cul-museums", "cul-music"],
      },
      {
        title: { bg: "Книги и вестници", en: "Books and newspapers" },
        lead: { bg: "Излизат повече книги, отколкото преди двайсет години, а вестниците са под половината.", en: "More books come out than twenty years ago, while fewer than half of the newspapers remain." },
        series: ["cul-books", "cul-books-copies", "cul-papers", "cul-papers-copies"],
      },
    ],
  },
  {
    slug: "labour",
    group: "economy",
    title: { bg: "Труд и икономика", en: "Work and the economy" },
    question: { bg: "Има ли работа за всички?", en: "Are there enough jobs?" },
    lead: {
      bg: "Колко хора работят, расте ли икономиката и какво очакват фирмите и домакинствата.",
      en: "How many people work, whether the economy is growing, and what firms and households expect.",
    },
    headline: { series: "unemployment", mode: "level", decimals: 1, suffix: PCT, label: { bg: "безработица", en: "unemployment" } },
    sections: [
      { title: { bg: "Работа", en: "Jobs" }, series: ["unemployment", "ctx-employment", "ctx-vacancies", "labour-cost"] },
      { title: { bg: "Растеж", en: "Growth" }, series: ["gdp-growth", "ctx-retail"] },
      {
        title: { bg: "Нагласи", en: "Mood" },
        lead: { bg: "Анкети сред фирми и домакинства. Обикновено се обръщат преди самата икономика.", en: "Surveys of firms and households. They tend to turn before the economy does." },
        series: ["ctx-sentiment", "ctx-consumer", "ctx-builders"],
      },
    ],
  },
  {
    slug: "regions",
    group: "economy",
    title: { bg: "Области и райони", en: "Districts and regions" },
    question: { bg: "Догонваме ли Европа и кой изостава?", en: "Are we catching up with Europe, and who is behind?" },
    lead: {
      bg: "Колко произвежда страната на човек спрямо ЕС и колко различни са областите и районите в нея.",
      en: "What the country produces per person against the EU, and how much its districts and regions differ.",
    },
    headline: { series: "reg-gdp-eu", mode: "level", decimals: 0, suffix: PCT, label: { bg: "от средния за ЕС БВП на човек", en: "of the EU's average GDP per person" } },
    sections: [
      { title: { bg: "България и ЕС", en: "Bulgaria and the EU" }, series: ["reg-gdp-eu", "reg-gdp"] },
      {
        title: { bg: "БВП на човек по области", en: "GDP per person by district" },
        lead: { bg: "Столицата е далеч пред всички останали.", en: "The capital is far ahead of everyone else." },
        bars: {
          ...places("reg-gdp", DISTRICTS),
          then: "2014",
          note: {
            bg: "Стойността се брои там, където е произведена, и не е доход на хората. Големите електроцентрали вдигат Стара Загора и Враца, а в столицата работят и хора от съседните области.",
            en: "Value is counted where it is produced and is not people's income. Large power plants lift Stara Zagora and Vratsa, and people from neighbouring districts also work in the capital.",
          },
        },
      },
      {
        title: { bg: "Безработица по райони", en: "Unemployment by region" },
        lead: { bg: "Най-висока е в Северозападния район, но и там е много по-ниска, отколкото преди десет години.", en: "It is highest in the North-West, but even there it is far lower than ten years ago." },
        bars: { ...places("reg-unemployment", REGIONS), then: "2015" },
      },
      { title: { bg: "Заетост по райони", en: "Employment by region" }, bars: { ...places("reg-employment", REGIONS), then: "2015", outOf: 100 } },
      {
        title: { bg: "Бедност по райони", en: "Poverty by region" },
        lead: { bg: "Дял от хората под прага на бедност. Прагът е един за цялата страна.", en: "Share of people below the poverty line. The line is the same for the whole country." },
        bars: { ...places("reg-poverty", REGIONS), then: "2015", outOf: 100 },
      },
    ],
  },
  {
    slug: "trade",
    group: "economy",
    title: { bg: "Външна търговия", en: "Foreign trade" },
    question: { bg: "Колко продаваме на света?", en: "How much do we sell to the world?" },
    lead: {
      bg: "Стоките, които България изнася и внася, накъде отиват и какво представляват.",
      en: "The goods Bulgaria exports and imports, where they go, and what they are.",
    },
    headline: { series: "trade-exports", mode: "level", sum12: true, prefix: "€", divide: 1e3, decimals: 1, suffix: BLN, label: { bg: "износ за 12 месеца", en: "exports over 12 months" } },
    sections: [
      { title: { bg: "Износ и внос", en: "Exports and imports" }, series: ["trade-exports", "trade-imports", "trade-balance"] },
      { title: { bg: "Накъде", en: "Where to" }, series: ["trade-exports-eu", "trade-exports-noneu"] },
      {
        title: { bg: "Какво изнасяме", en: "What we export" },
        lead: { bg: "Повечето са суровини и части, които други довършват.", en: "Most of it is materials and parts that others finish." },
        bars: { series: ["trade-exports-materials", "trade-exports-consumer", "trade-exports-machines"], then: "2015", note: { bg: "Общо за последните 12 месеца. Горивата и част от стоките не са разпределени.", en: "Totals for the last 12 months. Fuels and some goods are not allocated." } },
      },
    ],
  },
  {
    slug: "industry",
    group: "economy",
    title: { bg: "Промишленост", en: "Industry" },
    question: { bg: "Расте ли производството?", en: "Is output growing?" },
    lead: {
      bg: "Колко произвеждат заводите и строителите, на какви цени и кои отрасли дърпат напред.",
      en: "How much factories and builders produce, at what prices, and which industries lead.",
    },
    headline: { series: "ctx-industry", mode: "change", label: { bg: "промишлено производство", en: "industrial output" } },
    sections: [
      { title: { bg: "Общо", en: "Overall" }, series: ["ctx-industry", "ind-construction", "ind-producer-prices", "ind-capacity"] },
      {
        title: { bg: "По отрасли", en: "By industry" },
        lead: { bg: "Обем на производството, 2021 = 100, изчистен от сезонността.", en: "Volume of output, 2021 = 100, seasonally adjusted." },
        series: ["ind-electrical", "ind-vehicles", "ind-machinery", "ind-food", "ind-chemicals", "ind-metals", "ind-clothes"],
      },
    ],
  },
  {
    slug: "science",
    group: "economy",
    title: { bg: "Наука и технологии", en: "Science and technology" },
    question: { bg: "Колко влагаме в наука?", en: "How much do we invest in science?" },
    lead: {
      bg: "Парите за наука, хората, които се занимават с нея, и колко души работят във високи технологии.",
      en: "Money for science, the people who do it, and how many work in high technology.",
    },
    headline: { series: "sci-rd", mode: "level", decimals: 2, suffix: PCT, label: { bg: "от БВП отива за наука и развойна дейност", en: "of GDP goes to research and development" } },
    sections: [
      {
        title: { bg: "Пари за наука", en: "Money for science" },
        lead: { bg: "В евро сумата расте, но като дял от икономиката стои под нивото отпреди десет години.", en: "In euro the sum is growing, but as a share of the economy it is below its level ten years ago." },
        series: ["sci-rd", "sci-rd-eur"],
      },
      {
        title: { bg: "Кой прави науката", en: "Who does the research" },
        lead: { bg: "Повече от половината е работа на фирмите.", en: "Firms do more than half of it." },
        bars: { series: ["sci-rd-firms", "sci-rd-state", "sci-rd-universities"], then: "2015", total: "sci-rd", whole: true, note: { bg: "Процентите в скоби са от всички пари за наука.", en: "Percentages in brackets are of all research spending." } },
      },
      { title: { bg: "Хора и идеи", en: "People and ideas" }, series: ["sci-researchers", "sci-stem", "sci-patents"] },
      { title: { bg: "Работа с технологии", en: "Working with technology" }, series: ["sci-ict", "sci-hightech", "digi-ai-firms"] },
    ],
  },
  {
    slug: "energy",
    group: "economy",
    title: { bg: "Енергия", en: "Energy" },
    question: { bg: "Колко струва токът и откъде идва?", en: "What does power cost, and where is it from?" },
    lead: {
      bg: "Цените за домакинствата, производството на ток по източници и колко чиста е енергията ни.",
      en: "Household prices, power generation by source, and how clean our energy is.",
    },
    headline: { series: "energy-power-price", mode: "level", prefix: "€", decimals: 3, label: { bg: "за киловатчас ток у дома", en: "per kilowatt-hour at home" } },
    sections: [
      { title: { bg: "Цени за дома", en: "Household prices" }, series: ["energy-power-price", "energy-gas-price", "energy-cold-homes"] },
      {
        title: { bg: "Откъде идва токът", en: "Where power comes from" },
        lead: { bg: "Произведено за последните 12 месеца спрямо 2018 г.", en: "Generated over the last 12 months, against 2018." },
        bars: { series: ["energy-gen-nuclear", "energy-gen-coal", "energy-gen-solar", "energy-gen-hydro", "energy-gen-wind"], then: "2018", total: "energy-gen-total" },
      },
      { title: { bg: "Производство по месеци", en: "Generation by month" }, series: ["energy-gen-total", "energy-gen-solar", "energy-gen-coal"] },
      { title: { bg: "Колко чиста е", en: "How clean it is" }, series: ["energy-renewable", "energy-dependence", "energy-emissions"] },
    ],
  },
  {
    slug: "agriculture",
    group: "economy",
    title: { bg: "Земеделие", en: "Agriculture" },
    question: { bg: "Каква беше реколтата?", en: "How was the harvest?" },
    lead: {
      bg: "Реколтите от основните култури, цената на земята и животните в стопанствата.",
      en: "Harvests of the main crops, the price of land, and the animals on farms.",
    },
    headline: { series: "agri-wheat", mode: "level", divide: 1e3, decimals: 1, suffix: { bg: " млн. тона", en: " million tonnes" }, label: { bg: "реколта от пшеница", en: "wheat harvest" } },
    sections: [
      { title: { bg: "Реколти", en: "Harvests" }, series: ["agri-wheat", "agri-wheat-yield", "agri-sunflower", "agri-maize"] },
      { title: { bg: "Земя", en: "Land" }, series: ["agri-land-price", "agri-pasture-price"] },
      { title: { bg: "Животни", en: "Animals" }, lead: { bg: "Броят им в края на годината.", en: "Counted at the end of the year." }, series: ["agri-cattle", "agri-pigs", "agri-sheep"] },
    ],
  },
  {
    slug: "tourism",
    group: "economy",
    custom: true,
    title: { bg: "Туризъм", en: "Tourism" },
    question: { bg: "Колко хора почиват в България?", en: "How many people holiday in Bulgaria?" },
    headline: { series: "tour-nights", mode: "level", sum12: true, divide: 1e6, decimals: 1, suffix: MLN, label: { bg: "нощувки за 12 месеца", en: "hotel nights over 12 months" } },
  },
];

export const genericTopics = () => topics.filter((t) => !t.custom);
export const topicBySlug = (slug: string) => topics.find((t) => t.slug === slug);
