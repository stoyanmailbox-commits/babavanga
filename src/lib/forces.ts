import type { L10n } from "./i18n";

/**
 * What stands behind each topic's forecast, in words, with measured series to show which way
 * each force is moving now. Context for the reader, not model input: whether a statistic had
 * a say in a forecast is decided by past error (indicators.ts) and stated per forecast.
 * Housing has its own, fuller section (ModelExplainer).
 */
export type Forces = {
  lead: L10n;
  forces: { id: string; why: L10n }[];
  /** why other figures on the page have no forecast */
  without?: L10n;
};

const l = (bg: string, en: string): L10n => ({ bg, en });

export const FORCES: Record<string, Forces> = {
  prices: {
    lead: l("Общата инфлация е сбор от много цени. Най-често я обръщат енергията и храните, а услугите я задържат, защото в тях най-много тежат заплатите.", "Overall inflation is the sum of many prices. Energy and food most often turn it, while services keep it going, because pay weighs most in them."),
    forces: [
      { id: "hicp-energy", why: l("Горивата и токът влизат в цената на почти всичко, което се произвежда и превозва.", "Fuel and power are part of the price of nearly everything made or moved.") },
      { id: "hicp-food", why: l("Храната е сред най-големите разходи на домакинствата.", "Food is among the largest household costs.") },
      { id: "labour-cost", why: l("По-скъпият труд оскъпява най-вече услугите.", "Dearer labour raises the price of services above all.") },
    ],
  },
  wages: {
    lead: l("Заплатите растат, когато работници не достигат и когато цените натискат хората да искат повече.", "Pay rises when workers are scarce, and when prices push people to ask for more."),
    forces: [
      { id: "unemployment", why: l("При ниска безработица фирмите се надпреварват за хора.", "When unemployment is low, firms compete for people.") },
      { id: "hicp-total", why: l("По-високите цени водят до искания за по-високи заплати.", "Higher prices lead to demands for higher pay.") },
      { id: "gdp-growth", why: l("Когато икономиката расте, фирмите могат да плащат повече.", "When the economy grows, firms can afford to pay more.") },
    ],
  },
  finance: {
    lead: l("Дългът се мери спрямо икономиката. Дефицитът го увеличава, а растежът и инфлацията го правят по-малък като дял.", "Debt is measured against the economy. Deficits add to it, while growth and inflation shrink it as a share."),
    forces: [
      { id: "fin-balance", why: l("Когато държавата харчи повече, отколкото събира, взима разликата назаем.", "When the state spends more than it collects, it borrows the difference.") },
      { id: "gdp-growth", why: l("По-голяма икономика значи по-малък дълг като процент от нея.", "A bigger economy makes the same debt a smaller share.") },
      { id: "hicp-total", why: l("Инфлацията увеличава БВП в пари, но не и вече взетия дълг.", "Inflation raises GDP in money terms, but not debt already taken on.") },
    ],
    without: l("Бюджетното салдо, приходите и разходите нямат прогноза: те зависят от решения на правителството и парламента, а не от тенденция.", "The balance, revenue and spending have no forecast: they depend on decisions by government and parliament, not on a trend."),
  },
  population: {
    lead: l("Населението се променя само по три начина: раждания, смърт и миграция. Първите две се менят бавно, затова прогнозата е сравнително сигурна. Миграцията може да се обърне бързо.", "A population changes in only three ways: births, deaths and migration. The first two move slowly, which makes the forecast fairly safe. Migration can turn quickly."),
    forces: [
      { id: "pop-births", why: l("Жените в детеродна възраст намаляват, а с тях и ражданията.", "There are fewer women of childbearing age, and so fewer births.") },
      { id: "pop-deaths", why: l("Застаряващото население държи броя на починалите висок, дори когато за година намалее.", "An ageing population keeps deaths high, even in a year when they fall.") },
      { id: "pop-migration", why: l("Заселилите се минус напусналите. Най-несигурната част от прогнозата.", "Arrivals minus departures. The least certain part of the forecast.") },
    ],
  },
  health: {
    lead: l("Продължителността на живота расте бавно и постоянно, освен при сътресение като COVID-19. Прогнозата продължава това движение.", "Life expectancy rises slowly and steadily, except in a shock such as COVID-19. The forecast continues that movement."),
    forces: [
      { id: "health-d-circulatory", why: l("Най-честата причина за смърт у нас. Тук е най-големият резерв за по-дълъг живот.", "The most common cause of death in Bulgaria, and so the largest room for longer lives.") },
      { id: "health-infant", why: l("Всяко спасено дете добавя много години към средното.", "Every child saved adds many years to the average.") },
      { id: "health-doctors", why: l("Достъпът до лекар влияе на това колко рано се открива болестта.", "Access to a doctor affects how early illness is found.") },
    ],
    without: l("Лекарите, сестрите, леглата и причините за смърт нямат прогноза: те се променят с решения и събития, които тенденцията не вижда.", "Doctors, nurses, beds and causes of death have no forecast: they change with decisions and events a trend cannot see."),
  },
  education: {
    lead: l("Делът на висшистите се променя бавно, защото всяка година в групата на 25–34 г. влиза само един нов випуск.", "The share of graduates changes slowly, because only one new year group enters the 25–34 band each year."),
    forces: [
      { id: "edu-secondary", why: l("Днешните гимназисти са утрешните студенти.", "Today's upper secondary pupils are tomorrow's students.") },
      { id: "edu-leavers", why: l("Който напусне училище рано, рядко стига до диплома.", "Those who leave school early rarely reach a degree.") },
      { id: "unemployment", why: l("Когато работа се намира лесно, повече млади започват веднага, вместо да учат.", "When jobs are easy to find, more young people may start work instead of studying.") },
    ],
    without: l("Броят на децата в училище и ранното отпадане нямат прогноза: в проверките назад простото „без промяна“ познаваше по-добре от модела.", "Pupil numbers and early leaving have no forecast: in past tests, simply assuming \"no change\" did better than the model."),
  },
  safety: {
    lead: l("Взломовете намаляват от години и моделът е хващал това движение по-добре от предположението, че нищо няма да се промени. Проверките обаче са само пет. За пътя това не е така.", "Burglaries have been falling for years, and the model has caught that better than assuming nothing changes. There were only five such tests, though. For the roads it has not."),
    forces: [
      { id: "safe-theft", why: l("Кражбите и взломовете често се движат заедно.", "Thefts and burglaries often move together.") },
      { id: "unemployment", why: l("Често се свързва с имуществените престъпления, но връзката е спорна.", "Often linked to property crime, though the link is disputed.") },
    ],
    without: l("Загиналите и ранените на пътя и кражбите нямат прогноза: „без промяна“ познаваше по-добре от модела. При грабежите моделът беше само малко по-точен, а убийствата и измамите са с твърде малко случаи или години.", "Road deaths, road injuries and thefts have no forecast: \"no change\" did better than the model. For robberies the model was only slightly better, and murders and frauds have too few cases or years."),
  },
  environment: {
    lead: l("Финият прах идва най-вече от отоплението с дърва и въглища у дома. Намалява бавно, когато домовете сменят печките, и по-рязко в топла зима.", "Fine dust comes mostly from heating homes with wood and coal. It falls slowly as homes replace their stoves, and faster in a warm winter."),
    forces: [
      { id: "env-pm25-homes", why: l("Повече от половината от целия фин прах в страната.", "More than half of all fine dust in the country.") },
      { id: "env-sox", why: l("Показват колко въглища се горят и колко добре се чистят газовете.", "They show how much coal is burned and how well the gases are cleaned.") },
      { id: "env-nox", why: l("Идват от двигателите, а те изпускат и прах.", "They come from engines, which release dust as well.") },
    ],
    without: l("Останалите показатели нямат прогноза: в проверките назад моделът беше само малко по-точен от „без промяна“ или по-лош. За плажовете проверките са твърде малко.", "The other figures have no forecast: in past tests the model was only slightly better than \"no change\", or worse. For beaches there are too few tests."),
  },
  transport: {
    lead: l("Колите на човек растат, когато доходите растат. Помага и това, че хората намаляват: същите коли се делят на по-малко души.", "Cars per person rise when incomes rise. A shrinking population adds to it: the same cars are shared among fewer people."),
    forces: [
      { id: "wage-month", why: l("С по-висока заплата втора кола в дома става по-достъпна.", "Higher pay makes a second car at home more affordable.") },
      { id: "trans-new-cars", why: l("Новите коли са малка част, повечето идват употребявани от чужбина.", "New cars are a small part; most arrive used from abroad.") },
      { id: "pop-total", why: l("По-малко хора значи повече коли на човек дори при същия брой коли.", "Fewer people means more cars per person even if the number of cars stays the same.") },
    ],
    without: l("Останалите нямат прогноза: при пътниците по летищата моделът беше само малко по-точен от „без промяна“, а при влаковете и магистралите беше по-лош. За новите коли и електромобилите годините са твърде малко за проверка.", "The rest have no forecast: for airport passengers the model was only slightly better than \"no change\", and for trains and motorways it was worse. For new cars and electric cars there are too few years to test."),
  },
  digital: {
    lead: l("Почти всички, които искат интернет, вече го имат. Затова растежът се забавя: остават най-вече по-възрастните.", "Nearly everyone who wants the internet already has it. So growth is slowing: those left are mostly older people."),
    forces: [
      { id: "digi-homes", why: l("Повече домове с връзка значи повече хора онлайн.", "More connected homes means more people online.") },
      { id: "digi-skills", why: l("Който не се чувства уверен, ползва интернет по-рядко.", "People who do not feel confident use the internet less.") },
      { id: "pop-share-65", why: l("По-възрастните ползват интернет по-рядко, а делът им расте.", "Older people use the internet less, and their share is growing.") },
    ],
    without: l("За домовете с интернет моделът беше точен, но вероятният диапазон минаваше 100%, което е невъзможно. При банкирането, разговорите и здравната информация диапазонът беше твърде широк. За останалите годините са твърде малко или резултатът не беше ясно по-добър от „без промяна“.", "For homes with internet the model was accurate, but its likely range went past 100%, which is impossible. For banking, calls and health information the range was too wide. The rest have too few years, or did not clearly beat \"no change\"."),
  },
  savings: {
    lead: l("Потребителските кредити растат, когато хората са сигурни за работата и заплатата си. По-високата лихва ги забавя.", "Consumer loans grow when people feel sure of their job and pay. Higher interest slows them."),
    forces: [
      { id: "wage-month", why: l("С по-висока заплата банката отпуска по-голям кредит.", "With higher pay, the bank lends more.") },
      { id: "unemployment", why: l("Когато работа има, хората по-лесно се решават да взимат назаем.", "When there are jobs, people borrow more readily.") },
      { id: "sav-consumer-rate", why: l("Цената на кредита.", "The price of borrowing.") },
    ],
    without: l("Спестяванията нямат прогноза, макар моделът да ги познаваше добре в миналото. Преди еврото хората внесоха много пари в банките: само през декември 2025 г. влоговете скочиха с 6,1%. Моделът приема този скок за тенденция и очаква нов ръст от около 15%, а от началото на 2026 г. темпът е около 6% годишно. Срочните депозити и лихвите не се предвиждаха по-добре от „без промяна“.", "Savings have no forecast, although the model used to predict them well. Before the euro people brought a lot of money to the banks: in December 2025 alone deposits jumped by 6.1%. The model takes that jump for a trend and expects about 15% more, while the pace since the start of 2026 is about 6% a year. For term deposits and interest rates it did no better than \"no change\"."),
  },
  living: {
    lead: l("Прагът на бедност се вдига с доходите. Затова делът на бедните намалява само ако ниските доходи растат по-бързо от средните, а това става бавно.", "The poverty line rises with incomes. So the share of poor people falls only if low incomes grow faster than the middle, and that is slow."),
    forces: [
      { id: "income-gini", why: l("Колко неравно са разделени доходите: 0 е пълно равенство.", "How unevenly incomes are spread: 0 is full equality.") },
      { id: "unemployment", why: l("Загубената работа е сред най-честите пътища към бедност.", "Losing a job is among the most common ways into poverty.") },
      { id: "hicp-food", why: l("Скъпата храна тежи най-много на хората с ниски доходи.", "Dear food weighs most on people with low incomes.") },
    ],
    without: l("Останалите нямат прогноза: или „без промяна“ беше почти толкова точно, или вероятният диапазон беше твърде широк. За тежките лишения и удовлетвореността от живота годините са твърде малко за проверка.", "The rest have no forecast: either \"no change\" was nearly as accurate, or the likely range was too wide. For severe hardship and life satisfaction there are too few years to test."),
  },
  family: {
    lead: l("Възрастта при брак и първо дете расте от десетилетия, защото младите учат по-дълго и по-късно стъпват на краката си. Мени се бавно, затова прогнозата е сравнително точна.", "Age at marriage and at first child has been rising for decades, because young people study longer and settle later. It changes slowly, so the forecast is fairly accurate."),
    forces: [
      { id: "edu-degree", why: l("Който учи по-дълго, обикновено създава семейство по-късно.", "Those who study longer usually start a family later.") },
      { id: "fam-leave-home", why: l("Кога младите заживяват отделно. Напоследък става по-рано.", "When young people move out. Lately it has been earlier.") },
      { id: "hpi-total", why: l("По-скъпите жилища отлагат собствения дом.", "Dearer homes put off having a place of one's own.") },
    ],
    without: l("Сватбите, разводите, децата извън брак, напускането на дома и големината на домакинството нямат прогноза: „без промяна“ познаваше поне толкова добре.", "Weddings, divorces, births outside marriage, leaving home and household size have no forecast: \"no change\" did at least as well."),
  },
  pensions: {
    lead: l("Хората, които ще навършат 65 в близките години, са вече родени и преброени. Затова делът на възрастните се предвижда сравнително точно. Разходите за пенсии са по-несигурни, защото зависят и от решенията на държавата.", "The people who will turn 65 in the coming years are already born and counted. So the share of older people can be foreseen fairly accurately. Spending on pensions is less certain, because it also depends on government decisions."),
    forces: [
      { id: "pop-share-65", why: l("Колкото повече са възрастните, толкова повече пенсии се плащат.", "The more older people there are, the more pensions are paid.") },
      { id: "wage-annual", why: l("Осигуровките се плащат от заплатите, а по-високите заплати вдигат и пенсиите.", "Contributions are paid out of wages, and higher wages raise pensions too.") },
      { id: "hicp-total", why: l("Пенсиите се увеличават всяка година и според цените.", "Pensions are raised every year partly in line with prices.") },
    ],
    without: l("Останалите нямат прогноза: „без промяна“ беше почти толкова точно или по-точно.", "The rest have no forecast: \"no change\" was nearly as accurate or better."),
  },
  science: {
    lead: l("Делът на хората в ИТ и високите технологии расте бавно, но устойчиво, затова посоката му се предвижда. Парите за наука се движат на скокове, според отделни проекти и бюджети.", "The share of people in IT and high technology grows slowly but steadily, so its direction can be foreseen. Money for science moves in jumps, with individual projects and budgets."),
    forces: [
      { id: "sci-stem", why: l("Повече завършили означават повече хора, които могат да поемат тази работа.", "More graduates mean more people able to take these jobs.") },
      { id: "digi-ai-firms", why: l("Фирмите, които въвеждат нови технологии, търсят хора за тях.", "Firms that adopt new technology look for people to run it.") },
    ],
    without: l("Делът на парите за наука, учените и патентите нямат прогноза: „без промяна“ беше почти толкова точно или по-точно. При сумата в евро вероятният диапазон беше твърде широк. За завършилите и изкуствения интелект годините са твърде малко за проверка.", "Research spending as a share, researchers and patents have no forecast: \"no change\" was nearly as accurate or better. For the sum in euro the likely range was too wide. For graduates and artificial intelligence there are too few years to test."),
  },
  regions: {
    lead: l("България догонва Европа от години и това става постепенно, затова прогнозата е сравнително точна. БВП на човек в евро расте и заради цените, не само заради по-голямото производство.", "Bulgaria has been catching up with Europe for years, and it happens gradually, so the forecast is fairly accurate. GDP per person in euro also grows because of prices, not only because more is produced."),
    forces: [
      { id: "gdp-growth", why: l("Колко повече произвежда страната, след като се махне поскъпването.", "How much more the country produces, with price rises taken out.") },
      { id: "ctx-employment", why: l("Колкото повече хора работят, толкова повече се произвежда.", "The more people work, the more is produced.") },
      { id: "pop-total", why: l("Произведеното се дели на броя на жителите.", "What is produced is divided by the number of residents.") },
    ],
    without: l("Областите и районите са показани без прогноза: една голяма централа или завод може да премести числото на цяла област за година.", "Districts and regions are shown without a forecast: a single large power plant or factory can move a whole district's figure within a year."),
  },
  culture: {
    lead: l("Вестниците намаляват година след година, затова броят им се предвижда сравнително точно. Посещенията зависят от заглавията и събитията през годината и не следват такава посока.", "Newspapers have been disappearing year after year, so their number can be foreseen fairly accurately. Visits depend on the year's titles and events and follow no such direction."),
    forces: [
      { id: "digi-news", why: l("Колко хора четат новините в интернет.", "How many people read the news online.") },
      { id: "pop-total", why: l("По-малко хора означават и по-малко читатели.", "Fewer people also mean fewer readers.") },
    ],
    without: l("Останалите нямат прогноза. За кината, театрите, музеите и книгите „без промяна“ познаваше поне толкова добре, дори когато годините на COVID-19 се изгладят. При концертите и тиража на вестниците вероятният диапазон беше твърде широк.", "The rest have no forecast. For cinemas, theatres, museums and books \"no change\" did at least as well, even with the COVID-19 years smoothed over. For concerts and newspaper copies the likely range was too wide."),
  },
  labour: {
    lead: l("Заетостта следва икономиката със закъснение: фирмите първо усещат по-малко поръчки, после спират да наемат и чак накрая съкращават.", "Jobs follow the economy with a delay: firms first see fewer orders, then stop hiring, and only then let people go."),
    forces: [
      { id: "gdp-growth", why: l("Расте ли икономиката, фирмите търсят хора.", "When the economy grows, firms look for people.") },
      { id: "ctx-vacancies", why: l("Свободните места показват колко работници не достигат.", "Vacancies show how many workers are missing.") },
      { id: "ctx-sentiment", why: l("Нагласите обикновено се обръщат преди наемането.", "Mood usually turns before hiring does.") },
    ],
    without: l("Нагласите и свободните места са показани без прогноза: те са по-полезни като ранен знак за останалите.", "Mood and vacancies are shown without a forecast: they are more useful as an early sign for the rest."),
  },
  trade: {
    lead: l("Износът зависи най-вече от това как вървят купувачите ни в Европа и от цените на суровините.", "Exports depend mostly on how our customers in Europe are doing, and on the price of raw materials."),
    forces: [
      { id: "ctx-gdp-eu", why: l("По-голямата част от износа отива в ЕС.", "Most exports go to the EU.") },
      { id: "ctx-industry", why: l("Повечето изнесени стоки идват от заводите.", "Most exported goods come from factories.") },
      { id: "ind-producer-prices", why: l("Износът се мери в пари, затова цените го вдигат и свалят и при същите количества.", "Exports are measured in money, so prices move them even when quantities do not change.") },
    ],
    without: l("Салдото и отделните направления нямат прогноза: те са разлики и части от общото и грешката в тях расте.", "The balance and individual destinations have no forecast: they are differences and parts of the total, where errors grow."),
  },
  industry: {
    lead: l("Заводите произвеждат според поръчките, а голяма част от тях идва от чужбина. Затова европейската икономика тежи толкова, колкото и българската.", "Factories produce to order, and many orders come from abroad. So the European economy matters as much as Bulgaria's."),
    forces: [
      { id: "ctx-gdp-eu", why: l("Европа е най-големият пазар за българските заводи.", "Europe is the largest market for Bulgarian factories.") },
      { id: "ind-capacity", why: l("Свободният капацитет показва, че поръчките не достигат.", "Idle capacity shows that orders are short.") },
      { id: "hicp-energy", why: l("Скъпата енергия спира първо най-енергоемките производства.", "Dear energy stops the most energy-hungry plants first.") },
    ],
    without: l("Отделните отрасли нямат прогноза: един голям завод може да обърне цялото число.", "Individual industries have no forecast: one large plant can turn the whole figure."),
  },
  energy: {
    lead: l("Цената на тока за дома се определя от регулатора, затова се движи на стъпки и по-бавно от пазара. Прогнозата не може да предвиди едно решение, само посоката досега.", "The household power price is set by the regulator, so it moves in steps and more slowly than the market. The forecast cannot foresee a decision, only the direction so far."),
    forces: [
      { id: "energy-gas-price", why: l("Газът често определя цената на тока на пазара в Европа.", "Gas often sets the market price of power in Europe.") },
      { id: "energy-gen-solar", why: l("Слънцето сваля цената през деня, но не и вечер.", "Solar lowers the price by day, but not in the evening.") },
      { id: "energy-gen-coal", why: l("Токът от въглища поскъпва с цената на въглеродните емисии.", "Coal power gets dearer with the price of carbon emissions.") },
    ],
    without: l("Останалите показатели нямат прогноза: или „без промяна“ беше поне толкова точно, или вероятният диапазон излизаше твърде широк, за да е полезен.", "The other figures have no forecast: either \"no change\" was at least as accurate, or the likely range came out too wide to be useful."),
  },
  agriculture: {
    lead: l("Реколтата зависи най-вече от времето, а него никой не знае година напред. Затова прогнозата е широк диапазон около обичайното, а не точно число.", "The harvest depends mostly on the weather, which no one knows a year ahead. So the forecast is a wide range around the usual, not an exact number."),
    forces: [
      { id: "agri-wheat-yield", why: l("Колко ражда един хектар: тук най-силно личат дъждът и сушата.", "How much a hectare yields: this is where rain and drought show most.") },
      { id: "agri-sunflower", why: l("Слънчогледът се редува с пшеницата на същите ниви.", "Sunflower alternates with wheat on the same fields.") },
    ],
    without: l("Царевицата, слънчогледът и животните нямат прогноза: „без промяна“ беше почти толкова точно или по-точно. За цената на земята годините са твърде малко за проверка.", "Maize, sunflower and livestock have no forecast: \"no change\" was about as accurate or better. For land prices there are too few years to test."),
  },
  tourism: {
    lead: l("Туризмът се движи по сезони, затова прогнозата първо взима формата на годината и после добавя посоката. Чужденците се менят по-рязко от българите.", "Tourism moves with the seasons, so the forecast first takes the shape of the year and then adds the direction. Foreign guests change more sharply than Bulgarians."),
    forces: [
      { id: "tour-nights-foreign", why: l("Чужденците решават дали лятото е рекордно.", "Foreign guests decide whether a summer breaks the record.") },
      { id: "ctx-gdp-eu", why: l("Когато в Европа се живее по-добре, се пътува повече.", "When Europe does better, it travels more.") },
      { id: "tour-beds", why: l("Броят на леглата е таванът в силните месеци.", "The number of beds is the ceiling in peak months.") },
    ],
  },
};
