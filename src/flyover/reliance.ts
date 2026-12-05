// The OBE Reliance curtain wall frame, after the 3D asset library's
// "Reliance Curtainwall - 5.2" (its _reliance_grid; OBE_RELIANCE in plan.ts).
// One builder for every Reliance frame in the model: the CW-tagged windows
// (Windows.tsx) and the Fish-Bowl (FishbowlCurtainWall.tsx).
//
// It is a stick grid: jambs full height, head and sill between them,
// verticals continuous between head and sill, horizontals between the
// verticals. Every member is the same section, front to back: the snap cover
// over the pressure plate, the nose (the isolator the plate screws into)
// between the glass edges, then the tube. Each bay gets two panes on a
// spacer, gasket bands front and back, and two weep slots in the face of the
// horizontal cover below it (zone glazing).
import * as THREE from "three";
import { OBE_3000XT as XT, OBE_RELIANCE as R, WINDOW_COLORS as COL } from "./plan";

type Range = [number, number];
const IN = 1 / 12;

// a box in the frame's own terms: a along the frame, y up, d depth in from
// the cover face (0) toward the inside (R.depth); glass panes go to `pane`
export type RelianceSink = {
  box: (a: Range, y: Range, d: Range, color: THREE.Color) => void;
  pane: (a: Range, y: Range, d: Range) => void;
};

// the bays' spans along one direction, between the bars
const between = (lo: number, hi: number, bars: Range[]): Range[] => {
  const out: Range[] = [];
  let at = lo;
  for (const [b0, b1] of [...bars].sort((p, q) => p[0] - q[0])) {
    out.push([at, b0]);
    at = b1;
  }
  out.push([at, hi]);
  return out;
};

// frame outside to outside a x y; verts / hors: the intermediate members'
// spans (inside the perimeter members)
export const relianceFrame = (k: RelianceSink, [a0, a1]: Range, [y0, y1]: Range, verts: Range[], hors: Range[]) => {
  const s = R.sight * IN;
  const D = R.depth * IN;
  const cd = R.cover * IN;
  const ge = R.gasket * IN;
  const tg = R.pane * IN;
  const air = R.air * IN;
  const u0 = cd + ge; // glass front face
  const u1 = u0 + 2 * tg + air; // glass back face
  const ut = u1 + ge; // tube face
  const wn = R.nose * IN;
  const pk = (s - wn) / 2; // a member's edge to its nose
  const frame = new THREE.Color(COL.frame);
  const gasket = new THREE.Color(XT.colors.gasket);
  const spacer = new THREE.Color(XT.colors.spacer);

  const member = (a: Range, y: Range, ca: Range, cy: Range) => {
    k.box(a, y, [0, cd], frame);
    k.box(ca, cy, [cd, ut], frame);
    k.box(a, y, [ut, D], frame);
  };
  const ai: Range = [a0 + s, a1 - s];
  const yi: Range = [y0 + s, y1 - s];
  member([a0, ai[0]], [y0, y1], [a0, ai[0] - pk], [y0, y1]);
  member([ai[1], a1], [y0, y1], [ai[1] + pk, a1], [y0, y1]);
  member(ai, [y1 - s, y1], ai, [y1 - s + pk, y1]);
  member(ai, [y0, y0 + s], ai, [y0, y0 + s - pk]);
  for (const m of verts) member(m, yi, [m[0] + pk, m[1] - pk], yi);
  const cols = between(ai[0], ai[1], verts);
  const rows = between(yi[0], yi[1], hors);
  for (const m of hors) for (const l of cols) member(l, m, l, [m[0] + pk, m[1] - pk]);

  const e = R.edge * IN;
  const ws = R.spacer * IN;
  const gw = R.gasketBand * IN;
  const gp = R.gasketLip * IN;
  const wa = R.weep.w * IN;
  const wh = R.weep.h * IN;
  for (const [l0, l1] of cols)
    for (const [m0, m1] of rows) {
      const pa: Range = [l0 - e, l1 + e];
      const py: Range = [m0 - e, m1 + e];
      k.pane(pa, py, [u0, u0 + tg]);
      k.pane(pa, py, [u1 - tg, u1]);
      const ad: Range = [u0 + tg, u1 - tg];
      k.box([pa[0], pa[0] + ws], py, ad, spacer);
      k.box([pa[1] - ws, pa[1]], py, ad, spacer);
      k.box(pa, [py[0], py[0] + ws], ad, spacer);
      k.box(pa, [py[1] - ws, py[1]], ad, spacer);
      for (const d of [[cd, u0], [u1, ut]] as Range[]) {
        k.box([l0 - gw, l0 + gp], [m0 - gw, m1 + gw], d, gasket);
        k.box([l1 - gp, l1 + gw], [m0 - gw, m1 + gw], d, gasket);
        k.box([l0, l1], [m0 - gw, m0 + gp], d, gasket);
        k.box([l0, l1], [m1 - gp, m1 + gw], d, gasket);
      }
      // two weep slots in the cover below the bay, 1/4" up from its bottom
      const wy: Range = [m0 - s + IN / 4 - wh / 2, m0 - s + IN / 4 + wh / 2];
      for (const c of [l0 + R.weep.fromEnd * IN, l1 - R.weep.fromEnd * IN]) k.box([c - wa / 2, c + wa / 2], wy, [-0.002, 0], gasket);
    }
};
