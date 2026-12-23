/** Where to put a flag on each of many lines, so that none covers another and each sits where its line stands apart. */
export type Bead = { id: string; i: number; x: number; y: number };
export type Box = { left: number; right: number; top: number; bottom: number };

/** The room taken by a line's label and dot at bar `i`: the label sits above the line, to the left. */
export function labelRoom(i: number, y: number, n: number, width: number): Box[] {
  const x = ((i + 0.5) / n) * width, wide = 124;
  const left = x - Math.min(1, ((i + 0.5) / n) * 2.2) * wide, top = Math.max(-2, y - 42);
  return [{ left, right: left + wide, top, bottom: top + 30 }, { left: x - 7, right: x + 7, top: y - 7, bottom: y + 7 }];
}

/** The room taken by the reader's own label, just above bar `i` whose top is at `y`. */
export function ownRoom(i: number, y: number, n: number, width: number): Box {
  const p = (i + 0.5) / n, wide = 100;
  return { left: p * (width - wide), right: p * (width - wide) + wide, top: y - 28, bottom: y };
}

/** Whether a flag at x, y touches a box. */
export const touches = (b: Box, x: number, y: number, r: number) => x + r > b.left && x - r < b.right && y + r > b.top && y - r < b.bottom;

/**
 * `lines`: heights in px from the top, one per step along the x axis. `width` and `height` of the chart, `size` of a flag, `avoid` what else is drawn there.
 * The most crowded lines choose first. A line that never has a free spot takes the least bad one.
 */
export function placeBeads(lines: { id: string; ys: number[] }[], width: number, height: number, size: number, avoid: Box[] = []): Bead[] {
  if (!lines.length || width <= 0 || height <= 0) return [];
  const n = lines[0].ys.length, r = size / 2, step = width / n;
  const spots = lines.map((l) => {
    const options: { i: number; x: number; y: number; apart: number }[] = [];
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * step, y = l.ys[i];
      if (x < r || x > width - r || y < r || y > height - r) continue;
      const apart = Math.min(size, ...lines.map((o) => (o === l ? size : Math.abs(o.ys[i] - y))));
      options.push({ i, x, y, apart });
    }
    return { id: l.id, options, room: options.reduce((a, o) => a + o.apart, 0) };
  });
  const placed: Bead[] = [];
  for (const s of spots.sort((a, b) => a.room - b.room)) {
    let best: Bead | null = null, top = -Infinity;
    for (const o of s.options) {
      const near = Math.min(size * 3, ...placed.map((p) => Math.hypot(p.x - o.x, p.y - o.y)));
      const overlap = Math.max(0, size + 2 - near);
      // no overlap first, then distance from other lines, then from other flags
      const covered = avoid.some((b) => touches(b, o.x, o.y, r)) ? size * 100 : 0;
      const score = -overlap * 100 - covered + o.apart * 2 + near * 0.4;
      if (score > top) [best, top] = [{ id: s.id, i: o.i, x: o.x, y: o.y }, score];
    }
    if (best) placed.push(best);
  }
  return placed;
}
