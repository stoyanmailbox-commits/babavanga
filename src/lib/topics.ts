import type { L10n } from "./i18n";

/**
 * The site is a hub for Bulgarian official statistics. Each topic is one page.
 * Adding a topic = add series to the ingest adapters + an entry here.
 * Topics with `custom: true` have their own page folder (e.g. housing);
 * the rest render through the generic topic page from `sections`.
 */
export type Topic = {
  slug: string;
  status: "live" | "soon";
  title: L10n;
  /** the question the page answers, shown on the hub */
  question: L10n;
  lead?: L10n;
  /** series shown on the hub row */
  headline?: string;
  /** how to read the headline on the hub: yoy change of an index, or the level itself */
  headlineMode?: "yoy" | "level";
  custom?: boolean;
  sections?: { title: L10n; lead?: L10n; series: string[] }[];
};

export const topics: Topic[] = [
  {
    slug: "housing",
    status: "live",
    custom: true,
    title: { bg: "Жилища и ипотеки", en: "Housing and mortgages" },
    question: { bg: "Колко ще поскъпнат жилищата догодина?", en: "How much will homes cost a year from now?" },
    headline: "hpi-total",
    headlineMode: "yoy",
  },
  {
    slug: "prices",
    status: "live",
    title: { bg: "Цени и инфлация", en: "Prices and inflation" },
    question: { bg: "Колко ще поскъпне животът?", en: "How much dearer will living get?" },
    lead: {
      bg: "Хармонизираният индекс на потребителските цени: общо и по групи, които най-много тежат в семейния бюджет.",
      en: "The harmonised index of consumer prices: overall, and the groups that weigh most on a household budget.",
    },
    headline: "hicp-total",
    headlineMode: "yoy",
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
    status: "live",
    custom: true,
    title: { bg: "Заплати и доходи", en: "Wages and income" },
    question: { bg: "Каква ще е средната заплата догодина?", en: "What will the average wage be next year?" },
    headline: "wage-month",
    headlineMode: "yoy",
  },
  {
    slug: "labour",
    status: "live",
    title: { bg: "Труд и икономика", en: "Work and the economy" },
    question: { bg: "Ще има ли работа за всички?", en: "Will there be enough jobs?" },
    lead: {
      bg: "Колко хора работят, расте ли икономиката и какво очакват фирмите и домакинствата.",
      en: "How many people work, whether the economy is growing, and what firms and households expect.",
    },
    headline: "unemployment",
    headlineMode: "level",
    sections: [
      { title: { bg: "Работа", en: "Jobs" }, series: ["unemployment", "ctx-employment", "ctx-vacancies", "labour-cost"] },
      { title: { bg: "Растеж", en: "Growth" }, series: ["gdp-growth", "ctx-industry", "ctx-retail"] },
      {
        title: { bg: "Нагласи", en: "Mood" },
        lead: { bg: "Анкети сред фирми и домакинства. Обикновено се обръщат преди самата икономика.", en: "Surveys of firms and households. They tend to turn before the economy does." },
        series: ["ctx-sentiment", "ctx-consumer", "ctx-builders"],
      },
    ],
  },
  {
    slug: "population",
    status: "live",
    custom: true,
    title: { bg: "Население", en: "Population" },
    question: { bg: "Колко ще сме след десет години?", en: "How many of us will there be in ten years?" },
    headline: "pop-total",
    headlineMode: "yoy",
  },
  {
    slug: "tourism",
    status: "live",
    custom: true,
    title: { bg: "Туризъм", en: "Tourism" },
    question: { bg: "Ще бъде ли рекорден следващият сезон?", en: "Will next season break records?" },
    headline: "tour-nights",
    headlineMode: "yoy",
  },
  { slug: "trade", status: "soon", title: { bg: "Външна търговия", en: "Foreign trade" }, question: { bg: "Какво продаваме на света?", en: "What does Bulgaria sell to the world?" } },
  { slug: "industry", status: "soon", title: { bg: "Промишленост", en: "Industry" }, question: { bg: "Расте ли производството?", en: "Is output growing?" } },
  { slug: "agriculture", status: "soon", title: { bg: "Земеделие", en: "Agriculture" }, question: { bg: "Каква реколта да очакваме?", en: "What harvest to expect?" } },
  { slug: "education", status: "soon", title: { bg: "Образование", en: "Education" }, question: { bg: "Колко деца ще тръгнат на училище?", en: "How many children will start school?" } },
];

export const liveTopics = () => topics.filter((t) => t.status === "live");
export const genericTopics = () => liveTopics().filter((t) => !t.custom);
export const topicBySlug = (slug: string) => topics.find((t) => t.slug === slug);
