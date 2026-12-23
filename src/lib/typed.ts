/** A number as people type it: spaces, € and % ignored, comma or point for decimals or thousands. Null when it is not a number. */
export function parseTyped(text: string, decimals = 0): number | null {
  let t = text.replace(/[^\d.,]/g, "");
  // 1,300 and 1.300 are thirteen hundred wherever cents are not expected
  if (decimals === 0 && /^\d{1,3}([.,]\d{3})+$/.test(t)) t = t.replace(/[.,]/g, "");
  if (!/\d/.test(t)) return null;
  const n = Number(t.replace(",", "."));
  return Number.isFinite(n) ? Math.round(n * 10 ** decimals) / 10 ** decimals : null;
}
