/**
 * A reader's own inflation: today's monthly spending, priced as it was in an earlier month.
 * Every group is compared the same way for the average basket, so equal spending gives equal inflation.
 */
import type { L10n } from "./i18n";

export type Group = {
  id: string;
  name: L10n;
  /** share (0–1) of the average household's spending */
  weight: number;
  /** price in each month relative to the latest month (last value is 1) */
  prices: number[];
};

/** Groups shown to the reader, and the official ones each is made of. Together they cover the whole basket. */
export const GROUPS: { id: string; name: L10n; of: string[] }[] = [
  { id: "food", name: { bg: "Храна и напитки за вкъщи", en: "Food and drinks at home" }, of: ["CP01"] },
  { id: "out", name: { bg: "Заведения и хотели", en: "Eating out and hotels" }, of: ["CP11"] },
  { id: "rent", name: { bg: "Наем", en: "Rent" }, of: ["CP041"] },
  { id: "bills", name: { bg: "Ток, вода и отопление", en: "Power, water and heating" }, of: ["CP044", "CP045"] },
  { id: "fuel", name: { bg: "Гориво за колата", en: "Car fuel" }, of: ["CP0722"] },
  { id: "transport", name: { bg: "Кола и транспорт, без горивото", en: "Car and transport, without fuel" }, of: ["CP071", "CP0721", "CP0723", "CP0724", "CP073", "CP074"] },
  { id: "phone", name: { bg: "Телефон, интернет и техника", en: "Phone, internet and devices" }, of: ["CP08"] },
  { id: "health", name: { bg: "Лекарства и лекари", en: "Medicines and doctors" }, of: ["CP06"] },
  { id: "clothes", name: { bg: "Дрехи и обувки", en: "Clothes and shoes" }, of: ["CP03"] },
  { id: "home", name: { bg: "Мебели, уреди и ремонт", en: "Furniture, appliances and repairs" }, of: ["CP05", "CP043"] },
  { id: "leisure", name: { bg: "Свободно време и образование", en: "Leisure and education" }, of: ["CP09", "CP10"] },
  { id: "smoke", name: { bg: "Алкохол и цигари", en: "Alcohol and tobacco" }, of: ["CP02"] },
  { id: "other", name: { bg: "Козметика, застраховки и други", en: "Personal care, insurance and other" }, of: ["CP12", "CP13"] },
];

/** What spending `amounts` (same order as `groups`) today would have cost in month `i`. */
export const costIn = (groups: Group[], amounts: number[], i: number) => groups.reduce((sum, g, k) => sum + amounts[k] * g.prices[i], 0);

/** % by which the same shopping has become dearer since month `i`; null for an empty basket. */
export function inflation(groups: Group[], amounts: number[], i: number): number | null {
  const now = amounts.reduce((a, b) => a + b, 0);
  return now > 0 ? (now / costIn(groups, amounts, i) - 1) * 100 : null;
}
