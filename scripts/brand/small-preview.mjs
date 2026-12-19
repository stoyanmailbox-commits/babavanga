import sharp from 'sharp';
const INK='#14263C',MIST='#A9C3D4',CORAL='#F04E30',PAPER='#F6F1E7',CREAM='#FFF7E8';
export function small({ink=INK,mist=MIST,coral=CORAL,sw=5.2,fold=true}={}){
 return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
 <path d="M5 46 L13 40 L20 43.5 C24 31 28 18 37 13.5 C38.5 12.8 40 12.4 41.5 12.3" stroke="${ink}" stroke-width="${sw}"/>
 <path d="M41.5 12.3 C48 12 53 17 53 24.5 C53 29 51.5 32.5 49 35.5" stroke="${mist}" stroke-width="${sw}"/>
 <path d="M49 35.5 C46.5 38.5 44 40.5 41 42 C44.5 45 48.5 45 52 42" stroke="${ink}" stroke-width="${sw}"/>
 ${fold?`<path d="M34 25 C35.5 32 38 38 41 42" stroke="${ink}" stroke-width="${sw*0.85}"/>`:''}
 </g>
 <circle cx="13" cy="40" r="${sw*0.68}" fill="${ink}"/><circle cx="20" cy="43.5" r="${sw*0.68}" fill="${ink}"/>
 <circle cx="41" cy="42" r="${sw*0.75}" fill="${ink}"/>
 <circle cx="55.5" cy="38.5" r="2" fill="${coral}"/><circle cx="58.6" cy="34.6" r="2.6" fill="${coral}"/><circle cx="61.4" cy="30" r="3.2" fill="${coral}"/>`;
}
const tile=(bg,opts)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 66 60" width="66" height="60"><rect width="66" height="60" rx="${bg==='none'?0:12}" fill="${bg}"/><g transform="translate(0,4)">${small(opts)}</g></svg>`;
const fs=await import('fs');
const O=process.argv[2]||'.';fs.writeFileSync(O+'/small-paper.svg',tile(PAPER,{}));
fs.writeFileSync(O+'/small-ink.svg',tile(INK,{ink:CREAM}));
// preview sheet
const sizes=[16,32,48,96,192];
let comps=[];let x=10;
for(const s of sizes){for(const [i,f] of [O+'/small-paper.svg',O+'/small-ink.svg'].entries()){
 const buf=await sharp(f,{density:600}).resize(s,s,{fit:'contain',background:'#ffffff00'}).png().toBuffer();
 const up=await sharp(buf).resize(s<48?s*4:s,s<48?s*4:s,{kernel:'nearest'}).png().toBuffer();
 comps.push({input:up,left:x,top:10+i*210});}
 x+=(s<48?s*4:s)+20;}
await sharp({create:{width:x,height:430,channels:4,background:'#dddddd'}}).composite(comps).png().toFile(O+'/preview.png');
// original favicons for comparison
