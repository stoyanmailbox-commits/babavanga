// Pages below the topics: single questions with one clear answer. Listed at the end of their topic and in the footer.
import { CITIES } from "./cities";
import type { L10n } from "./i18n";

type More = { path: string; name: L10n };
const MIN_WAGE: More = { path: "minimum-wage", name: { bg: "Минимална заплата", en: "Minimum wage" } };
const WAGES_EU: More = { path: "wages-europe", name: { bg: "Заплатите в Европа", en: "Pay across Europe" } };
const CAP: More = { path: "insurance-cap", name: { bg: "Максимален осигурителен доход", en: "Social security cap" } };
const SECTORS: More = { path: "wages-sectors", name: { bg: "Заплати по сектори", en: "Pay by sector" } };
const MIN_EU: More = { path: "minimum-wage-europe", name: { bg: "Минимални заплати в Европа", en: "Minimum wages in Europe" } };
const GDP: More = { path: "gdp", name: { bg: "БВП на България", en: "GDP of Bulgaria" } };
const NET: More = { path: "tools/net-salary", name: { bg: "Заплата: бруто и нето", en: "Salary: gross and net" } };
const PRICES_THEN: More = { path: "tools/money-then", name: { bg: "Инфлация за период", en: "Inflation over a period" } };
const RETIRE: More = { path: "tools/retirement", name: { bg: "Пенсионна възраст", en: "Retirement age" } };
const TOWNS: More = { path: "population/municipalities", name: { bg: "Население по общини", en: "Population by municipality" } };

export const MORE: Record<string, More[]> = {
  housing: CITIES.map((c) => ({ path: `housing/${c.slug}`, name: { bg: `Цени на имотите ${c.in.bg}`, en: `House prices ${c.in.en}` } })),
  wages: [SECTORS, MIN_WAGE, CAP, NET, WAGES_EU, MIN_EU],
  prices: [PRICES_THEN],
  pensions: [RETIRE, CAP],
  population: [TOWNS],
  labour: [GDP, SECTORS, MIN_WAGE],
  finance: [GDP, CAP],
  regions: [TOWNS, GDP],
};
export const POPULAR: More[] = [NET, MIN_WAGE, CAP, SECTORS, WAGES_EU, MIN_EU, GDP, PRICES_THEN, RETIRE, ...MORE.housing.slice(0, 3), TOWNS, { path: "regions", name: { bg: "Всички области", en: "All districts" } }];
