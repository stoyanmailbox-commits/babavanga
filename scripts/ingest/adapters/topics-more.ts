import { runDefs, type Def } from "./eurostat";
import { FC, l, make, rate } from "./topics";

/**
 * More topics from Eurostat, under the same rules as topics.ts: none feed other forecasts,
 * and a forecast is switched on (`FC`) only where the trend model clearly beat "no change"
 * in past tests and the likely range is narrow enough to say something.
 *
 * Tested and left without one: homes with internet (58% smaller misses, but the likely range
 * passed 100%), airport passengers (13%), sulphur and nitrogen oxides (9%, 4%),
 * dust from home heating (14%). Online banking, calls and health information passed the test, but with
 * likely ranges some 20 points wide or more. Waste, recycling, rail, motorways, road
 * emissions and dust deaths did no better than "no change". Housing over 40% of income (16%, range
 * 4 to 11%); making ends meet (11%), old-age poverty (2%), weddings, divorces, births outside marriage,
 * leaving home, household size, unexpected bills, holidays and meat: little or no better. The rest have too few years to test.
 */
// reported by environment, transport and aviation authorities rather than the statistics office
const EUROSTAT = { credit: l("Евростат", "Eurostat") };
const TONNES = l("тона", "tonnes");
const KGCAP = l("кг на човек", "kg per person");

const air = (airpol: string, src_nfr = "NFR_TOT_NAT") => ({ airpol, src_nfr, unit: "T" });
const ENVIRONMENT = make("environment", { decimals: 0, ...EUROSTAT }, [
  ["env-pm25-deaths", "sdg_11_52", { unit: "NR" }, l("Преждевременна смърт заради фин прах", "Early deaths from fine dust"), l("души за годината", "people in the year"), { since: "2007", notes: l("Оценка на Европейската агенция по околна среда за смъртта, свързана с дългото дишане на фини прахови частици (PM2.5). Не са преброени случаи.", "An estimate by the European Environment Agency of deaths linked to long exposure to fine particles (PM2.5). These are not counted cases.") }],
  ["env-pm25", "env_air_emis", air("PM2_5"), l("Изпуснат фин прах (PM2.5)", "Fine dust released (PM2.5)"), TONNES, { ...FC, notes: l("Най-опасните частици: толкова малки, че стигат до белите дробове и кръвта.", "The most harmful particles: small enough to reach the lungs and the blood.") }],
  ["env-pm25-homes", "env_air_emis", air("PM2_5", "NFR1A4B1"), l("Фин прах от отоплението на домовете", "Fine dust from heating homes"), TONNES],
  ["env-sox", "env_air_emis", air("SOX"), l("Серни оксиди", "Sulphur oxides"), TONNES, { notes: l("Идват главно от горенето на въглища.", "They come mainly from burning coal.") }],
  ["env-nox", "env_air_emis", air("NOX"), l("Азотни оксиди", "Nitrogen oxides"), TONNES, { notes: l("Идват от двигателите и от горенето на горива.", "They come from engines and from burning fuel.") }],
  ["env-waste", "env_wasmun", { unit: "KG_HAB", wst_oper: "GEN" }, l("Битови отпадъци", "Household waste"), KGCAP, { credit: undefined }],
  ["env-recycling", "cei_wm011", {}, l("Рециклирани битови отпадъци", "Household waste recycled"), l("% от битовите отпадъци", "% of household waste"), { ...rate, decimals: 1, credit: undefined }],
  ["env-bathing", "sdg_14_40", { unit: "PC", aquaenv: "CST_EXC" }, l("Плажове с отлична вода", "Beaches with excellent water"), l("% от морските места за къпане", "% of coastal bathing sites"), { ...rate, decimals: 1 }],
]);

const fuel = (mot_nrg: string) => ({ unit: "NR", mot_nrg });
const CARS = l("автомобила", "cars");
const TRANSPORT = make("transport", { decimals: 0, ...EUROSTAT }, [
  ["trans-cars", "road_eqs_carhab", {}, l("Леки автомобили", "Passenger cars"), l("на 1000 души", "per 1,000 people"), { ...FC, notes: l("Резките спадове през 2006 и 2017 г. вероятно идват от изчистване на регистъра, не от по-малко коли по пътищата.", "The sudden drops in 2006 and 2017 probably come from cleaning up the register, not from fewer cars on the road.") }],
  ["trans-new-cars", "road_eqr_carmot", { mot_nrg: "TOTAL", engine: "TOTAL" }, l("Нови автомобили за годината", "New cars in the year"), CARS, { since: "2013", notes: l("Редът започва от 2013 г.: преди това източникът брои и колите втора употреба от чужбина.", "The series starts in 2013: before that the source also counted used cars from abroad.") }],
  ["trans-electric", "road_eqs_carpda", fuel("ELC"), l("Електромобили", "Electric cars"), CARS, { notes: l("Само изцяло електрически, без хибридите. Брой в края на годината.", "Fully electric only, without hybrids. Counted at the end of the year.") }],
  ["trans-fuel-diesel", "road_eqs_carpda", fuel("DIE"), l("Дизел", "Diesel"), CARS],
  ["trans-fuel-petrol", "road_eqs_carpda", fuel("PET"), l("Бензин", "Petrol"), CARS],
  ["trans-fuel-lpg", "road_eqs_carpda", fuel("LPG"), l("Газ (пропан-бутан)", "LPG"), CARS],
  ["trans-air", "avia_paoc", { freq: "Q", unit: "PAS", tra_meas: "PAS_CRD", tra_cov: "TOTAL", schedule: "TOTAL" }, l("Пътници по летищата", "Airport passengers"), l("пътници за тримесечието", "passengers in the quarter"), { freq: "Q", shock: { from: "2020-Q1", to: "2022-Q1", label: l("COVID-19", "COVID-19") } }],
  ["trans-rail", "rail_pa_total", { unit: "THS_PAS" }, l("Пътници с влак", "Rail passengers"), l("хил. пътници", "thousand passengers"), { credit: undefined }],
  ["trans-motorways", "road_if_motorwa", { tra_infr: "MWAY", unit: "KM" }, l("Магистрали", "Motorways"), l("километра", "kilometres"), { since: "1990" }],
  ["trans-road-ghg", "env_air_gge", { unit: "MIO_T", airpol: "GHG", src_crf: "CRF1A3B" }, l("Парникови газове от автомобилния транспорт", "Greenhouse gases from road transport"), l("млн. тона CO₂ еквивалент", "million tonnes of CO₂ equivalent"), { decimals: 1 }],
]);

const ind = (indic_is: string) => ({ ind_type: "IND_TOTAL", unit: "PC_IND", indic_is });
const ADULTS = l("% от хората на 16–74 г.", "% of people aged 16–74");
const DIGITAL = make("digital", rate, [
  ["digi-online", "isoc_ci_ifp_iu", ind("I_IU3"), l("Ползват интернет", "Use the internet"), ADULTS, { since: "2006", ...FC, notes: l("Поне веднъж през последните три месеца.", "At least once in the last three months.") }],
  ["digi-homes", "isoc_ci_in_h", { hhtyp: "TOTAL", unit: "PC_HH" }, l("Домове с интернет", "Homes with internet"), l("% от домакинствата", "% of households"), { since: "2006" }],
  ["digi-shop", "isoc_ec_ib20", ind("I_BLT12"), l("Пазаруват онлайн", "Shop online"), ADULTS, { notes: l("Поне една покупка през последната година. Въпросът е променен през 2020 г., затова редът започва оттогава.", "At least one purchase in the past year. The question changed in 2020, so the series starts then.") }],
  ["digi-bank", "isoc_ci_ac_i", ind("I_IUBK"), l("Банкират онлайн", "Bank online"), ADULTS, { since: "2006" }],
  ["digi-gov", "isoc_ciegi_ac", ind("I_IGOVANYS"), l("Ползват сайтове и приложения на държавата", "Use government websites and apps"), ADULTS],
  ["digi-calls", "isoc_ci_ac_i", ind("I_IUPH1"), l("Говорят или водят видеоразговори", "Make voice or video calls"), ADULTS],
  ["digi-social", "isoc_ci_ac_i", ind("I_IUSNET"), l("Ползват социални мрежи", "Use social networks"), ADULTS],
  ["digi-news", "isoc_ci_ac_i", ind("I_IUNW1"), l("Четат новини", "Read the news"), ADULTS],
  ["digi-health", "isoc_ci_ac_i", ind("I_IHIF"), l("Търсят информация за здравето", "Look up health information"), ADULTS],
  ["digi-sell", "isoc_ci_ac_i", ind("I_IUSELL"), l("Продават стоки или услуги", "Sell goods or services"), ADULTS],
  ["digi-skills", "isoc_sk_dskl_i21", ind("I_DSK2_BAB"), l("Поне основни дигитални умения", "At least basic digital skills"), ADULTS, { notes: l("Умеят да търсят информация, да общуват, да създават съдържание, да се пазят и да решават проблеми онлайн.", "Can find information, communicate, create content, stay safe and solve problems online.") }],
  ["digi-ai-firms", "isoc_eb_ai", { size_emp: "GE10", unit: "PC_ENT", indic_is: "E_AI_TANY", nace_r2: "C10-S951_X_K" }, l("Фирми, които ползват изкуствен интелект", "Firms using artificial intelligence"), l("% от фирмите с 10 и повече заети", "% of firms with 10 or more staff")],
]);

const OFPEOPLE = l("% от хората", "% of people");
const all = { hhcomp: "TOTAL", rskpovth: "TOTAL" };
const poor = (age: string) => ({ age, sex: "T", unit: "PC", rskpovth: "B_60", statinfo: "MED_EI" });
const LIVING = make("living", rate, [
  ["living-poverty", "ilc_li02", poor("TOTAL"), l("Живеят под прага на бедност", "Living below the poverty line"), OFPEOPLE, { ...FC, notes: l("Хората с доход под 60% от средния (медианния) за страната. Прагът се вдига заедно с доходите, затова числото мери неравенство, а не само недоимък.", "People with an income below 60% of the national median. The line rises with incomes, so this measures inequality, not only hardship.") }],
  ["living-poverty-kids", "ilc_li02", poor("Y_LT18"), l("Деца под прага на бедност", "Children below the poverty line"), l("% от децата до 18 г.", "% of children under 18"), FC],
  ["living-poverty-old", "ilc_li02", poor("Y_GE65"), l("Възрастни под прага на бедност", "Older people below the poverty line"), l("% от хората над 65 г.", "% of people aged 65 and over")],
  ["living-deprived", "ilc_mdsd11", { age: "TOTAL", sex: "T", unit: "PC" }, l("Живеят в тежки лишения", "Living in severe hardship"), OFPEOPLE, { notes: l("Не могат да си позволят поне 7 от 13 обичайни неща, например топъл дом, пълноценна храна или неочакван разход.", "Cannot afford at least 7 of 13 everyday things, such as a warm home, a proper meal or an unexpected bill.") }],
  ["living-hard", "ilc_mdes09", { ...all, lev_diff: "GRT" }, l("Свързват двата края с голяма трудност", "Make ends meet with great difficulty"), OFPEOPLE],
  ["living-unexpected", "ilc_mdes04", { ...all, unit: "PC" }, l("Неочакван по-голям разход", "A larger unexpected bill"), OFPEOPLE],
  ["living-holiday", "ilc_mdes02", all, l("Една седмица почивка годишно", "One week of holiday a year"), OFPEOPLE],
  ["living-meat", "ilc_mdes03", all, l("Месо или риба през ден", "Meat or fish every other day"), OFPEOPLE],
  ["living-overcrowded", "ilc_lvho05a", { age: "TOTAL", sex: "T", rskpovth: "TOTAL" }, l("Живеят в претъпкан дом", "Living in an overcrowded home"), OFPEOPLE, { ...FC, notes: l("Домът има по-малко стаи, отколкото са нужни за семейството по европейското правило.", "The home has fewer rooms than the family needs under the European rule.") }],
  ["living-housing-burden", "ilc_lvho07a", { age: "TOTAL", sex: "T", rskpovth: "TOTAL" }, l("Домът поглъща над 40% от дохода", "Housing takes over 40% of income"), OFPEOPLE],
  ["living-satisfaction", "ilc_pw01", { age: "Y_GE16", sex: "T", isced11: "TOTAL", life_sat: "LIFE" }, l("Доволни ли сме от живота", "How satisfied we are with life"), l("средна оценка от 0 до 10", "average score from 0 to 10"), { kind: undefined }],
]);

const YEARS = l("години", "years");
const FAMILY = make("family", {}, [
  ["fam-age-women", "demo_nind", { indic_de: "FAGEMAR1" }, l("Възраст на жените при първи брак", "Women's age at first marriage"), YEARS, FC],
  ["fam-age-men", "demo_nind", { indic_de: "MAGEMAR1" }, l("Възраст на мъжете при първи брак", "Men's age at first marriage"), YEARS, FC],
  ["fam-age-first-child", "demo_find", { indic_de: "AGEMOTH1" }, l("Възраст на майката при първо дете", "Mother's age at first child"), YEARS, FC],
  ["fam-marriages", "demo_nind", { indic_de: "MARRIAGE" }, l("Сватби", "Weddings"), l("за годината", "in the year"), { decimals: 0 }],
  ["fam-divorces", "demo_ndivind", { indic_de: "DIV" }, l("Разводи", "Divorces"), l("за годината", "in the year"), { decimals: 0 }],
  ["fam-outside-marriage", "demo_find", { indic_de: "NMARPCT" }, l("Деца, родени извън брак", "Children born outside marriage"), l("% от родените", "% of births"), rate],
  ["fam-leave-home", "yth_demo_030", { sex: "T" }, l("Възраст, на която младите напускат дома", "Age at which young people leave home"), YEARS],
  ["fam-household", "ilc_lvph01", {}, l("Хора в едно домакинство", "People in a household"), l("средно", "on average")],
]);

export const MORE_DEFS: Def[] = [...ENVIRONMENT, ...TRANSPORT, ...DIGITAL, ...LIVING, ...FAMILY];
export const run = () => runDefs(MORE_DEFS);
