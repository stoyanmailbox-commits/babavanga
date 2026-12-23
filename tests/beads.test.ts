import { describe, expect, it } from "vitest";
import { labelRoom, placeBeads, touches } from "../src/lib/beads";
import { valueAt } from "../src/lib/pay";
import { EU_AVERAGE, seen } from "../src/lib/europe";
import { europeData } from "../src/lib/tools";

describe("flags on the lines", () => {
  const { countries } = europeData();
  const cases = [
    { name: "phone", w: 335, h: 432, size: 20 },
    { name: "small phone", w: 280, h: 432, size: 20 },
    { name: "tablet", w: 700, h: 432, size: 28 },
    { name: "desktop", w: 1088, h: 560, size: 28 },
  ];
  for (const { name, w, h, size } of cases)
    for (const mode of ["gross", "net"] as const)
      for (const real of [false, true])
        it(`puts all 27 apart: ${name}, ${mode}, ${real ? "by prices" : "euros"}`, () => {
          const all = countries.map((c) => ({ id: c.code, v: Array.from({ length: 100 }, (_, i) => seen(c, valueAt(c.points, (i + 0.5) / 100), mode, real)) }));
          const max = Math.max(...all.map((l) => l.v[59]));
          const lines = all.map((l) => ({ id: l.id, ys: l.v.map((v) => (1 - v / max) * h) }));
          const eu = lines.find((l) => l.id === EU_AVERAGE)!;
          for (const you of [5, 25, 49, 70, 90]) {
          const room = labelRoom(you, eu.ys[you], 100, w);
          const beads = placeBeads(lines, w, h, size, room);
          expect(beads).toHaveLength(27);
          for (const a of beads) expect(room.some((b) => touches(b, a.x, a.y, size / 2)), `${a.id} under the label, reader at ${you}`).toBe(false);
          for (const a of beads) {
            expect(a.x >= size / 2 && a.x <= w - size / 2 && a.y >= size / 2 && a.y <= h - size / 2, a.id).toBe(true);
            for (const b of beads) if (a.id < b.id) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id} ${b.id}`).toBeGreaterThanOrEqual(size);
          }
          }
        });
});
