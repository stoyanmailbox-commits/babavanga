// Builds favicons / app icons from the small-size mark. Run: node scripts/brand/build-icons.mjs
import sharp from 'sharp';
import fs from 'node:fs';
import { icon, C } from './small-mark.mjs';

const app = 'src/app';
const small = icon({ bg: C.INK, dark: true, k: 2.1, fold: false, pad: 0.08 });
const medium = (o = {}) => icon({ bg: C.INK, dark: true, k: 1.5, fold: true, pad: 0.12, ...o });
const png = (svg, s) => sharp(Buffer.from(svg), { density: 300 }).resize(s, s).png().toBuffer();

// SVG favicon (browsers scale it; small variant stays legible in tabs)
fs.writeFileSync(`${app}/icon.svg`, small);
// ICO with 16/32/48 PNG frames
const frames = await Promise.all([16, 32, 48].map((s) => png(small, s)));
const head = Buffer.alloc(6 + 16 * frames.length);
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(frames.length, 4);
let off = head.length;
frames.forEach((f, i) => {
  const s = [16, 32, 48][i], o = 6 + 16 * i;
  head.writeUInt8(s, o); head.writeUInt8(s, o + 1); head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
  head.writeUInt32LE(f.length, o + 8); head.writeUInt32LE(off, o + 12); off += f.length;
});
fs.writeFileSync(`${app}/favicon.ico`, Buffer.concat([head, ...frames]));
// Apple touch icon: square, iOS rounds corners itself
fs.writeFileSync(`${app}/apple-icon.png`, await png(medium({ rx: 0 }), 180));
// PWA icons
fs.mkdirSync('public/icons', { recursive: true });
fs.writeFileSync('public/icons/icon-192.png', await png(medium(), 192));
fs.writeFileSync('public/icons/icon-512.png', await png(medium(), 512));
fs.writeFileSync('public/icons/maskable-512.png', await png(medium({ rx: 0, pad: 0.2 }), 512));
console.log('icons built');
