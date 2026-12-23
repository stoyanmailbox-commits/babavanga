import type { ReactNode } from "react";

/** Round flags of the EU countries, simplified for small sizes. Drawn here, because Windows has no flag emoji. */
const rows = (...c: string[]) => c.map((f, i) => <rect key={i} width="30" height={30 / c.length + 0.2} y={(i * 30) / c.length} fill={f} />);
const cols = (...c: string[]) => c.map((f, i) => <rect key={i} height="30" width={30 / c.length + 0.2} x={(i * 30) / c.length} fill={f} />);
/** Nordic cross */
const cross = (field: string, wide: string, thin?: string) => (
  <>
    <rect width="30" height="30" fill={field} />
    <path d="M11 0v30M0 15h30" stroke={wide} strokeWidth={thin ? 7 : 5} />
    {thin && <path d="M11 0v30M0 15h30" stroke={thin} strokeWidth="3.4" />}
  </>
);
const stars = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6;
  return <circle key={i} cx={(15 + 9 * Math.sin(a)).toFixed(2)} cy={(15 - 9 * Math.cos(a)).toFixed(2)} r="1.35" fill="#fc0" />;
});
const shield = (x: number, y: number, w: number) => `M${x} ${y}h${w}v${w * 0.6}q0 ${w * 0.45} ${-w / 2} ${w * 0.65}q${-w / 2} ${-w * 0.2} ${-w / 2} ${-w * 0.65}z`;

const FLAGS: Record<string, ReactNode> = {
  EU27_2020: <><rect width="30" height="30" fill="#039" />{stars}</>,
  AT: rows("#c8102e", "#fff", "#c8102e"),
  BE: cols("#1a1a1a", "#fdda24", "#ef3340"),
  BG: rows("#fff", "#00966e", "#d62612"),
  HR: <>{rows("#e2001a", "#fff", "#171796")}<path d={shield(10, 8, 10)} fill="#fff" stroke="#e2001a" /><path d="M10 8h3.3v3.3h-3.3zM16.7 8h3.3v3.3h-3.3zM13.3 11.3h3.4v3.3h-3.4zM10.5 14.6h2.8v2.6h-2.8zM16.7 14.6h2.8v2.6h-2.8z" fill="#e2001a" /></>,
  CY: <><rect width="30" height="30" fill="#fff" /><path d="M7 15q3-4 8-3.500q4-.5 8-4q-1 4-4 6q-2 4-7 4q-4 0-5-2.500z" fill="#d57800" /><path d="M10 20q5 4.500 10 0" fill="none" stroke="#4e5b31" strokeWidth="1.8" strokeLinecap="round" /></>,
  CZ: <>{rows("#fff", "#d7141a")}<path d="M0 0l16 15L0 30z" fill="#11457e" /></>,
  DK: cross("#c8102e", "#fff"),
  EE: rows("#0072ce", "#1a1a1a", "#fff"),
  FI: cross("#fff", "#002f6c"),
  FR: cols("#002654", "#fff", "#ce1126"),
  DE: rows("#1a1a1a", "#d00", "#ffce00"),
  EL: <>{rows("#0d5eaf", "#fff", "#0d5eaf", "#fff", "#0d5eaf", "#fff", "#0d5eaf", "#fff", "#0d5eaf")}<rect width="16.7" height="16.7" fill="#0d5eaf" /><path d="M8.350 0v16.700M0 8.350h16.700" stroke="#fff" strokeWidth="3.300" /></>,
  HU: rows("#ce2939", "#fff", "#477050"),
  IE: cols("#169b62", "#fff", "#ff883e"),
  IT: cols("#009246", "#fff", "#ce2b37"),
  LV: <><rect width="30" height="30" fill="#9e3039" /><rect y="12" width="30" height="6" fill="#fff" /></>,
  LT: rows("#fdb913", "#006a44", "#c1272d"),
  LU: rows("#ed2939", "#fff", "#00a1de"),
  MT: <>{cols("#fff", "#cf142b")}<path d="M9 5v7M5.500 8.500h7" stroke="#96a0a8" strokeWidth="2.400" /></>,
  NL: rows("#ae1c28", "#fff", "#21468b"),
  PL: rows("#fff", "#dc143c"),
  PT: <><rect width="30" height="30" fill="#da291c" /><rect width="12" height="30" fill="#046a38" /><circle cx="12" cy="15" r="5" fill="#ffe900" /><path d={shield(9.5, 12, 5)} fill="#fff" stroke="#da291c" strokeWidth="1.200" /></>,
  RO: cols("#002b7f", "#fcd116", "#ce1126"),
  SK: <>{rows("#fff", "#0b4ea2", "#ee1c25")}<path d={shield(5, 7, 12)} fill="#ee1c25" stroke="#fff" strokeWidth="1.400" /><path d="M11 9v8M8.300 11.200h5.400M7.600 14h6.800" stroke="#fff" strokeWidth="1.500" /></>,
  SI: <>{rows("#fff", "#005da4", "#ed1c24")}<path d={shield(5, 6, 8)} fill="#005da4" stroke="#ed1c24" strokeWidth=".8" /><path d="M5.800 12l2-2.500 1.200-1.800 1.200 1.800 2 2.500z" fill="#fff" /></>,
  ES: <><rect width="30" height="30" fill="#aa151b" /><rect y="7.500" width="30" height="15" fill="#f1bf00" /><path d={shield(7, 11, 6)} fill="#aa151b" /></>,
  SE: cross("#006aa7", "#fecc02"),
};

export function Flag({ code, className = "size-7" }: { code: string; className?: string }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-full ${className}`} aria-hidden>
      <svg viewBox="0 0 30 30" className="block size-full">{FLAGS[code === "EA" ? "EU27_2020" : code]}</svg>
      {/* keeps white flags visible on a white page */}
      <span className="absolute inset-0 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.18)]" />
    </span>
  );
}
