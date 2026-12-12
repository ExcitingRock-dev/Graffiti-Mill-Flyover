import { useMemo } from "react";
import * as THREE from "three";
import { concreteTexture } from "./concrete";
import { corrugatedTexture } from "./Sheds";
import { relianceFrame } from "./reliance";
import { Box, boxesGeometry } from "./TanBrick";
import { twoWytheParts, isTwoWythe } from "./twoWythe";
import { worldUV } from "./uv";
import { ohdBoxes } from "./overheadDoor";
import { isConcreteBrickBay, CONCRETE_BRICK, XT_DOOR, CMU_BLOCK, GX, MAIN_CLEAR_BELOW, OHD_DETAIL, OBE_3000XT as XT, OBE_RELIANCE as RELIANCE, OBE_TCR225 as TCR, TOWER_TCR_SILL, RAKED_W6, ROUND_CW6, ROUND_W22, STOREFRONT_DOOR, TAN_BRICK, WINDOW_COLORS as COL, WINDOW_SYSTEMS, WINDOWS, WindowSpec } from "./plan";
import { ohdInner } from "./windowGeometry";
import { FLASH_LIFT, FLASH_T, IN, isTcrUnit, isTowerTcr, towerSillDrop, towerSillUnder, WINDOW_WALLS, brickFacadeOf, isXtUnit, doorSpan, jambsOnColumns, mullionRanges, outline, outlineBox, rakedCorners, wallFrame, windowDepths } from "./windowGeometry";

// The windows from the shop drawings (WINDOWS in plan.ts, geometry in
// windowGeometry.ts), as real 3D units: black anodized frames and mullions at their
// system's sightline and depth, warm glass, set back in the wall per 4/A933
// (brick) or 4/A934 (the stair tower's metal panel) with the wall returning
// at the jambs and head and a metal sill flashing with a drip. The facade
// drawings get holes where these sit (useFacadeTextures.ts) and the solids
// behind get pockets (Massing.tsx). No tags.

type Range = [number, number];
const c = (hex: string) => new THREE.Color(hex);
const REVEAL: Record<string, string> = {
  brick: COL.brickReveal,
  precast: COL.precastReveal,
  tower: "#e4e3de",
  concrete: "#bebdb8",
};
// reveal returns: deep into the wall behind the drawings on brick; on the
// precast and tower solids exactly the pocket's extra width
const REVEAL_W: Record<string, number> = { brick: 0.25, precast: 0.05, tower: 0.05, concrete: 0.25 };
// walls whose 3D face stands in front of the returns (keep them a hair behind it)
const behindFace = (setting: string) => setting === "brick" || setting === "concrete";

// per-window glass tone, like the drawings' lites (0.82 - 1.0)
const glassTone = (i: number) => 0.84 + (((i * 2654435761) >>> 0) % 1000) / 1000 * 0.16;

// the wing's glass is clear, its inside built (WingInterior.tsx; Collin
// 2026-11-29): its brick walls, the Tree Box, and grid B between grids 9 and 10;
// and the stair tower's, its TCR-225 units and round CW6 lites (Collin 2026-12-05)
const CLEAR_WALLS = new Set(["WW", "NW", "EW", "LB", "LS", "LN", "ET", "ST", "NT"]);
// the main building's glass goes clear one level at a time as its inside is
// built (MainInterior.tsx; Collin 2026-12-03): Levels 1 and 2 so far
// (MAIN_CLEAR_BELOW), on the main block's outside walls (grids 2-9, grids K-B)
const MAIN_WALLS = new Set(["E", "W", "WP", "WC", "S", "N", "NP"]);
const inMain = (w: WindowSpec) => (w.wall === "S" || w.wall === "N" || w.wall === "NP" ? true : w.u > GX.g2 && w.u < GX.g9);
const clearGlass = (w: WindowSpec) =>
  CLEAR_WALLS.has(w.wall) ||
  (w.wall === "E" && w.u > GX.g9 && w.u < GX.g10) ||
  (MAIN_WALLS.has(w.wall) && inMain(w) && w.y0 < MAIN_CLEAR_BELOW);
const GLASS_OPACITY = 0.22;

type Parts = { boxes: Box[]; glass: Box[]; panes: Box[]; shapes: { geo: THREE.BufferGeometry; color: string }[]; fillers: THREE.BufferGeometry[] };

const extrude = (shape: THREE.Shape, d: Range) =>
  new THREE.ExtrudeGeometry(shape, { depth: d[1] - d[0], bevelEnabled: false, curveSegments: 40 }).translate(0, 0, d[0]);
const circle = (cx: number, cy: number, r: number, path: THREE.Path = new THREE.Path()) => {
  path.absarc(cx, cy, r, 0, Math.PI * 2, false);
  return path;
};
const polyShape = (pts: [number, number][]) => new THREE.Shape(pts.map(([a, y]) => new THREE.Vector2(a, y)));
const polyPath = (pts: [number, number][]) => new THREE.Path([...pts].reverse().map(([a, y]) => new THREE.Vector2(a, y)));

// the gaps between bars: the lites' spans along one direction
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

// The door in a 3000XT unit (XT_DOOR; Collin 2026-12-10): stops with pile
// weatherstrip on the jambs and head, the leaf (STOREFRONT_DOOR) with its
// glass on gaskets, a geared continuous hinge outside, the pull outside and
// a rim exit device inside, a sweep, and the saddle threshold cut in between
// the jambs on a sill pan with end dams: fluted, screwed down, a bevel down
// to the floor inside and a nose out past the wall's face
type DoorSpan = NonNullable<ReturnType<typeof doorSpan>>;
const xtDoor = (w: WindowSpec, p: Parts, door: DoorSpan) => {
  const dep = windowDepths(w);
  const F = dep.front;
  const B = dep.back;
  const S = STOREFRONT_DOOR;
  const X = XT_DOOR;
  const T = X.threshold;
  const box = (a: Range, y: Range, d: Range, color: THREE.Color) => p.boxes.push({ x: a, y, z: d, color });
  const frame = c(COL.frame);
  const black = c(XT.colors.gasket);
  const seal = c(X.seal);
  const [c0, c1] = door.clear;
  const left = w.door!.hinge === "left";

  // the sill pan between the jambs, out past the nose onto the roof; end dams
  const pt = X.pan.t * IN;
  const yP = door.y0 + pt; // the threshold's underside
  const yT = yP + T.h * IN; // and its top
  const nose = T.nose * IN;
  const dO = dep.face + T.out * IN;
  const pan = c(X.pan.color);
  box([c0, c1], [door.y0, yP], [B, dO + X.pan.drip * IN], pan);
  for (const a of [[c0 - pt, c0], [c1, c1 + pt]] as Range[]) box(a, [door.y0, door.y0 + X.pan.dam * IN], [F, dO + X.pan.drip * IN], pan);

  // the threshold's profile (depth out, y up), swept between the jambs
  const floor = isConcreteBrickBay(w) ? door.y0 - CONCRETE_BRICK.below : door.y0;
  const ramp = (yT - floor) * T.ramp;
  const pts: [number, number][] = [
    [B - ramp, floor],
    [B, floor],
    [B, yP],
    [dO, yP],
    [dO, yT - nose / 2],
    [dO - nose, yT],
  ];
  const fp = T.flute.pitch * IN;
  const fdp = T.flute.d * IN;
  for (let g = dO - nose - fp * 0.6; g - fp * 0.4 > B + fp / 2; g -= fp) {
    pts.push([g, yT], [g, yT - fdp], [g - fp * 0.4, yT - fdp], [g - fp * 0.4, yT]);
  }
  pts.push([B, yT]);
  const geo = new THREE.ExtrudeGeometry(polyShape(pts), { depth: c1 - c0, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(c1, 0, 0);
  p.shapes.push({ geo, color: T.color });
  // flat-head screws in the flat between flutes, in rows across the top
  const n = Math.max(2, Math.round((c1 - c0) / (T.screws.every * IN)));
  const sr = (T.screws.d / 2) * IN;
  for (const f of T.screws.rows) {
    const d0 = B + f * (dO - nose - B);
    for (let i = 0; i < n; i++) {
      const a = c0 + ((i + 0.5) * (c1 - c0)) / n;
      p.shapes.push({ geo: new THREE.CylinderGeometry(sr, sr, IN / 32, 16).translate(a, yT + IN / 64, d0), color: "#8d9093" });
      box([a - sr * 0.8, a + sr * 0.8], [yT + IN / 32, yT + IN / 32 + 0.001], [d0 - IN / 64, d0 + IN / 64], black);
    }
  }
  // sealant where the nose meets the pan
  box([c0, c1], [yP, yP + (3 / 16) * IN], [dO, dO + (3 / 16) * IN], seal);

  // stops on the jambs and head, room side of the leaf, pile weatherstrip
  // against it
  const ld: Range = [F - S.leafT, F];
  const sw = X.stop.w * IN;
  const ws = X.stop.ws * IN;
  const sd: Range = [B, ld[0] - ws];
  box([c0, c0 + sw], [yT, door.head], sd, frame);
  box([c1 - sw, c1], [yT, door.head], sd, frame);
  box([c0, c1], [door.head - sw, door.head], sd, frame);
  const wd: Range = [ld[0] - ws, ld[0]];
  box([c0 + sw * 0.2, c0 + sw * 0.8], [yT, door.head - sw * 0.2], wd, black);
  box([c1 - sw * 0.8, c1 - sw * 0.2], [yT, door.head - sw * 0.2], wd, black);
  box([c0 + sw * 0.2, c1 - sw * 0.2], [door.head - sw * 0.8, door.head - sw * 0.2], wd, black);

  // the leaf: stiles, rails, its insulating glass on gaskets
  const la: Range = [c0 + S.clear, c1 - S.clear];
  const ly: Range = [yT + S.clear, door.head - S.clear];
  const st = S.stile;
  box([la[0], la[0] + st], ly, ld, frame);
  box([la[1] - st, la[1]], ly, ld, frame);
  box([la[0] + st, la[1] - st], [ly[1] - S.topRail, ly[1]], ld, frame);
  box([la[0] + st, la[1] - st], [ly[0], ly[0] + S.bottomRail], ld, frame);
  const bite = XT.bite * IN;
  const pane = XT.pane * IN;
  const air = XT.air * IN;
  const gc = (ld[0] + ld[1]) / 2;
  const ga: Range = [la[0] + st, la[1] - st];
  const gyy: Range = [ly[0] + S.bottomRail, ly[1] - S.topRail];
  const pa: Range = [ga[0] - bite, ga[1] + bite];
  const py: Range = [gyy[0] - bite, gyy[1] + bite];
  p.panes.push({ x: pa, y: py, z: [gc + air / 2, gc + air / 2 + pane], color: frame });
  p.panes.push({ x: pa, y: py, z: [gc - air / 2 - pane, gc - air / 2], color: frame });
  const gp = XT.gasketLip * IN;
  for (const d of [[gc + air / 2 + pane, ld[1] - IN / 8], [ld[0] + IN / 8, gc - air / 2 - pane]] as Range[]) {
    box([ga[0], ga[0] + gp], gyy, d, black);
    box([ga[1] - gp, ga[1]], gyy, d, black);
    box(ga, [gyy[0], gyy[0] + gp], d, black);
    box(ga, [gyy[1] - gp, gyy[1]], d, black);
  }
  // the sweep on the leaf's room face, down to the threshold
  box(la, [yT + 0.002, ly[0] + X.sweep * IN], [ld[0] - IN / 4, ld[0]], black);

  // the geared continuous hinge on the outside, over the hinge jamb and stile
  const hinge = c(X.hinge.finish);
  const cH = left ? c0 : c1;
  const hw = X.hinge.w * IN;
  box([cH - hw / 2, cH + hw / 2], ly, [F, F + X.hinge.t * IN], hinge);
  const kr = X.hinge.knuckle * IN;
  p.shapes.push({ geo: new THREE.CylinderGeometry(kr, kr, ly[1] - ly[0], 16).translate(cH, (ly[0] + ly[1]) / 2, F + kr * 0.8), color: X.hinge.finish });

  // the pull outside, on the lock stile
  const pA = left ? la[1] - st / 2 : la[0] + st / 2;
  const pd = S.pull.d;
  const pull = c(S.pull.finish);
  const pyy: Range = [ly[0] + S.pull.y - S.pull.len / 2, ly[0] + S.pull.y + S.pull.len / 2];
  box([pA - pd / 2, pA + pd / 2], pyy, [F + S.pull.standoff - pd, F + S.pull.standoff], pull);
  for (const e of [-1, 1]) {
    const sy = ly[0] + S.pull.y + e * (S.pull.len / 2 - pd);
    box([pA - pd / 4, pA + pd / 4], [sy - pd / 4, sy + pd / 4], [F, F + S.pull.standoff - pd], pull);
  }

  // the rim exit device inside: its head at the lock stile, the touch bar,
  // and the end cap at the hinge stile
  const E = X.exit;
  const yE = ly[0] + (E.y * IN - (ly[0] - floor));
  const dev = c(X.hinge.finish);
  const sg = left ? -1 : 1; // from the lock edge inward
  const aL = left ? la[1] : la[0];
  const aH = left ? la[0] : la[1];
  const span = (u: number, v: number): Range => [Math.min(u, v), Math.max(u, v)];
  const dd: Range = [ld[0] - E.depth * IN, ld[0]];
  box(span(aL + sg * IN / 2, aL + sg * (E.head + 0.5) * IN), [yE - (E.headH / 2) * IN, yE + (E.headH / 2) * IN], dd, dev);
  const bh = (E.bar / 2) * IN;
  box(span(aL + sg * (E.head + 0.5) * IN, aH - sg * 2 * IN), [yE - bh, yE + bh], [dd[0], dd[0] + 2 * bh], dev);
  box(span(aH - sg * 2 * IN, aH - sg * IN / 2), [yE - 1.25 * IN, yE + 1.25 * IN], dd, dev);
  box(span(aL + sg * (E.head + 0.5) * IN, aH - sg * 2 * IN), [yE - bh * 0.3, yE + bh * 0.3], [dd[0] + 2 * bh, ld[0]], black);
};

// An OBE Series 3000XT unit in full (OBE_3000XT in plan.ts, after the 3D asset
// library's Storefront Window in Brick; Collin 2026-11-29): the members as
// front and back boxes with the glazing pocket between, two panes on a
// spacer bar held by gaskets, the head and sill receptors, weep slots and the
// sealant joints. The Tree Box's units (the wall and sill around them are in
// WingInterior.tsx, 3/A639).
const xtParts = (w: WindowSpec, p: Parts, o: { a: Range; y: Range }) => {
  const sys = WINDOW_SYSTEMS[w.sys];
  const dep = windowDepths(w);
  const [a0, a1] = o.a;
  const [y0, y1] = o.y;
  const b = sys.border * IN;
  const s = sys.sight * IN;
  const D = sys.depth * IN;
  const fb = D / 2 - (7 / 8) * IN; // front and back boxes (1-3/8")
  const bite = XT.bite * IN;
  const F = dep.front;
  const B = dep.back;
  const frame = c(COL.frame);
  const gasket = c(XT.colors.gasket);
  const box = (a: Range, y: Range, d: Range, color: THREE.Color) => p.boxes.push({ x: a, y, z: d, color });
  // a door in the bottom row (XT_DOOR): its jambs down to its sill, no sill
  // member or receptor across it, no glass in the frame under its head
  const door = doorSpan(w);
  const besideDoor = (lo: number, hi: number): Range[] =>
    door ? ([[lo, door.out[0]], [door.out[1], hi]] as Range[]).filter(([u, v]) => v - u > 1e-3) : [[lo, hi]];
  // a member: full-size boxes front and back, the core between cut back by
  // the pocket on its glass sides
  const member = (a: Range, y: Range, ca: Range, cy: Range) => {
    box(a, y, [F - fb, F], frame);
    box(a, y, [B, B + fb], frame);
    box(ca, cy, [B + fb, F - fb], frame);
  };
  member([a0, a0 + b], [y0, y1], [a0, a0 + b - bite], [y0, y1]);
  member([a1 - b, a1], [y0, y1], [a1 - b + bite, a1], [y0, y1]);
  member([a0 + b, a1 - b], [y1 - b, y1], [a0 + b, a1 - b], [y1 - b + bite, y1]);
  for (const r of besideDoor(a0 + b, a1 - b)) member(r, [y0, y0 + b], r, [y0, y0 + b - bite]);
  const ga: Range = [a0 + b, a1 - b];
  const gy: Range = [y0 + b, y1 - b];
  const verts = mullionRanges(ga[0], ga[1], w.cols, s);
  const hors = mullionRanges(gy[0], gy[1], [...w.rows].reverse(), s);
  for (const m of verts) {
    if (door && door.jambs.some((j) => j[0] === m[0])) {
      // a door jamb: solid below the window, its pocket on the glass side
      // only up to the head, then on both
      const glassCore: Range = m[0] === door.jambs[0][0] ? [m[0] + bite, m[1]] : [m[0], m[1] - bite];
      member(m, [door.y0, gy[0]], m, [door.y0, gy[0]]);
      member(m, [gy[0], door.head], glassCore, [gy[0], door.head]);
      member(m, [door.head, gy[1]], [m[0] + bite, m[1] - bite], [door.head, gy[1]]);
    } else if (door && m[0] > door.clear[0] && m[1] < door.clear[1]) {
      // over the door: from its head up
      member(m, [hors[0][1], gy[1]], [m[0] + bite, m[1] - bite], [hors[0][1], gy[1]]);
    } else member(m, gy, [m[0] + bite, m[1] - bite], gy);
  }
  hors.forEach((m, k) => {
    if (door && k === 0) {
      // the door's head: no pocket on its underside over the door
      for (const r of besideDoor(ga[0], ga[1])) member(r, m, r, [m[0] + bite, m[1] - bite]);
      member(door.out, m, door.out, [m[0], m[1] - bite]);
    } else member(ga, m, ga, [m[0] + bite, m[1] - bite]);
  });

  // the glass, lite by lite
  const e = bite - IN / 16; // pane edge past the sightline
  const gp = XT.gasketLip * IN;
  const pane = XT.pane * IN;
  const air = XT.air * IN;
  const ws = XT.spacer * IN;
  const gc = (F + B) / 2;
  const spacer = c(XT.colors.spacer);
  const liteAs = between(ga[0], ga[1], verts);
  for (const [l0, l1] of liteAs)
    for (const [m0, m1] of between(gy[0], gy[1], hors)) {
      if (door && l0 > door.clear[0] - 1e-4 && l1 < door.clear[1] + 1e-4 && m1 < door.head + 1e-4) continue;
      const pa: Range = [l0 - e, l1 + e];
      const py: Range = [m0 - e, m1 + e];
      p.panes.push({ x: pa, y: py, z: [gc + air / 2, gc + air / 2 + pane], color: frame });
      p.panes.push({ x: pa, y: py, z: [gc - air / 2 - pane, gc - air / 2], color: frame });
      const ad: Range = [gc - air / 2, gc + air / 2];
      box([pa[0], pa[0] + ws], py, ad, spacer);
      box([pa[1] - ws, pa[1]], py, ad, spacer);
      box(pa, [py[0], py[0] + ws], ad, spacer);
      box(pa, [py[1] - ws, py[1]], ad, spacer);
      for (const d of [[gc + air / 2 + pane, F - fb], [B + fb, gc - air / 2 - pane]] as Range[]) {
        box([l0 - bite, l0 + gp], [m0 - bite, m1 + bite], d, gasket);
        box([l1 - gp, l1 + bite], [m0 - bite, m1 + bite], d, gasket);
        box([l0, l1], [m0 - bite, m0 + gp], d, gasket);
        box([l0, l1], [m1 - gp, m1 + bite], d, gasket);
      }
    }

  // receptors: the sill one under the frame, its room-side leg turned up; the
  // head one over it, its legs lapping the frame front and back
  const rt = XT.recT * IN;
  const rh = XT.sillRec * IN;
  const hr = XT.headRec * IN;
  for (const r of besideDoor(a0, a1)) {
    box(r, [y0 - rh, y0], [B - rt, F + IN / 16], frame);
    box(r, [y0, y0 + XT.recUp * IN], [B - rt, B], frame);
  }
  box([a0, a1], [y1 + hr - rt, y1 + hr], [B - rt, F + rt], frame);
  box([a0, a1], [y1 - 0.9 * IN, y1 + hr], [F, F + rt], frame);
  box([a0, a1], [y1 - 0.9 * IN, y1 + hr], [B - rt, B], frame);
  // weep slots in the sill's face at each mid-lite
  const [wa, wh] = XT.weep.map((v) => v * IN);
  for (const [l0, l1] of liteAs) {
    const m = (l0 + l1) / 2;
    if (door && m > door.out[0] && m < door.out[1]) continue;
    box([m - wa / 2, m + wa / 2], [y0 + 0.2 * IN - wh / 2, y0 + 0.2 * IN + wh / 2], [F, F + 0.002], gasket);
  }
  // sealant at the jambs and head, just behind the frame's outside face
  const j = XT.joint * IN;
  const sd: Range = [F - IN / 2, F - IN / 8];
  const seal = c(XT.colors.sealant);
  const top = y1 + hr + j;
  if (door) xtDoor(w, p, door);
  // none at a jamb that is a column's side: it would lie in the column's face
  // (the 2 Wythe Wall test window seals its own perimeter: twoWythe.ts)
  if (isTwoWythe(w)) return;
  const [onCol0, onCol1] = jambsOnColumns(w);
  if (!onCol0) box([a0 - j, a0], [y0 - rh, top], sd, seal);
  if (!onCol1) box([a1, a1 + j], [y0 - rh, top], sd, seal);
  box([a0, a1], [y1 + hr, top], sd, seal);
};

// An OBE TCR-225 window wall unit in full (OBE_TCR225 in plan.ts, after the
// 3D asset library's Window Wall in Brick; Collin 2026-12-05). Each member is
// a glass stop at the face, a stem cut back by the glazing pocket, and the
// tube behind; the IGU sits near the outside between wedge and fixed gaskets;
// head and sill receptors, bulb gaskets, weeps at the verticals, sealant.
const tcrParts = (w: WindowSpec, p: Parts, o: { a: Range; y: Range }) => {
  const sys = WINDOW_SYSTEMS[w.sys];
  const dep = windowDepths(w);
  const [a0, a1] = o.a;
  const [y0, y1] = o.y;
  const s = sys.sight * IN;
  const F = dep.front;
  const B = dep.back;
  const tf = TCR.stop * IN;
  const gr = TCR.fixedGasket * IN;
  const pk = TCR.pocket * IN;
  const pkh = TCR.headPocket * IN;
  const frame = c(COL.frame);
  const gasket = c(XT.colors.gasket);
  const box = (a: Range, y: Range, d: Range, color: THREE.Color) => p.boxes.push({ x: a, y, z: d, color });
  const member = (a: Range, y: Range, ca: Range, cy: Range) => {
    box(a, y, [F - tf, F], frame);
    box(ca, cy, [F - gr, F - tf], frame);
    box(a, y, [B, F - gr], frame);
  };
  const b = sys.border * IN; // perimeter members (the frame sheets: 3")
  member([a0, a0 + b], [y0, y1], [a0, a0 + b - pk], [y0, y1]);
  member([a1 - b, a1], [y0, y1], [a1 - b + pk, a1], [y0, y1]);
  member([a0 + b, a1 - b], [y1 - b, y1], [a0 + b, a1 - b], [y1 - b + pkh, y1]);
  member([a0 + b, a1 - b], [y0, y0 + b], [a0 + b, a1 - b], [y0, y0 + b - pk]);
  const ga: Range = [a0 + b, a1 - b];
  const gy: Range = [y0 + b, y1 - b];
  const verts = mullionRanges(ga[0], ga[1], w.cols, s);
  const hors = mullionRanges(gy[0], gy[1], [...w.rows].reverse(), s);
  for (const m of verts) member(m, gy, [m[0] + pk, m[1] - pk], gy);
  for (const m of hors) member(ga, m, ga, [m[0] + pk, m[1] - pk]);

  // the glass, lite by lite: two panes on a spacer, wedge gaskets in front,
  // fixed gaskets behind
  const e = TCR.edge * IN;
  const eh = TCR.headEdge * IN;
  const pane = TCR.pane * IN;
  const air = TCR.air * IN;
  const g0 = F - TCR.glassFront * IN; // glass front face
  const g1 = g0 - 2 * pane - air; // glass back face
  const ws = TCR.spacer * IN;
  const gw = TCR.gasketBand * IN;
  const gp = TCR.gasketLip * IN;
  const spacer = c(XT.colors.spacer);
  const rowsY = between(gy[0], gy[1], hors);
  for (const [l0, l1] of between(ga[0], ga[1], verts))
    for (const [m0, m1] of rowsY) {
      const pa: Range = [l0 - e, l1 + e];
      const py: Range = [m0 - e, m1 + (m1 === gy[1] ? eh : e)];
      p.panes.push({ x: pa, y: py, z: [g0 - pane, g0], color: frame });
      p.panes.push({ x: pa, y: py, z: [g1, g1 + pane], color: frame });
      const ad: Range = [g1 + pane, g0 - pane];
      box([pa[0], pa[0] + ws], py, ad, spacer);
      box([pa[1] - ws, pa[1]], py, ad, spacer);
      box(pa, [py[0], py[0] + ws], ad, spacer);
      box(pa, [py[1] - ws, py[1]], ad, spacer);
      for (const d of [[g0, F - tf], [F - gr, g1]] as Range[]) {
        box([l0 - gw, l0 + gp], [m0 - gw, m1 + gw], d, gasket);
        box([l1 - gp, l1 + gw], [m0 - gw, m1 + gw], d, gasket);
        box([l0, l1], [m0 - gw, m0 + gp], d, gasket);
        box([l0, l1], [m1 - gp, m1 + gw], d, gasket);
      }
    }

  // receptors: the head's top plate with legs lapping the frame front and
  // back, closed with bulb gaskets; the sill's full-depth tray, its room-side
  // leg turned up
  const rt = TCR.recT * IN;
  const rh = TCR.sillRec * IN;
  const hr = TCR.headRec * IN;
  const lap = TCR.lap * IN;
  const hz0 = y1 - TCR.legDown * IN;
  box([a0, a1], [y1 + hr - rt, y1 + hr], [B - lap, F + lap], frame);
  box([a0, a1], [hz0, y1 + hr], [F + lap - rt, F + lap], frame);
  box([a0, a1], [hz0, y1 + hr], [B - lap, B - lap + rt], frame);
  const bulb = TCR.bulb * IN;
  box([a0, a1], [hz0 + IN / 16, hz0 + IN / 16 + bulb], [F, F + lap - rt], gasket);
  box([a0, a1], [hz0 + IN / 16, hz0 + IN / 16 + bulb], [B - lap + rt, B], gasket);
  box([a0, a1], [y0 - rh, y0], [B - rt, F], frame);
  box([a0, a1], [y0, y0 + TCR.recUp * IN], [B - rt, B], frame);
  // weep holes in the sill receptor's face at each vertical
  const [wa, wh] = TCR.weep.map((v) => v * IN);
  for (const m of verts) {
    const mc = (m[0] + m[1]) / 2;
    box([mc - wa / 2, mc + wa / 2], [y0 - rh / 2 - wh / 2, y0 - rh / 2 + wh / 2], [F, F + 0.002], gasket);
  }
  // sealant joints at the outside and inside faces, all round
  const jj = TCR.jambJoint * IN;
  const jh = TCR.joint * IN;
  const seal = c(XT.colors.sealant);
  // in the stair tower the unit sits on 1/4" shims over the sill flashing
  // (TOWER_TCR_SILL; Collin 2026-12-05): the sill joint is the shim joint
  const shimmed = isTowerTcr(w);
  const sj = shimmed ? TOWER_TCR_SILL.shim * IN : jh;
  const bot = y0 - rh - sj;
  const top = y1 + hr + jh;
  const [onCol0, onCol1] = jambsOnColumns(w);
  for (const d of [[F - IN / 2, F - IN / 16], [B + IN / 16, B + IN / 2]] as Range[]) {
    if (!onCol0) box([a0 - jj, a0], [bot, top], d, seal);
    if (!onCol1) box([a1, a1 + jj], [bot, top], d, seal);
    box([a0, a1], [bot, y0 - rh], d, seal);
  }
  if (shimmed) {
    // the shims: under each jamb and each vertical, between the sealant joints
    const sl = TOWER_TCR_SILL.shimLen * IN;
    const shim = c(XT.colors.spacer);
    const at = [a0 + sl / 2, ...verts.map((m) => (m[0] + m[1]) / 2), a1 - sl / 2];
    for (const m of at) box([m - sl / 2, m + sl / 2], [bot, y0 - rh], [B + IN / 2, F - IN / 2], shim);
  }
  box([a0, a1], [y1 + hr, top], [F - IN / 4, F + (3 / 16) * IN], seal);
  box([a0, a1], [y1 + hr, top], [B + IN / 16, B + IN / 2], seal);
};

// An OBE Reliance curtain wall unit in full (every CW-tagged window; Collin
// 2026-12-05: "use the Reliance Curtainwall - 5.2 asset for all curtainwall
// frames"): the shared Reliance frame (reliance.ts), its caps in the window's
// front plane (4-7/8" behind the brick, the asset's backup face), on 3/8"
// joints: backer rod and sealant at the outside face, sealant at the inside.
// The sill sits on the flashing (rectParts), as the other units do.
const cwParts = (w: WindowSpec, p: Parts, o: { a: Range; y: Range }) => {
  const dep = windowDepths(w);
  const F = dep.front;
  const B = dep.back;
  const [a0, a1] = o.a;
  const [y0, y1] = o.y;
  const s = WINDOW_SYSTEMS[w.sys].sight * IN;
  const ga: Range = [a0 + s, a1 - s];
  const gy: Range = [y0 + s, y1 - s];
  const verts = mullionRanges(ga[0], ga[1], w.cols, s);
  const hors = mullionRanges(gy[0], gy[1], [...w.rows].reverse(), s);
  const frame = c(COL.frame);
  // depth from the cover face -> the unit's local z (out is +z)
  const dz = (d: Range): Range => [F - d[1], F - d[0]];
  relianceFrame(
    {
      box: (a, y, d, color) => p.boxes.push({ x: a, y, z: dz(d), color }),
      pane: (a, y, d) => p.panes.push({ x: a, y, z: dz(d), color: frame }),
    },
    o.a,
    o.y,
    verts,
    hors,
  );
  const jj = RELIANCE.brickJoint * IN;
  const seal = c(XT.colors.sealant);
  const box = (a: Range, y: Range, d: Range) => p.boxes.push({ x: a, y, z: d, color: seal });
  const [onCol0, onCol1] = jambsOnColumns(w);
  for (const d of [[F - IN / 2, F - IN / 16], [B - jj, B + jj]] as Range[]) {
    if (!onCol0) box([a0 - jj, a0], [y0, y1 + jj], d);
    if (!onCol1) box([a1, a1 + jj], [y0, y1 + jj], d);
    box([a0, a1], [y1, y1 + jj], d);
  }
};

const rectParts = (w: WindowSpec, p: Parts) => {
  const sys = WINDOW_SYSTEMS[w.sys];
  const dep = windowDepths(w);
  const setting = WINDOW_WALLS[w.wall].setting;
  const o = outline(w);
  if (o.kind !== "rect") return;
  if (setting === "interior" && w.sys === "SF") return xtParts(w, p, o);
  const [a0, a1] = o.a;
  const [y0, y1] = o.y;
  const b = sys.border * IN;
  const s = sys.sight * IN;
  const fd: Range = [dep.back, dep.front];
  const frame = c(COL.frame);
  const box = (a: Range, y: Range, d: Range, color: THREE.Color) => p.boxes.push({ x: a, y, z: d, color });
  // a door in the bottom row (WindowSpec.door): no sill under it, its jamb
  // mullions down to its sill
  const door = doorSpan(w);
  // [lo, hi] less the door's full width (its jambs' outer edges)
  const besideDoor = (lo: number, hi: number): Range[] =>
    door ? ([[lo, door.out[0]], [door.out[1], hi]] as Range[]).filter(([u, v]) => v - u > 1e-3) : [[lo, hi]];
  // every 3000XT unit is the asset library's model in full (xtParts; Collin
  // 2026-12-03: the default for Series 3000XT), unless it carries a door or
  // solid panels, which the simple frame below handles
  const xt = isXtUnit(w);
  // and every TCR-225 window (tagged WW) is the asset library's model in full
  // too (tcrParts; Collin 2026-12-05: the default for TCR-225), on the same
  // terms; the overhead doors framed in the WW system keep the simple frame
  const tcr = isTcrUnit(w);
  // and every Reliance curtain wall (tagged CW) is the asset library's
  // Reliance Curtainwall - 5.2 frame (cwParts; Collin 2026-12-05), same terms
  const cw = w.sys === "CW" && w.tag.startsWith("CW") && !door && !w.panelRows;
  if (xt) xtParts(w, p, o);
  else if (tcr) tcrParts(w, p, o);
  else if (cw) cwParts(w, p, o);
  else {
  // perimeter
  box([a0, a0 + b], [y0, y1], fd, frame);
  box([a1 - b, a1], [y0, y1], fd, frame);
  for (const r of besideDoor(a0 + b, a1 - b)) box(r, [y0, y0 + b], fd, frame);
  box([a0 + b, a1 - b], [y1 - b, y1], fd, frame);
  // mullions (full height) and horizontals; rows are listed top to bottom
  const ga: Range = [a0 + b, a1 - b];
  const gy: Range = [y0 + b, y1 - b];
  for (const m of mullionRanges(ga[0], ga[1], w.cols, s)) {
    const jamb = door && door.jambs.some((j) => j[0] === m[0]);
    // the ones over the door stop at its head
    const over = door && m[0] > door.clear[0] && m[1] < door.clear[1];
    box(m, [jamb ? door.y0 : over ? door.head : gy[0], gy[1]], fd, frame);
  }
  for (const m of mullionRanges(gy[0], gy[1], [...w.rows].reverse(), s)) box(ga, m, fd, frame);
  const gz: Range = [dep.glass - 0.02, dep.glass + 0.02];
  if (!door) p.glass.push({ x: ga, y: gy, z: gz, color: c(COL.glass) });
  else {
    // the glass around the door: beside it, and over its head
    for (const r of besideDoor(ga[0], ga[1])) p.glass.push({ x: r, y: gy, z: gz, color: c(COL.glass) });
    p.glass.push({ x: door.out, y: [door.head, gy[1]], z: gz, color: c(COL.glass) });
    // the leaf (STOREFRONT_DOOR) on the frame's outer face: stiles, rails,
    // its glass, and the pull on the lock stile, across from the hinges
    const S = STOREFRONT_DOOR;
    const la: Range = [door.clear[0] + S.clear, door.clear[1] - S.clear];
    const ly: Range = [door.y0 + S.clear, door.head - S.clear];
    const ld: Range = [dep.front - S.leafT, dep.front];
    const st = S.stile;
    box([la[0], la[0] + st], ly, ld, frame);
    box([la[1] - st, la[1]], ly, ld, frame);
    box([la[0] + st, la[1] - st], [ly[1] - S.topRail, ly[1]], ld, frame);
    box([la[0] + st, la[1] - st], [ly[0], ly[0] + S.bottomRail], ld, frame);
    p.glass.push({ x: [la[0] + st, la[1] - st], y: [ly[0] + S.bottomRail, ly[1] - S.topRail], z: [ld[0] + 0.04, ld[1] - 0.04], color: c(COL.glass) });
    const pa = w.door!.hinge === "left" ? la[1] - st / 2 : la[0] + st / 2;
    const pd = S.pull.d;
    const pull = c(S.pull.finish);
    const py: Range = [door.y0 + S.pull.y - S.pull.len / 2, door.y0 + S.pull.y + S.pull.len / 2];
    box([pa - pd / 2, pa + pd / 2], py, [dep.front + S.pull.standoff - pd, dep.front + S.pull.standoff], pull);
    for (const e of [-1, 1]) {
      const sy = door.y0 + S.pull.y + e * (S.pull.len / 2 - pd);
      box([pa - pd / 4, pa + pd / 4], [sy - pd / 4, sy + pd / 4], [dep.front, dep.front + S.pull.standoff - pd], pull);
    }
  }
  // solid bottom panels: in the glass's plane, a little thicker so they cover it
  if (w.panelRows) {
    const hs = mullionRanges(gy[0], gy[1], [...w.rows].reverse(), s);
    box(ga, [gy[0], hs[w.panelRows - 1][0]], [dep.glass - 0.03, dep.glass + 0.03], c(COL.panel));
  }
  }

  if (setting === "interior") return;
  // the "2 Wythe Wall" test bay builds its own surround (TWO_WYTHE; Collin
  // 2026-12-05): brick, beam, flashing, steel, FRP, membranes and seals
  if (isTwoWythe(w)) return twoWytheParts(w, p);
  // the wall returning at the jambs and head, and the sill under the flashing
  const rw = REVEAL_W[setting];
  // in a 3D brick facade the returns stay behind the brick and its mortar
  // joints, so the brick ends show at the jambs
  // (the wing's west wall is all 3D brick too, WingWestBrick: its returns
  // met the brick's ends in one plane and flickered, Collin 2026-11-29)
  const inBrick = brickFacadeOf(w) !== null || w.wall === "WW" || w.wall === "NW" || w.wall === "EW";
  // in a 3D CMU facade the returns are block gray (Collin 2026-11-28)
  const inCmu = brickFacadeOf(w)?.unit === "cmu";
  const front = inBrick ? dep.face - TAN_BRICK.mortarSet - 0.01 : behindFace(setting) ? dep.face - 0.01 : dep.face;
  const rd: Range = [dep.back, front];
  const rev = c(inCmu ? CMU_BLOCK.reveal : REVEAL[setting]);
  // a jamb on a column has the column's side for its return (Collin
  // 2026-11-28: the two overlapped at the jambs)
  const [col0, col1] = jambsOnColumns(w);
  // (in the stair tower, on down past the flashing to the cut's bottom)
  const yr = y0 - towerSillDrop(w) - rw;
  if (!col0) box([a0 - rw, a0], [yr, y1 + rw], rd, rev);
  if (!col1) box([a1, a1 + rw], [yr, y1 + rw], rd, rev);
  box([a0, a1], [y1, y1 + rw], rd, rev);
  // the wall returning beside the door, from its sill up under the window
  // (in a Concrete-Brick bay the concrete is the jamb: ConcreteBrickWalls.tsx)
  if (door && !isConcreteBrickBay(w)) {
    box([door.out[0] - rw, door.out[0]], [door.y0, y0], rd, rev);
    box([door.out[1], door.out[1] + rw], [door.y0, y0], rd, rev);
  }
  // on a stone sill (BrickFacades.tsx) there is no wash or flashing
  if (inBrick && w.stoneSill) return;
  // in exposed concrete the sill is concrete too: no wash, no flashing
  // (Collin 2026-11-28)
  if (setting === "concrete") {
    for (const r of besideDoor(a0, a1)) box(r, [y0 - rw, y0], rd, rev);
    return;
  }
  // a 3000XT unit's sill receptor sits on the flashing
  const under = xt ? XT.sillRec * IN : 0;
  const flash = c(COL.flashing);
  const tip = dep.face + dep.sillProud;
  if (isTowerTcr(w)) {
    // the stair tower's TCR-225 units (TOWER_TCR_SILL; Collin 2026-12-05): the
    // flashing a shim joint below the receptor, falling from the room side
    // to its drip past the face; the wall's sill return under it
    const yb = y0 - towerSillUnder(w); // its top at the room side
    const yt = yb - TOWER_TCR_SILL.drop * IN; // and at the tip
    const d0 = dep.back + 0.05;
    const drip = 0.08;
    const prof = polyShape([
      [d0, yb],
      [tip, yt],
      [tip, yt - FLASH_T - drip],
      [tip - 0.025, yt - FLASH_T - drip],
      [tip - 0.025, yt - FLASH_T],
      [d0, yb - FLASH_T],
    ]);
    const geo = new THREE.ExtrudeGeometry(prof, { depth: a1 - a0, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(a1, 0, 0);
    p.shapes.push({ geo, color: COL.flashing });
    box([a0, a1], [yr, yt - FLASH_T], rd, rev);
    return;
  }
  for (const r of besideDoor(a0, a1)) box(r, [y0 - rw, y0 - FLASH_T - under], rd, setting === "brick" ? c(COL.wash) : rev);
  // sill flashing from the frame out past the face, with a drip
  // in 3D brick the top course ends exactly at the opening's bottom: lift the
  // flashing a hair so its top doesn't share that plane (Collin 2026-11-27)
  const lift = (inBrick ? FLASH_LIFT : 0) - under;
  for (const r of besideDoor(a0, a1)) {
    box(r, [y0 - FLASH_T + lift, y0 + lift], [dep.back + 0.05, tip], flash);
    box(r, [y0 - FLASH_T - 0.08 + lift, y0 - FLASH_T + lift], [tip - 0.025, tip], flash);
  }
};

const roundParts = (w: WindowSpec, p: Parts) => {
  const sys = WINDOW_SYSTEMS[w.sys];
  const dep = windowDepths(w);
  const setting = WINDOW_WALLS[w.wall].setting;
  const o = outline(w);
  if (o.kind !== "round") return;
  const [, cy] = o.c;
  const R = o.r;
  const fd: Range = [dep.back, dep.front];
  const isCW6 = w.tag === "CW6";
  const b = isCW6 ? sys.border * IN : ((ROUND_W22.d - ROUND_W22.dlo) / 2) * IN;
  const s = sys.sight * IN;
  // outer frame ring
  const ring = new THREE.Shape();
  circle(0, cy, R, ring);
  ring.holes.push(circle(0, cy, R - b));
  p.shapes.push({ geo: extrude(ring, fd), color: COL.frame });
  if (isCW6) {
    // 75" center lite in its own ring, four ring lites around it
    const rc = (ROUND_CW6.center / 2) * IN;
    const inner = new THREE.Shape();
    circle(0, cy, rc + s, inner);
    inner.holes.push(circle(0, cy, rc));
    p.shapes.push({ geo: extrude(inner, fd), color: COL.frame });
    const frame = c(COL.frame);
    const r0 = rc + s - 0.02;
    const r1 = R - b + 0.02;
    p.boxes.push({ x: [-s / 2, s / 2], y: [cy + r0, cy + r1], z: fd, color: frame });
    p.boxes.push({ x: [-s / 2, s / 2], y: [cy - r1, cy - r0], z: fd, color: frame });
    p.boxes.push({ x: [r0, r1], y: [cy - s / 2, cy + s / 2], z: fd, color: frame });
    p.boxes.push({ x: [-r1, -r0], y: [cy - s / 2, cy + s / 2], z: fd, color: frame });
  }
  const glass = new THREE.Shape();
  circle(0, cy, R - b + 0.01, glass);
  p.shapes.push({ geo: extrude(glass, [dep.glass - 0.02, dep.glass + 0.02]), color: "glass" });
  // the wall around the round opening: square pocket minus the circle
  const e = R + 0.05;
  const fill = polyShape([
    [-e, cy - e],
    [e, cy - e],
    [e, cy + e],
    [-e, cy + e],
  ]);
  fill.holes.push(circle(0, cy, R));
  const front = behindFace(setting) ? dep.face - 0.01 : dep.face;
  const fg = extrude(fill, [dep.back - 0.6, front]);
  if (setting === "tower") p.fillers.push(fg);
  else p.shapes.push({ geo: fg, color: REVEAL[setting] });
  // no sill flashing under a round unit: a straight tick can't follow the
  // circle (Collin 2026-12-04)
};

const rakedParts = (w: WindowSpec, p: Parts) => {
  const sys = WINDOW_SYSTEMS[w.sys];
  const dep = windowDepths(w);
  const fd: Range = [dep.back, dep.front];
  const b = sys.border * IN;
  const s = sys.sight * IN;
  const outer = rakedCorners(w);
  const inner = rakedCorners(w, b);
  const frame = polyShape(outer);
  frame.holes.push(polyPath(inner));
  p.shapes.push({ geo: extrude(frame, fd), color: COL.frame });
  // one vertical mullion at the middle, between the sloped inner edges
  const t = Math.tan((RAKED_W6.angle * Math.PI) / 180);
  const yb = (inner[0][1] + inner[1][1]) / 2;
  const yt = (inner[3][1] + inner[2][1]) / 2;
  const mull = polyShape([
    [-s / 2, yb - (s / 2) * t],
    [s / 2, yb + (s / 2) * t],
    [s / 2, yt + (s / 2) * t],
    [-s / 2, yt - (s / 2) * t],
  ]);
  p.shapes.push({ geo: extrude(mull, fd), color: COL.frame });
  p.shapes.push({ geo: extrude(polyShape(inner), [dep.glass - 0.02, dep.glass + 0.02]), color: "glass" });
  // precast around it: bounding pocket minus the parallelogram
  const bb = outlineBox(outline(w));
  const e = 0.05;
  const fill = polyShape([
    [bb.a[0] - e, bb.y[0] - e],
    [bb.a[1] + e, bb.y[0] - e],
    [bb.a[1] + e, bb.y[1] + e],
    [bb.a[0] - e, bb.y[1] + e],
  ]);
  fill.holes.push(polyPath(outer));
  p.fillers.push(extrude(fill, [dep.back - 0.6, dep.face]));
};

// an overhead door (tag OHD): not a window but 4/A640's door (overheadDoor.ts;
// Collin 2026-12-08), its outline the rough opening in the masonry, its steel
// jamb on the main walls' inside face
export const isOhd = (w: WindowSpec) => w.tag === "OHD";
const ohdParts = (w: WindowSpec, p: Parts) => {
  const o = outline(w);
  if (o.kind !== "rect") return;
  const t = OHD_DETAIL.casing.t;
  const total = w.rows.reduce((s, r) => s + r, 0);
  const panelRows = w.panelRows ?? 0;
  const panel = panelRows ? (w.rows.slice(-panelRows).reduce((s, r) => s + r, 0) / total) * (o.y[1] - o.y[0]) : undefined;
  const d = ohdBoxes({
    a: [o.a[0] + t, o.a[1] - t],
    y: [o.y[0], o.y[1] - t],
    face: WINDOW_WALLS[w.wall].face,
    inner: ohdInner(w),
    cols: w.cols.length,
    rows: w.rows.length - panelRows,
    panel,
  });
  p.boxes.push(...d.boxes);
  p.glass.push(...d.glass);
};

const buildWindow = (w: WindowSpec): Parts => {
  const p: Parts = { boxes: [], glass: [], panes: [], shapes: [], fillers: [] };
  if (isOhd(w)) ohdParts(w, p);
  else if (w.shape === "round") roundParts(w, p);
  else if (w.shape === "raked") rakedParts(w, p);
  else rectParts(w, p);
  return p;
};

// local -> world matrix of a window
const placeMatrix = (w: WindowSpec) => {
  const f = wallFrame(w);
  return new THREE.Matrix4().makeRotationY(f.rotY).setPosition(f.x, 0, f.z);
};

export const Windows: React.FC = () => {
  const built = useMemo(() => {
    const siding = corrugatedTexture(1, 1, 17, "newWhite");
    const concrete = concreteTexture();
    // the 2 Wythe Wall's beams: the columns' weathered precast (Collin 2026-12-06)
    const precast = concreteTexture("precast");
    const units = WINDOWS.map((w, i) => {
      const p = buildWindow(w);
      const m = placeMatrix(w);
      const tone = glassTone(i);
      const glassColor = new THREE.Color(COL.glass).multiplyScalar(tone);
      // fillers carry the wall's own texture, mapped in world space
      const fillers = p.fillers.map((g) => {
        const geo = worldUV(g.applyMatrix4(m));
        return { geo, tex: WINDOW_WALLS[w.wall].setting === "tower" ? siding : isTwoWythe(w) ? precast : concrete };
      });
      return {
        key: `${w.tag}-${i}`,
        f: wallFrame(w),
        boxes: p.boxes.length ? boxesGeometry(p.boxes) : null,
        glass: p.glass.length ? boxesGeometry(p.glass) : null,
        panes: p.panes.length ? boxesGeometry(p.panes) : null,
        glassColor,
        clear: clearGlass(w),
        shapes: p.shapes,
        fillers,
      };
    });
    return units;
  }, []);

  return (
    <group name="Windows">
      {built.map((u) => (
        <group key={u.key}>
          <group position={[u.f.x, 0, u.f.z]} rotation={[0, u.f.rotY, 0]}>
            {u.boxes ? (
              <mesh geometry={u.boxes}>
                <meshLambertMaterial vertexColors />
              </mesh>
            ) : null}
            {u.glass ? (
              <mesh geometry={u.glass}>
                {u.clear ? (
                  <meshBasicMaterial color={u.glassColor} transparent opacity={GLASS_OPACITY} depthWrite={false} />
                ) : (
                  <meshBasicMaterial color={u.glassColor} />
                )}
              </mesh>
            ) : null}
            {u.panes ? (
              <mesh geometry={u.panes}>
                {u.clear ? (
                  <meshBasicMaterial color={u.glassColor} transparent opacity={XT.paneOpacity} depthWrite={false} />
                ) : (
                  <meshBasicMaterial color={u.glassColor} />
                )}
              </mesh>
            ) : null}
            {u.shapes.map((s, j) => (
              <mesh key={j} geometry={s.geo}>
                {s.color === "glass" ? (
                  // the raked and round lites go clear with their level too
                  u.clear ? (
                    <meshBasicMaterial color={u.glassColor} transparent opacity={GLASS_OPACITY} depthWrite={false} />
                  ) : (
                    <meshBasicMaterial color={u.glassColor} />
                  )
                ) : (
                  <meshLambertMaterial color={s.color} />
                )}
              </mesh>
            ))}
          </group>
          {u.fillers.map((f, j) => (
            <mesh key={"f" + j} geometry={f.geo}>
              <meshLambertMaterial map={f.tex} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};
