import { DISTRICTS, REGIONS } from "../../../src/lib/regions";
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
 * Pension spending against GDP, working life, years left at 65 and research spending against GDP did worse than
 * "no change"; pensioners (4%), pensions against pay (10%), researchers (5%) and patents (11%) little better.
 * Research spending in euro passed (23%), but with a likely range of 628 to 1,137 million.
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
  ["living-poverty", "ilc_li02", poor("TOTAL"), l("Живеят под прага на бедност", "Living below the poverty line"), OFPEOPLE, { ...FC, notes: l("Хората с доход под 60% от медианния за страната (този точно по средата: половината хора имат повече, половината по-малко). Прагът се вдига заедно с доходите, затова числото мери неравенство, а не само недоимък.", "People with an income below 60% of the national median (the one exactly in the middle: half have more, half have less). The line rises with incomes, so this measures inequality, not only hardship.") }],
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

const PENSIONS = make("pensions", {}, [
  ["pen-old-ratio", "demo_pjanind", { indic_de: "OLDDEP1" }, l("Възрастни на 100 души в трудоспособна възраст", "Older people per 100 of working age"), l("души над 65 г. на 100 души на 15–64 г.", "people aged 65+ per 100 aged 15–64"), FC],
  ["pen-recipients", "spr_pns_ben", { sex: "T", spdepb: "TOTAL", spdepm: "TOTAL" }, l("Хора, които получават пенсия", "People receiving a pension"), l("души", "people"), { decimals: 0, notes: l("Всички видове пенсии: за старост, инвалидност и наследствени. Всеки човек е броен веднъж.", "All kinds of pension: old-age, disability and survivors'. Each person is counted once.") }],
  ["pen-spending", "spr_exp_pens", { spdepb: "TOTAL", spdepm: "TOTAL", unit: "MIO_EUR" }, l("Разходи за пенсии", "Spending on pensions"), l("млн. € годишно", "€ million a year"), { decimals: 0, ...FC }],
  ["pen-spending-gdp", "spr_exp_pens", { spdepb: "TOTAL", spdepm: "TOTAL", unit: "PC_GDP" }, l("Разходи за пенсии спрямо икономиката", "Spending on pensions against the economy"), l("% от БВП", "% of GDP"), rate],
  ["pen-pay-ratio", "ilc_pnp3", { sex: "T" }, l("Пенсия спрямо заплата", "Pension against pay"), l("€ пенсия на всяко 1 € заплата", "€ of pension per €1 of pay"), { decimals: 2, notes: l("Медианната пенсия на хората на 65–74 г. спрямо медианната заплата на хората на 50–59 г. Медианна е сумата точно по средата: половината получават повече, половината по-малко.", "The median pension of people aged 65–74 against the median pay of people aged 50–59. The median is the amount exactly in the middle: half get more, half get less.") }],
  ["pen-work-older", "lfsi_emp_a", { indic_em: "EMP_LFS", sex: "T", age: "Y55-64", unit: "PC_POP" }, l("Работещи на 55–64 г.", "People aged 55–64 in work"), l("% от хората на тази възраст", "% of people that age"), { ...rate, ...FC }],
  ["pen-working-life", "lfsi_dwl_a", { sex: "T" }, l("Очакван трудов живот", "Expected working life"), l("години", "years"), { notes: l("Колко години се очаква да работи човек, който днес е на 15.", "How many years a person who is 15 today is expected to work.") }],
  ["pen-years-left", "demo_mlexpec", { sex: "T", age: "Y65" }, l("Години живот след 65", "Years of life after 65"), l("години", "years"), { notes: l("Колко още живее средно човек, навършил 65 години.", "How much longer a person who has turned 65 lives on average.") }],
]);

const rd = (sectperf: string, unit = "PC_GDP") => ({ sectperf, unit });
const GDP = l("% от БВП", "% of GDP");
const WORKERS = l("% от заетите", "% of people in work");
const SCIENCE = make("science", { ...rate }, [
  ["sci-rd", "rd_e_gerdtot", rd("TOTAL"), l("Пари за наука и развойна дейност", "Spending on research and development"), GDP, { decimals: 2 }],
  ["sci-rd-eur", "rd_e_gerdtot", rd("TOTAL", "MIO_EUR"), l("Пари за наука и развойна дейност, в евро", "Spending on research and development, in euro"), l("млн. €", "€ million"), { decimals: 0, kind: undefined, since: "2000" }],
  ["sci-rd-firms", "rd_e_gerdtot", rd("BES"), l("Фирми", "Firms"), GDP, { decimals: 2, unlisted: true }],
  ["sci-rd-state", "rd_e_gerdtot", rd("GOV"), l("Държавни институти", "State institutes"), GDP, { decimals: 2, unlisted: true }],
  ["sci-rd-universities", "rd_e_gerdtot", rd("HES"), l("Университети", "Universities"), GDP, { decimals: 2, unlisted: true }],
  ["sci-researchers", "rd_p_persocc", { sectperf: "TOTAL", sex: "T", prof_pos: "RSE", unit: "FTE" }, l("Учени и изследователи", "Researchers"), l("души на пълно работно време", "full-time equivalents"), { decimals: 0, kind: undefined, since: "2000" }],
  ["sci-stem", "educ_uoe_grad04", { isced11: "ED5-8", sex: "T" }, l("Завършили наука и техника", "Science and technology graduates"), l("на 1000 души на 20–29 г.", "per 1,000 people aged 20–29"), { kind: undefined, notes: l("Природни науки, математика, информатика, инженерство и строителство.", "Natural sciences, mathematics, computing, engineering and construction.") }],
  ["sci-patents", "pat_ep_tot", { coop_ptn: "APPL", unit: "NR" }, l("Заявки за европейски патенти", "European patent applications"), l("за годината", "in the year"), { decimals: 0, kind: undefined, ...EUROSTAT }],
  ["sci-ict", "isoc_sks_itspt", { unit: "PC_EMP" }, l("ИТ специалисти", "IT specialists"), WORKERS, FC],
  ["sci-hightech", "htec_emp_nat2", { nace_r2: "HTC", sex: "T", unit: "PC_EMP" }, l("Работещи във високи технологии", "People working in high technology"), WORKERS, { ...FC, notes: l("Производство на лекарства, електроника и самолети, а също телекомуникации, софтуер и научни услуги.", "Making medicines, electronics and aircraft, and also telecoms, software and research services.") }],
]);

const perPerson = l("€ на човек", "€ per person");
const each = (names: Record<string, { bg: string; en: string }>, id: string, dataset: string, filters: Record<string, string>, bg: string, en: string, unit: { bg: string; en: string }, extra: Partial<Def>) =>
  make("regions", { unlisted: true, credit: l("Евростат / НСИ", "Eurostat / NSI"), ...extra }, Object.entries(names).map(([geo, n]) => [`${id}-${geo.toLowerCase()}`, dataset, { geo, ...filters }, l(`${bg}: ${n.bg}`, `${en}: ${n.en}`), unit]));
const PRODUCED = l("Стойността на всичко произведено за годината, разделена на броя на жителите. Не е доход.", "The value of everything produced in the year, divided by the number of residents. It is not income.");
const COMPARED: Def[] = [
  ...make("regions", {}, [
    ["gdp-total", "nama_10_gdp", { unit: "CP_MEUR", na_item: "B1GQ" }, l("БВП", "GDP"), l("млн. €", "€ million"), { decimals: 0 }],
    ["gdp-real", "nama_10_gdp", { unit: "CLV_PCH_PRE", na_item: "B1GQ" }, l("Растеж на БВП за годината", "GDP growth in the year"), l("%, без поскъпването", "%, without price rises"), rate],
    ["reg-gdp", "nama_10_pc", { unit: "CP_EUR_HAB", na_item: "B1GQ" }, l("БВП на човек", "GDP per person"), perPerson, { decimals: 0, ...FC, notes: PRODUCED }],
    ["reg-gdp-eu", "nama_10_pc", { unit: "PC_EU27_2020_HAB_MPPS_CP", na_item: "B1GQ" }, l("БВП на човек спрямо ЕС", "GDP per person against the EU"), l("% от средния за ЕС", "% of the EU average"), { decimals: 0, ...FC, ...rate, notes: l("Изчистено от разликите в цените между страните.", "Adjusted for price differences between countries.") }],
  ]),
  ...each(DISTRICTS, "reg-gdp", "nama_10r_3gdp", { unit: "EUR_HAB" }, "БВП на човек", "GDP per person", perPerson, { decimals: 0 }),
  ...each(REGIONS, "reg-unemployment", "lfst_r_lfu3rt", { unit: "PC", sex: "T", age: "Y15-74", isced11: "TOTAL" }, "Безработица", "Unemployment", l("% от работната сила", "% of the labour force"), rate),
  ...each(REGIONS, "reg-employment", "lfst_r_lfe2emprt", { unit: "PC", sex: "T", age: "Y20-64" }, "Заетост", "Employment", l("% от хората на 20–64 г.", "% of people aged 20–64"), rate),
  ...each(REGIONS, "reg-poverty", "ilc_li41", {}, "Под прага на бедност", "Below the poverty line", OFPEOPLE, rate),
];

export const MORE_DEFS: Def[] = [...ENVIRONMENT, ...TRANSPORT, ...DIGITAL, ...LIVING, ...FAMILY, ...PENSIONS, ...SCIENCE, ...COMPARED];
export const run = () => runDefs(MORE_DEFS);
