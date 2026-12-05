// Corrugated sheet steel as real 3D geometry: a sine profile, ribs running
// vertical, built as a strip of quads with analytic normals so the ribs
// shade like the real thing (Collin 2026-12-05: replace the flat corrugated
// textures with depth). The profile's phase runs from u = 0, so panels side
// by side line up.
import * as THREE from "three";

type Range = [number, number];
const IN = 1 / 12;

// depth / pitch in inches; steps: segments per pitch
export type CorrugationProfile = { depth: number; pitch: number; steps: number };

// A corrugated sheet over u x y in a wall plane. `place` maps (u, y, n) to
// world, n = depth behind the crests (0 = crest face, + = into the wall);
// `turn` maps a normal given as (along u, along n) to world. The crests'
// outward normal is (0, -1).
export const corrugatedSheet = (
  rects: { u: Range; y: Range }[],
  prof: CorrugationProfile,
  place: (u: number, y: number, n: number) => [number, number, number],
  turn: (nu: number, nn: number) => [number, number, number],
) => {
  const A = prof.depth * IN;
  const p = prof.pitch * IN;
  const depth = (u: number) => (A / 2) * (1 - Math.cos((2 * Math.PI * u) / p));
  const slope = (u: number) => ((A / 2) * 2 * Math.PI * Math.sin((2 * Math.PI * u) / p)) / p;
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  for (const { u: [u0, u1], y: [y0, y1] } of rects) {
    if (u1 - u0 < 1e-4 || y1 - y0 < 1e-4) continue;
    const step = p / prof.steps;
    const us = [u0];
    for (let u = Math.ceil(u0 / step + 1e-6) * step; u < u1 - 1e-6; u += step) us.push(u);
    us.push(u1);
    const base = pos.length / 3;
    for (const u of us) {
      const s = slope(u);
      const len = Math.hypot(1, s);
      const nv = turn(s / len, -1 / len);
      for (const y of [y0, y1]) {
        pos.push(...place(u, y, depth(u)));
        nor.push(...nv);
      }
    }
    for (let i = 0; i < us.length - 1; i++) {
      const a = base + 2 * i;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
};
