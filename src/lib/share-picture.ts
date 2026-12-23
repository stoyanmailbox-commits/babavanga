/** Draws a result as a picture in the browser. Nothing is uploaded. Same look as the link previews (src/app/og). */
import { asset } from "./asset";
import type { ResultCard, Visual } from "./share";

/** 4:5, the tallest shape that feeds show whole; it also fits chats and stories. */
export const WIDTH = 1080, HEIGHT = 1350;
const PAD = 84, INNER = WIDTH - 2 * PAD;
const C = { bg: "#14263c", cream: "#fff7e8", mist: "#a9c3d4", quiet: "#34506e", blue: "#8cc0e0", good: "#7fcfa6", bad: "#ff8f8a" };
/** Title at the top, name of the site at the bottom; the result sits between them. */
const FOOT = 116;

type Ctx = CanvasRenderingContext2D;
type Pen = (weight: 600 | 800, size: number) => void;

/** Keeps "2016 г.", "1000 лв." and "3 години" together, and one-letter words with what follows them. */
const glue = (text: string) => text.replace(/ (г\.|лв\.)/g, "\u00a0$1").replace(/(\d) (?=годин|year)/g, "$1\u00a0").replace(/(^| )([а-яa-z]) /gi, "$1$2\u00a0");

/** Lines no wider than `width`. A single word that is too long is broken. */
export function wrap(text: string, width: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  let line = "";
  for (let word of glue(text).split(" ").filter(Boolean)) {
    if (line && measure(`${line} ${word}`) <= width) {
      line += ` ${word}`;
      continue;
    }
    if (line) lines.push(line);
    while (measure(word) > width && word.length > 1) {
      let n = word.length - 1;
      while (n > 1 && measure(word.slice(0, n)) > width) n--;
      lines.push(word.slice(0, n));
      word = word.slice(n);
    }
    line = word;
  }
  if (line) lines.push(line);
  return lines;
}

/** The same number of lines, but of similar length, so no word is left alone on the last one. */
export function balance(text: string, width: number, measure: (s: string) => number): string[] {
  let lines = wrap(text, width, measure);
  const n = lines.length;
  for (let w = width * 0.97; n > 1 && w > width / 2; w -= width * 0.03) {
    const next = wrap(text, w, measure);
    if (next.length > n) break;
    lines = next;
  }
  return lines;
}

/** Largest size at which the text takes at most `most` lines. */
function fit(ctx: Ctx, pen: Pen, weight: 600 | 800, text: string, sizes: number[], most: number) {
  for (const size of sizes) {
    pen(weight, size);
    const lines = balance(text, INNER, (s) => ctx.measureText(s).width);
    if (lines.length <= most || size === sizes.at(-1)) return { size, lines };
  }
  throw new Error("no sizes");
}

const bar = (ctx: Ctx, x: number, y: number, w: number, h: number, color: string, r = 12) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(w, 8), h, Math.min(r, Math.max(w, 8) / 2));
  ctx.fill();
};
const dot = (ctx: Ctx, x: number, y: number, r: number, color: string) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
};

const BAR_ROW = 92;
const tall = (v: Visual) => (v.kind === "people" ? 250 : v.kind === "places" ? 60 : v.kind === "split" ? 176 : v.rows.length * BAR_ROW - 20);

function drawVisual(ctx: Ctx, pen: Pen, v: Visual, y: number, main: string) {
  if (v.kind === "people") {
    const gap = INNER / 20, r = 17;
    for (let i = 0; i < 100; i++) dot(ctx, PAD + r + (i % 20) * ((INNER - 2 * r) / 19), y + r + Math.floor(i / 20) * gap * 1.13, r, v.below !== null && i < v.below ? main : C.quiet);
  } else if (v.kind === "places") {
    const step = (INNER - 48) / (v.n - 1);
    for (let i = 1; i <= v.n; i++) if (i !== v.at) dot(ctx, PAD + 24 + (i - 1) * step, y + 30, 11, C.quiet);
    dot(ctx, PAD + 24 + (v.at - 1) * step, y + 30, 20, main);
  } else if (v.kind === "split") {
    const [a, b] = v.parts, w = Math.max(16, Math.min(INNER - 24, (INNER - 8) * a.share));
    bar(ctx, PAD, y, w, 72, main);
    bar(ctx, PAD + w + 8, y, INNER - 8 - w, 72, C.quiet);
    pen(800, 40);
    ctx.fillStyle = C.cream;
    ctx.fillText(a.text, PAD, y + 124);
    ctx.textAlign = "right";
    ctx.fillText(b.text, WIDTH - PAD, y + 124);
    pen(600, 32);
    ctx.fillStyle = C.mist;
    ctx.fillText(b.label, WIDTH - PAD, y + 168);
    ctx.textAlign = "left";
    ctx.fillText(a.label, PAD, y + 168);
  } else {
    const max = Math.max(...v.rows.map((r) => r.value), 1e-9);
    v.rows.forEach((r, i) => {
      const top = y + i * BAR_ROW;
      pen(r.main ? 800 : 600, 32);
      ctx.fillStyle = r.main ? C.cream : C.mist;
      ctx.fillText(r.label, PAD, top + 30);
      ctx.textAlign = "right";
      ctx.fillText(r.text, WIDTH - PAD, top + 30);
      ctx.textAlign = "left";
      bar(ctx, PAD, top + 44, (INNER * Math.max(0, r.value)) / max, 24, r.main ? main : C.quiet, 8);
    });
  }
}

const mark = () =>
  new Promise<HTMLImageElement | null>((done) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(null); // the address below it is enough
    img.src = asset("/brand/mark-dark-transparent.svg");
  });

/** `end`: the short call beside the address, such as "А вие?". */
export async function drawPicture(card: ResultCard, end: string): Promise<Blob> {
  // the family has a generated name; it is set on <html> by the layout
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-noto").trim() || "sans-serif";
  const words = [card.title, card.over, card.big, card.line, card.text, end, "vangababa.eu 0123456789", JSON.stringify(card.visual ?? "")].join(" ");
  const [logo] = await Promise.all([mark(), ...[600, 800].map((w) => document.fonts.load(`${w} 40px ${family}`, words).catch(() => []))]);

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  const pen: Pen = (weight, size) => {
    ctx.font = `${weight} ${size}px ${family}`;
    if ("letterSpacing" in ctx) ctx.letterSpacing = weight === 800 && size > 40 ? `${-0.02 * size}px` : "0px";
  };
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textBaseline = "alphabetic";

  const title = fit(ctx, pen, 800, card.title, [68, 60, 52], 3);
  pen(800, title.size);
  ctx.fillStyle = C.mist;
  title.lines.forEach((l, i) => ctx.fillText(l, PAD, PAD + title.size * (0.9 + i * 1.16)));
  const top = PAD + title.size * (0.9 + (title.lines.length - 1) * 1.16) + 40;

  // the result: as big as the width allows
  pen(800, 300);
  const widest = Math.floor(Math.min(300, (300 * INNER) / ctx.measureText(card.big).width));
  // a name stands large on one line, a sentence smaller on two
  const name = card.over ? fit(ctx, pen, 600, card.over, [72, 60, 48], 1) : null;
  const over = card.over ? (name!.lines.length === 1 ? name : fit(ctx, pen, 600, card.over, [48, 42, 36], 2)) : null;
  const line = fit(ctx, pen, 600, card.line, [48, 44, 40, 36], 4);
  const overTall = over ? over.lines.length * over.size * 1.3 + 24 : 0;
  const lineTall = line.lines.length * line.size * 1.3;
  const bottom = HEIGHT - PAD - FOOT;
  /** capitals and digits, then what hangs below them: a comma nearly touches the next line otherwise */
  const measure = (size: number) => {
    pen(800, size);
    const cap = size * 0.72, gap = Math.max(36, ctx.measureText(card.big).actualBoundingBoxDescent + 20);
    return { size, cap, gap, block: overTall + cap + gap + lineTall + (card.visual ? 60 + tall(card.visual) : 0) };
  };
  let big = measure(widest);
  while (big.block > bottom - top - 60 && big.size > 120) big = measure(big.size - 10);
  const { size, cap, gap, block } = big;
  let y = top + Math.max(0, (bottom - top - block) / 2);

  if (over) {
    pen(600, over.size);
    ctx.fillStyle = C.cream;
    over.lines.forEach((l, i) => ctx.fillText(l, PAD, y + over.size * (0.9 + i * 1.3)));
    y += overTall;
  }
  const main = card.tone ? C[card.tone] : C.cream;
  pen(800, size);
  ctx.fillStyle = main;
  // large letters have some empty room on their left: line up what is drawn
  ctx.fillText(card.big, PAD + ctx.measureText(card.big).actualBoundingBoxLeft, y + cap);
  y += cap + gap;
  pen(600, line.size);
  ctx.fillStyle = C.cream;
  line.lines.forEach((l, i) => ctx.fillText(l, PAD, y + line.size * (0.9 + i * 1.3)));
  y += lineTall;
  if (card.visual) drawVisual(ctx, pen, card.visual, y + 60, card.tone ? main : C.blue);

  const base = HEIGHT - PAD;
  if (logo) ctx.drawImage(logo, PAD - 6, base - 76, (84 * 1200) / 760, 84);
  pen(800, 42);
  ctx.fillStyle = C.cream;
  ctx.fillText("vangababa.eu", PAD + (logo ? 150 : 0), base - 18);
  ctx.textAlign = "right";
  ctx.fillStyle = C.mist;
  ctx.fillText(end, WIDTH - PAD, base - 18);

  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("no picture"))), "image/png"));
}
