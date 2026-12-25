// Names of the calculators. Kept apart from their data (tools.ts), so the browser can use them too.
export const TOOLS = [
  {
    slug: "pay",
    title: { bg: "Къде съм със заплатата си?", en: "Where does my pay put me?" },
    lead: { bg: "Въведете заплатата си и вижте колко хора получават по-малко от вас, в България и в другите държави от ЕС.", en: "Enter your pay and see how many people earn less than you, in Bulgaria and in the other EU countries." },
    /** short label for the menu */
    short: { bg: "Заплатата ми", en: "My pay" },
  },
  {
    slug: "wealth",
    title: { bg: "Колко имам спрямо връстниците си?", en: "How does my wealth compare at my age?" },
    lead: { bg: "Спестявания, жилище и дългове, събрани в едно число. Сравнете се с хората на вашата възраст, а после с президента, министрите, депутатите и кметовете.", en: "Savings, home and debts in one figure. Compare yourself with people your age, then with the president, ministers, members of parliament and mayors." },
    short: { bg: "Имуществото ми", en: "My wealth" },
  },
  {
    slug: "taxes",
    title: { bg: "Колко ми взима държавата?", en: "How much does the state take?" },
    lead: { bg: "Осигуровки, данък върху дохода, ДДС и акциз, събрани в един процент. И за какво отиват.", en: "Contributions, income tax, VAT and excise added up into one percentage. And what they pay for." },
    short: { bg: "Моите данъци", en: "My taxes" },
  },
  {
    slug: "net-salary",
    title: { bg: "Колко остава чисто (нето) от заплатата?", en: "How much of my pay do I take home?" },
    lead: { bg: "От бруто към нето и обратно: осигуровки, данък и колко струвате на работодателя.", en: "From gross to net and back: contributions, tax and what you cost the employer." },
    short: { bg: "Бруто и нето", en: "Gross and net" },
  },
  {
    slug: "raise",
    title: { bg: "Изпревари ли увеличението ми цените?", en: "Did my raise beat prices?" },
    lead: { bg: "Старата и новата заплата срещу инфлацията между двете.", en: "Your old and new pay against the inflation in between." },
    short: { bg: "Увеличение и инфлация", en: "Raise and inflation" },
  },
  {
    slug: "inflation",
    title: { bg: "Каква е моята инфлация?", en: "What is my own inflation?" },
    lead: { bg: "Подредете разходите си и вижте дали вашият живот поскъпва повече от средното.", en: "Set your own spending and see whether your life is getting dearer faster than average." },
    short: { bg: "Моята инфлация", en: "My inflation" },
  },
  {
    slug: "money-then",
    title: { bg: "Колко са днес парите от тогава?", en: "What is money from back then worth today?" },
    lead: { bg: "Въведете сума и два месеца и вижте колко са се променили цените между тях, в левове и в евро.", en: "Enter an amount and two months to see how much prices changed between them, in lev and in euro." },
    short: { bg: "Инфлация за период", en: "Inflation over a period" },
  },
  {
    slug: "savings",
    title: { bg: "Колко се стопиха спестяванията ми?", en: "How much did my savings melt?" },
    lead: { bg: "Какво купуват днес парите, които сте оставили вкъщи, по сметка или на депозит.", en: "What money left at home, in an account or on deposit buys today." },
    short: { bg: "Спестяванията ми", en: "My savings" },
  },
  {
    slug: "home",
    title: { bg: "Какво жилище мога да си позволя?", en: "What home can I afford?" },
    lead: { bg: "Най-високата цена, за която доходът и спестяванията ви стигат по правилата за жилищни кредити.", en: "The highest price your income and savings can carry under the home-loan rules." },
    short: { bg: "Жилище с кредит", en: "Home with a loan" },
  },
  {
    slug: "retirement",
    title: { bg: "Кога ще се пенсионирам?", en: "When will I retire?" },
    lead: { bg: "Най-ранната дата според възрастта и стажа ви и колко години остават след нея.", en: "The earliest date by your age and contributions, and how many years come after it." },
    short: { bg: "Моята пенсия", en: "My retirement" },
  },
  {
    slug: "district",
    title: { bg: "Как е моята област?", en: "How is my district doing?" },
    lead: { bg: "Заплати, доходи, население, строеж и туризъм: вашата област сред всичките 28.", en: "Pay, incomes, population, building and tourism: your district among all 28." },
    short: { bg: "Моята област", en: "My district" },
  },
  {
    slug: "household",
    title: { bg: "Колко добре живее домът ми?", en: "How well off is my household?" },
    lead: { bg: "Доходът на целия дом, преизчислен според броя хора, спрямо всички в България.", en: "Your whole household's income, adjusted for its size, against everyone in Bulgaria." },
    short: { bg: "Доходът на дома", en: "Household income" },
  },
  {
    slug: "generation",
    title: { bg: "Колко сме от моя випуск?", en: "How many were born with me?" },
    lead: { bg: "Въведете годината, в която сте родени: колко сте били, колко сте днес в България и колко са по-млади от вас.", en: "Enter your birth year: how many were born, how many live in Bulgaria today, and how many are younger." },
    short: { bg: "Моят випуск", en: "My birth year" },
  },
] as const;
export type ToolSlug = (typeof TOOLS)[number]["slug"];
export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug);
