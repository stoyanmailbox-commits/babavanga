// Small-size variant of the babavanga mark (for favicons / app icons ≤ 64px).
// Same geometry as the master mark (logopack mark.py), but: the left chart tail is
// shortened to one data point, knot loops and shoulder sweep are dropped, and
// strokes are thickened so the line survives at 16–32 px.
import sharp from 'sharp';
import fs from 'node:fs';
export const C = { INK: '#14263C', MIST: '#A9C3D4', CORAL: '#F04E30', PAPER: '#F6F1E7', CREAM: '#FFF7E8' };
// Three forecast dots marching up-right from the line end, spaced so they never touch.
function dots(k, coral) {
  const dir = [0.72, -0.69], gap = 16 * k, rs = [17 * k, 22 * k, 27 * k];
  let d = 30 * k / 2 + gap, out = '';
  for (const r of rs) {
    d += r;
    out += `<circle cx="${(1002 + dir[0] * d).toFixed(1)}" cy="${(512 + dir[1] * d).toFixed(1)}" r="${r.toFixed(1)}" fill="${coral}"/>`;
    d += r + gap;
  }
  return out;
}
export function smallMark({ ink = C.INK, mist = C.MIST, coral = C.CORAL, k = 1.9, fold = true } = {}) {
  const w = 30 * k;
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path d="M250 600 L322 556 C400 440 450 240 580 150 C620 122 660 110 700 108" stroke="${ink}" stroke-width="${w}"/>
  <path d="M700 108 C810 104 890 180 902 300 C906 340 898 382 880 420" stroke="${mist}" stroke-width="${w}"/>
  <path d="M880 420 C856 478 824 518 782 540 C856 586 930 586 1002 512" stroke="${ink}" stroke-width="${w}"/>
  ${fold ? `<path d="M596 300 C640 420 712 500 782 540" stroke="${ink}" stroke-width="${w * 0.85}"/>` : ''}
</g>
<circle cx="322" cy="556" r="${w * 1.0}" fill="${ink}"/>
<circle cx="782" cy="540" r="${w * 1.0}" fill="${ink}"/>
${dots(k, coral)}`;
}
// Square icon. bg: colour or 'none'. rx as fraction of size.
export function icon({ bg = C.INK, dark = true, rx = 0.22, k, fold, pad = 0.1 } = {}) {
  // content box of the cropped mark
  const bx = 200, by = 30, bw = 1120, bh = 640;
  const S = 1000, inner = S * (1 - 2 * pad), sc = inner / bw;
  const ty = (S - bh * sc) / 2, tx = S * pad;
  const m = smallMark({ ink: dark ? C.CREAM : C.INK, k, fold });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}">${bg === 'none' ? '' : `<rect width="${S}" height="${S}" rx="${S * rx}" fill="${bg}"/>`}<g transform="translate(${tx - bx * sc},${ty - by * sc}) scale(${sc})">${m}</g></svg>`;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const out = process.argv[2] || '.';
  const variants = {
    'icon-small-ink': icon({ bg: C.INK, dark: true, k: 2.1, fold: false, pad: 0.08 }),
    'icon-small-paper': icon({ bg: C.PAPER, dark: false, k: 2.1, fold: false, pad: 0.08 }),
    'icon-medium-ink': icon({ bg: C.INK, dark: true, k: 1.5, fold: true, pad: 0.12 }),
    'icon-medium-paper': icon({ bg: C.PAPER, dark: false, k: 1.5, fold: true, pad: 0.12 }),
  };
  let comps = [], x = 10;
  for (const s of [16, 32, 48, 96, 180]) {
    let y = 10;
    for (const [name, svg] of Object.entries(variants)) {
      fs.writeFileSync(`${out}/${name}.svg`, svg);
      const png = await sharp(Buffer.from(svg), { density: 300 }).resize(s, s).png().toBuffer();
      const z = s < 48 ? 4 : 1;
      comps.push({ input: await sharp(png).resize(s * z, s * z, { kernel: 'nearest' }).toBuffer(), left: x, top: y });
      y += 200;
    }
    x += (s < 48 ? s * 4 : s) + 20;
  }
  await sharp({ create: { width: x, height: 810, channels: 4, background: '#d9d9d9' } }).composite(comps).png().toFile(`${out}/preview.png`);
  console.log('ok');
}
