import type { Forecast, Obs } from "@/lib/forecast";

/** Server-rendered sparkline: ink history, three coral forecast dots (no JS). */
export function Sparkline({ obs, forecast, width = 220, height = 56, last = 24 }: { obs: Obs[]; forecast?: Forecast | null; width?: number; height?: number; last?: number }) {
  const hist = obs.slice(-last).map((o) => o.value);
  const fc = forecast?.points ?? [];
  const steps = fc.length ? [...new Set([Math.max(1, Math.round(fc.length / 3)), Math.max(1, Math.round((2 * fc.length) / 3)), fc.length])] : [];
  const fv = steps.map((k) => fc[k - 1].p50);
  const all = [...hist, ...fv, ...fc.map((p) => p.p10), ...fc.map((p) => p.p90)];
  const lo = Math.min(...all), hi = Math.max(...all);
  const n = hist.length + (fc.length || 0);
  const pad = 6;
  const x = (i: number) => pad + (i / Math.max(1, n - 1)) * (width - 2 * pad);
  const y = (v: number) => height - pad - ((v - lo) / (hi - lo || 1)) * (height - 2 * pad);
  const d = hist.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const i0 = hist.length - 1;
  const fan = fc.length
    ? `M${x(i0)} ${y(hist[i0])} ` + fc.map((p, k) => `L${x(i0 + k + 1).toFixed(1)} ${y(p.p90).toFixed(1)}`).join(" ") + " " + [...fc].reverse().map((p, k) => `L${x(i0 + fc.length - k).toFixed(1)} ${y(p.p10).toFixed(1)}`).join(" ") + " Z"
    : "";
  const median = fc.length ? `M${x(i0).toFixed(1)} ${y(hist[i0]).toFixed(1)} ` + fc.map((p, k) => `L${x(i0 + k + 1).toFixed(1)} ${y(p.p50).toFixed(1)}`).join(" ") : "";
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="max-w-full overflow-visible" aria-hidden>
      {fan && <path d={fan} fill="var(--coral-fan)" />}
      {median && <path d={median} fill="none" stroke="var(--coral)" strokeWidth={1.5} strokeDasharray="1.5 3" strokeLinecap="round" strokeLinejoin="round" />}
      <path d={d} fill="none" stroke="var(--ink)" strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(i0)} cy={y(hist[i0])} r={3} fill="var(--ink)" />
      {steps.map((k, j) => (
        <circle key={k} cx={x(i0 + k)} cy={y(fv[j])} r={2.2 + j * 1.1} fill="var(--coral)" />
      ))}
    </svg>
  );
}
