import type { L10n } from "./i18n";

/** The 28 districts (NUTS 3) and the six planning regions (NUTS 2), by Eurostat code. */
export const DISTRICTS: Record<string, L10n> = {
  BG311: { bg: "Видин", en: "Vidin" },
  BG312: { bg: "Монтана", en: "Montana" },
  BG313: { bg: "Враца", en: "Vratsa" },
  BG314: { bg: "Плевен", en: "Pleven" },
  BG315: { bg: "Ловеч", en: "Lovech" },
  BG321: { bg: "Велико Търново", en: "Veliko Tarnovo" },
  BG322: { bg: "Габрово", en: "Gabrovo" },
  BG323: { bg: "Русе", en: "Ruse" },
  BG324: { bg: "Разград", en: "Razgrad" },
  BG325: { bg: "Силистра", en: "Silistra" },
  BG331: { bg: "Варна", en: "Varna" },
  BG332: { bg: "Добрич", en: "Dobrich" },
  BG333: { bg: "Шумен", en: "Shumen" },
  BG334: { bg: "Търговище", en: "Targovishte" },
  BG341: { bg: "Бургас", en: "Burgas" },
  BG342: { bg: "Сливен", en: "Sliven" },
  BG343: { bg: "Ямбол", en: "Yambol" },
  BG344: { bg: "Стара Загора", en: "Stara Zagora" },
  BG411: { bg: "София (столица)", en: "Sofia (capital)" },
  BG412: { bg: "София (област)", en: "Sofia (province)" },
  BG413: { bg: "Благоевград", en: "Blagoevgrad" },
  BG414: { bg: "Перник", en: "Pernik" },
  BG415: { bg: "Кюстендил", en: "Kyustendil" },
  BG421: { bg: "Пловдив", en: "Plovdiv" },
  BG422: { bg: "Хасково", en: "Haskovo" },
  BG423: { bg: "Пазарджик", en: "Pazardzhik" },
  BG424: { bg: "Смолян", en: "Smolyan" },
  BG425: { bg: "Кърджали", en: "Kardzhali" },
};

export const REGIONS: Record<string, L10n> = {
  BG31: { bg: "Северозападен", en: "North-West" },
  BG32: { bg: "Северен централен", en: "North-Central" },
  BG33: { bg: "Североизточен", en: "North-East" },
  BG34: { bg: "Югоизточен", en: "South-East" },
  BG41: { bg: "Югозападен (със София)", en: "South-West (with Sofia)" },
  BG42: { bg: "Южен централен", en: "South-Central" },
};
