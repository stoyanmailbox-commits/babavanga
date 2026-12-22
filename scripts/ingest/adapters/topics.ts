import { runDefs, type Def } from "./eurostat";
import type { L10n } from "../../../src/lib/i18n";
import { DEATH_AGES } from "../../../src/lib/topics";

/**
 * Trade, industry, farming, education, health, energy, public finances and safety.
 * All from Eurostat, which republishes what Bulgarian authorities report (NSI, the
 * agriculture, interior and finance ministries, the energy regulator).
 *
 * None of these feed other forecasts (`noIndicator`). Smooth monthly or quarterly
 * series get a forecast of their own. A yearly one gets it only where the trend model
 * clearly beat "no change" in past tests (about 15% smaller misses or better, over at least 5 tests):
 * road deaths, school rolls, livestock and most crime did not.
 */
export const l = (bg: string, en: string): L10n => ({ bg, en });
const PCT = l("%", "%");
const GDP = l("% от БВП", "% of GDP");
export const MEUR = l("млн. €", "€ million");
const I21 = l("индекс, 2021 = 100", "index, 2021 = 100");
const PER100K = l("на 100 хил. души", "per 100,000 people");
export const PEOPLE = l("души", "people");
const PUPILS = l("ученици и студенти", "pupils and students");
const GWH = l("гигаватчаса", "gigawatt-hours");
const BEDS = l("легла на 100 хил. души", "beds per 100,000 people");

type Row = [id: string, dataset: string, filters: Record<string, string>, title: L10n, unit: L10n, extra?: Partial<Def>];
export const make = (group: string, base: Partial<Def>, rows: Row[]): Def[] =>
  rows.map(([id, dataset, filters, title, unit, extra]) => ({ id, dataset, filters: { geo: "BG", ...filters }, title, unit, group, freq: "A", decimals: 1, noIndicator: true, noForecast: true, ...base, ...extra }) as Def);

export const FC = { noForecast: undefined };
export const rate = { kind: "rate" as const };

const trade = (flow: string, partner: string, bec = "TOTAL") => ({ indic_et: "TRD_VAL", bclas_bec: bec, partner, stk_flow: flow });
const TRADE = make("trade", { freq: "M", decimals: 0 }, [
  ["trade-exports", "ext_st_27_2020msbec", trade("EXP", "WORLD"), l("Износ на стоки", "Exports of goods"), MEUR, FC],
  ["trade-imports", "ext_st_27_2020msbec", trade("IMP", "WORLD"), l("Внос на стоки", "Imports of goods"), MEUR, FC],
  ["trade-balance", "ext_st_27_2020msbec", trade("BAL_RT", "WORLD"), l("Търговско салдо", "Trade balance"), MEUR, { notes: l("Износ минус внос. Отрицателно число значи, че страната купува повече, отколкото продава.", "Exports minus imports. A negative number means the country buys more than it sells.") }],
  ["trade-exports-eu", "ext_st_27_2020msbec", trade("EXP", "EU27_2020"), l("Износ към ЕС", "Exports to the EU"), MEUR],
  ["trade-exports-noneu", "ext_st_27_2020msbec", trade("EXP", "EXT_EU27_2020"), l("Износ извън ЕС", "Exports outside the EU"), MEUR],
  ["trade-exports-materials", "ext_st_27_2020msbec", trade("EXP", "WORLD", "INT"), l("Износ на суровини и части", "Exports of materials and parts"), MEUR],
  ["trade-exports-machines", "ext_st_27_2020msbec", trade("EXP", "WORLD", "CAP"), l("Износ на машини и оборудване", "Exports of machinery and equipment"), MEUR],
  ["trade-exports-consumer", "ext_st_27_2020msbec", trade("EXP", "WORLD", "CONS"), l("Износ на потребителски стоки", "Exports of consumer goods"), MEUR],
]);

const out = (nace_r2: string) => ({ nace_r2, s_adj: "SCA", unit: "I21" });
const INDUSTRY = make("industry", { freq: "M" }, [
  ["ind-producer-prices", "sts_inpp_m", { nace_r2: "B-E36", s_adj: "NSA", unit: "I21" }, l("Цени на производител", "Producer prices"), I21, FC],
  ["ind-construction", "sts_copr_m", { nace_r2: "F", s_adj: "SCA", unit: "I21" }, l("Строителна продукция", "Construction output"), I21, FC],
  ["ind-capacity", "ei_bsin_q_r2", { indic: "BS-ICU-PC", s_adj: "SA" }, l("Натоварване на мощностите", "Capacity in use"), l("% от капацитета", "% of capacity"), { freq: "Q", ...rate, notes: l("Колко от възможностите си ползват заводите, по собствена оценка.", "How much of their capacity factories use, by their own estimate.") }],
  ["ind-food", "sts_inpr_m", out("C10-C12"), l("Храни, напитки и тютюн", "Food, drink and tobacco"), I21],
  ["ind-clothes", "sts_inpr_m", out("C14"), l("Облекло", "Clothing"), I21],
  ["ind-chemicals", "sts_inpr_m", out("C20"), l("Химически продукти", "Chemicals"), I21],
  ["ind-metals", "sts_inpr_m", out("C24"), l("Основни метали", "Basic metals"), I21],
  ["ind-electrical", "sts_inpr_m", out("C27"), l("Електрически съоръжения", "Electrical equipment"), I21],
  ["ind-machinery", "sts_inpr_m", out("C28"), l("Машини", "Machinery"), I21],
  ["ind-vehicles", "sts_inpr_m", out("C29"), l("Автомобили и части", "Vehicles and parts"), I21],
]);

const THT = l("хил. тона", "thousand tonnes"), HEADS = l("хил. животни", "thousand animals"), HA = l("€ за хектар", "€ per hectare");
const AGRI = make("agriculture", { decimals: 0 }, [
  ["agri-wheat", "apro_cpnh1", { crops: "C1100", strucpro: "HPRD_THS_T" }, l("Реколта от пшеница", "Wheat harvest"), THT, FC],
  ["agri-maize", "apro_cpnh1", { crops: "C1500", strucpro: "HPRD_THS_T" }, l("Реколта от царевица", "Maize harvest"), THT],
  ["agri-sunflower", "apro_cpnh1", { crops: "I1120", strucpro: "HPRD_THS_T" }, l("Реколта от слънчоглед", "Sunflower harvest"), THT],
  ["agri-wheat-yield", "apro_cpnh1", { crops: "C1100", strucpro: "YLD_T_HA" }, l("Добив от пшеница", "Wheat yield"), l("тона от хектар", "tonnes per hectare"), { decimals: 2 }],
  ["agri-land-price", "apri_lprc", { unit: "EUR_HA", agriprod: "ARA" }, l("Цена на нивите", "Price of arable land"), HA],
  ["agri-pasture-price", "apri_lprc", { unit: "EUR_HA", agriprod: "J0000" }, l("Цена на пасищата", "Price of pasture"), HA],
  ["agri-cattle", "apro_mt_lscatl", { month: "M11_M12", animals: "A2000" }, l("Говеда", "Cattle"), HEADS],
  ["agri-pigs", "apro_mt_lspig", { month: "M11_M12", animals: "A3100" }, l("Свине", "Pigs"), HEADS],
  ["agri-sheep", "apro_mt_lssheep", { month: "M11_M12", animals: "A4100" }, l("Овце", "Sheep"), HEADS],
]);

const enrol = (isced11: string) => ({ sex: "T", worktime: "TOTAL", sector: "TOT_SEC", isced11, unit: "NR" });
const EDU = make("education", {}, [
  ["edu-enrolled", "educ_uoe_enra01", enrol("ED0-8"), l("Всички, които учат", "Everyone in education"), PUPILS, { decimals: 0 }],
  ["edu-kindergarten", "educ_uoe_enra01", enrol("ED0"), l("В детска градина и ясла", "In nursery and kindergarten"), l("деца", "children"), { decimals: 0 }],
  ["edu-primary", "educ_uoe_enra01", enrol("ED1"), l("В начален етап (1.–4. клас)", "In primary school (years 1–4)"), l("деца", "children"), { decimals: 0 }],
  ["edu-secondary", "educ_uoe_enra01", enrol("ED3"), l("В гимназия", "In upper secondary school"), l("ученици", "pupils"), { decimals: 0 }],
  ["edu-degree", "edat_lfse_03", { sex: "T", isced11: "ED5-8", age: "Y25-34" }, l("Висшисти сред хората на 25–34 г.", "People aged 25–34 with a degree"), PCT, { ...rate, ...FC }],
  ["edu-leavers", "edat_lfse_14", { sex: "T", wstatus: "POP" }, l("Отпаднали рано от училище", "Early school leavers"), l("% от хората на 18–24 г.", "% of people aged 18–24"), rate],
  ["edu-neet", "edat_lfse_20", { sex: "T", age: "Y15-29", wstatus: "NEMP" }, l("Млади, които нито учат, нито работят", "Young people neither working nor studying"), l("% от хората на 15–29 г.", "% of people aged 15–29"), { ...rate, ...FC }],
]);

const cause = (icd10: string) => ({ age: "TOTAL", sex: "T", unit: "NR", resid: "TOT_IN", icd10 });
const DEATHS = l("починали", "deaths");
/** Deaths by age and cause: one series per pair, `health-d-<cause>-<age>` (see DEATH_AGES in src/lib/topics.ts). */
const CAUSES: [id: string, icd10: string, title: L10n][] = [
  ["total", "TOTAL", l("Починали от всички причини", "Deaths from all causes")],
  ["circulatory", "I", l("Сърдечносъдови болести", "Heart and circulatory disease")],
  ["cancer", "C", l("Рак", "Cancer")],
  ["respiratory", "J", l("Болести на дихателната система", "Respiratory disease")],
  ["digestive", "K", l("Болести на храносмилателната система", "Digestive disease")],
  ["external", "V01-Y89", l("Злополуки, самоубийства и насилие", "Accidents, suicide and violence")],
  ["covid", "U071", l("COVID-19", "COVID-19")],
];
const DEATHS_BY_AGE = make("health-age", { decimals: 0, unlisted: true }, DEATH_AGES.flatMap((a) =>
  CAUSES.map(([id, icd10, t]): Row => [`health-d-${id}-${a.id}`, "hlth_cd_aro", { ...cause(icd10), age: a.eurostat }, l(`${t.bg}, ${a.label.bg}`, `${t.en}, ${a.label.en}`), DEATHS, { dims: { age: a.id } }]),
));
const HEALTH = make("health", {}, [
  ["health-healthy-years", "hlth_hlye", { sex: "T", unit: "YR", hlth_hle: "HLY_Y0" }, l("Години в добро здраве", "Years in good health"), l("години при раждане", "years at birth"), { notes: l("Колко години може да очаква новороденото да живее без сериозни ограничения.", "How many years a newborn can expect to live without serious limitations.") }],
  ["health-infant", "demo_minfind", { indic_de: "INFMORRT" }, l("Детска смъртност", "Infant mortality"), l("починали до 1 г. на 1000 родени", "deaths under age 1 per 1,000 births")],
  ["health-doctors", "hlth_rs_prs2", { unit: "P_HTHAB", wstatus: "PRACT", med_spec: "PHYS" }, l("Практикуващи лекари", "Practising doctors"), PER100K, { decimals: 0 }],
  ["health-nurses", "hlth_rs_prs2", { unit: "P_HTHAB", wstatus: "PRACT", med_spec: "NRS" }, l("Практикуващи медицински сестри", "Practising nurses"), PER100K, { decimals: 0 }],
  ["health-beds", "hlth_rs_bds1", { unit: "P_HTHAB", facility: "HBEDT", hlthcare: "TOTAL" }, l("Болнични легла", "Hospital beds"), BEDS, { decimals: 0 }],
  ["health-pocket", "hlth_sha11_hf", { unit: "PC_CHE", icha11_hf: "HF3" }, l("Колко плащаме от джоба си", "How much we pay out of pocket"), l("% от разходите за здраве", "% of health spending"), rate],
  ["health-d-circulatory", "hlth_cd_aro", cause("I"), l("Сърдечносъдови болести", "Heart and circulatory disease"), DEATHS, { decimals: 0 }],
  ["health-d-cancer", "hlth_cd_aro", cause("C"), l("Рак", "Cancer"), DEATHS, { decimals: 0 }],
  ["health-d-respiratory", "hlth_cd_aro", cause("J"), l("Болести на дихателната система", "Respiratory disease"), DEATHS, { decimals: 0 }],
  ["health-d-digestive", "hlth_cd_aro", cause("K"), l("Болести на храносмилателната система", "Digestive disease"), DEATHS, { decimals: 0 }],
  ["health-d-covid", "hlth_cd_aro", cause("U071"), l("COVID-19", "COVID-19"), DEATHS, { decimals: 0 }],
  ["health-d-external", "hlth_cd_aro", cause("V01-Y89"), l("Злополуки, самоубийства и насилие", "Accidents, suicide and violence"), DEATHS, { decimals: 0 }],
  ["health-d-total", "hlth_cd_aro", cause("TOTAL"), l("Починали от всички причини", "Deaths from all causes"), DEATHS, { decimals: 0, unlisted: true }],
]);

const fuel = (siec: string) => ({ unit: "GWH", siec });
const EURKWH = l("€ за киловатчас, с данъците", "€ per kilowatt-hour, taxes included");
const HALF = l("Средно от двете полугодия.", "Average of the two half-years.");
const ENERGY = make("energy", { freq: "M", decimals: 0 }, [
  ["energy-power-price", "nrg_pc_204", { currency: "EUR", tax: "I_TAX", nrg_cons: "KWH2500-4999", unit: "KWH" }, l("Цена на тока за дома", "Household electricity price"), EURKWH, { freq: "A", decimals: 3, halfYears: true, notes: HALF, ...FC }],
  ["energy-gas-price", "nrg_pc_202", { currency: "EUR", tax: "I_TAX", nrg_cons: "GJ20-199", unit: "KWH" }, l("Цена на газа за дома", "Household gas price"), EURKWH, { freq: "A", decimals: 3, halfYears: true, notes: HALF }],
  ["energy-cold-homes", "ilc_mdes01", { hhcomp: "TOTAL", rskpovth: "TOTAL" }, l("Не могат да си топлят дома", "Cannot keep their home warm"), l("% от хората", "% of people"), { freq: "A", decimals: 1, ...rate, ...FC }],
  ["energy-renewable", "nrg_ind_ren", { nrg_bal: "REN", unit: "PC" }, l("Дял на възобновяемата енергия", "Share of renewable energy"), l("% от потреблението", "% of consumption"), { freq: "A", decimals: 1, ...rate }],
  ["energy-dependence", "nrg_ind_id", { siec: "TOTAL", unit: "PC" }, l("Зависимост от внос на енергия", "Dependence on imported energy"), PCT, { freq: "A", decimals: 1, ...rate }],
  ["energy-emissions", "sdg_13_10", { src_crf: "TOTX4_MEMO", unit: "T_HAB" }, l("Парникови газове на човек", "Greenhouse gases per person"), l("тона CO₂ еквивалент", "tonnes of CO₂ equivalent"), { freq: "A", decimals: 1 }],
  ["energy-gen-total", "nrg_cb_pem", fuel("TOTAL"), l("Произведен ток", "Electricity generated"), GWH],
  ["energy-gen-nuclear", "nrg_cb_pem", fuel("N9000"), l("Ток от АЕЦ", "Nuclear power"), GWH],
  ["energy-gen-coal", "nrg_cb_pem", fuel("C0000"), l("Ток от въглища", "Coal power"), GWH],
  ["energy-gen-solar", "nrg_cb_pem", fuel("RA400"), l("Ток от слънце", "Solar power"), GWH],
  ["energy-gen-hydro", "nrg_cb_pem", fuel("RA100"), l("Ток от вода", "Hydro power"), GWH],
  ["energy-gen-wind", "nrg_cb_pem", fuel("RA300"), l("Ток от вятър", "Wind power"), GWH],
]);

const SPEND: [string, string, string][] = [
  ["GF10", "Пенсии и социална защита", "Pensions and social protection"],
  ["GF07", "Здравеопазване", "Health"],
  ["GF04", "Икономика и транспорт", "Economy and transport"],
  ["GF09", "Образование", "Education"],
  ["GF01", "Управление и лихви", "Administration and interest"],
  ["GF03", "Ред и сигурност", "Public order and safety"],
  ["GF02", "Отбрана", "Defence"],
  ["GF06", "Благоустройство и води", "Housing and water supply"],
  ["GF08", "Култура, спорт и религия", "Culture, sport and religion"],
  ["GF05", "Околна среда", "Environment"],
];
const FINANCE = make("finance", { kind: "rate" }, [
  ["fin-debt", "gov_10q_ggdebt", { sector: "S13", na_item: "GD", unit: "PC_GDP" }, l("Държавен дълг", "Government debt"), GDP, { freq: "Q", ...FC }],
  ["fin-debt-eur", "gov_10q_ggdebt", { sector: "S13", na_item: "GD", unit: "MIO_EUR" }, l("Държавен дълг в евро", "Government debt in euro"), MEUR, { freq: "Q", decimals: 0, kind: undefined }],
  ["fin-balance", "gov_10dd_edpt1", { sector: "S13", na_item: "B9", unit: "PC_GDP" }, l("Бюджетно салдо", "Budget balance"), GDP, { notes: l("Приходи минус разходи. Правилото в ЕС е дефицитът да не надхвърля 3% от БВП.", "Revenue minus spending. The EU rule is a deficit of no more than 3% of GDP.") }],
  ["fin-revenue", "gov_10a_main", { sector: "S13", na_item: "TR", unit: "PC_GDP" }, l("Приходи на държавата", "Government revenue"), GDP],
  ["fin-spending", "gov_10a_main", { sector: "S13", na_item: "TE", unit: "PC_GDP" }, l("Разходи на държавата", "Government spending"), GDP],
  ...SPEND.map(([code, bg, en]): Row => [`fin-spend-${code.toLowerCase()}`, "gov_10a_exp", { unit: "PC_TOT", sector: "S13", na_item: "TE", cofog99: code }, l(bg, en), l("% от всички разходи", "% of all spending")]),
]);

const crime = (iccs: string) => ({ unit: "P_HTHAB", iccs });
const REG = l("регистрирани на 100 хил. души", "recorded per 100,000 people");
const SAFETY = make("safety", {}, [
  ["safe-homicide", "crim_off_cat", crime("ICCS0101"), l("Убийства", "Murders"), REG, { decimals: 2 }],
  ["safe-robbery", "crim_off_cat", crime("ICCS0401"), l("Грабежи", "Robberies"), REG],
  ["safe-burglary", "crim_off_cat", crime("ICCS0501"), l("Взломове", "Burglaries"), REG, FC],
  ["safe-theft", "crim_off_cat", crime("ICCS0502"), l("Кражби", "Thefts"), REG],
  ["safe-fraud", "crim_off_cat", crime("ICCS0701"), l("Измами", "Frauds"), REG],
  ["safe-road-deaths", "tran_r_acci", { victim: "KIL", unit: "NR" }, l("Загинали на пътя", "Road deaths"), PEOPLE, { decimals: 0 }],
  ["safe-road-injured", "tran_r_acci", { victim: "INJ", unit: "NR" }, l("Ранени на пътя", "Road injuries"), PEOPLE, { decimals: 0 }],
]);

export const TOPIC_DEFS: Def[] = [...TRADE, ...INDUSTRY, ...AGRI, ...EDU, ...HEALTH, ...DEATHS_BY_AGE, ...ENERGY, ...FINANCE, ...SAFETY];
export const run = () => runDefs(TOPIC_DEFS);
