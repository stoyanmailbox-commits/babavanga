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
    slug: "labour",
    status: "live",
    title: { bg: "Труд и икономика", en: "Work and the economy" },
    question: { bg: "Ще растат ли заплатите по-бързо от цените?", en: "Will pay keep rising faster than prices?" },
    lead: {
      bg: "Заплати, заетост и растеж: доходната страна на всяко решение за жилище или кредит.",
      en: "Pay, jobs and growth: the income side of every housing or borrowing decision.",
    },
    headline: "labour-cost",
    headlineMode: "yoy",
    sections: [
      { title: { bg: "Заплати", en: "Pay" }, series: ["labour-cost", "wage-annual"] },
      { title: { bg: "Работа и растеж", en: "Jobs and growth" }, series: ["unemployment", "gdp-growth"] },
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
