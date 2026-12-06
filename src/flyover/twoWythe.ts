// The "2 Wythe Wall" window detail (TWO_WYTHE in plan.ts; 1/A933 sill, 2/A933
// jamb, the head after 3/A933; Collin 2026-12-05): first built at W30, then
// every shell window at Levels 1 and 2 of the wing (Collin 2026-12-05: the
// whole wing is two wythes; not the Tree Box, not the storefronts down to
// the floor). Built in the window's own frame (Windows.tsx): a along the
// wall, y up, d outward (+), the brick's outside face at dep.face. The walls
// themselves (outer tan brick, collar joint, painted inner wythe) are
// BrickFacades.tsx's, opened to the holes here (twoWytheHoles); this builds
// the concrete beam over each opening and the window's whole surround.
import * as THREE from "three";
import { Box, MasonryUnit } from "./TanBrick";
import { H, OBE_3000XT as XT, PIERS, TAN_BRICK, TWO_WYTHE as TW, WINDOW_COLORS as COL, WINDOWS, WindowSpec, WING_INTERIOR, WING_ROOF } from "./plan";
import { IN, outline, WINDOW_WALLS, wallFrame, windowDepths } from "./windowGeometry";
import { WING_WALLS, WingWall, wingWallOf } from "./wingWalls";

type Range = [number, number];
type Parts = { boxes: Box[]; shapes: { geo: THREE.BufferGeometry; color: string }[]; fillers: THREE.BufferGeometry[] };

// the wing's levels (as WingInterior.tsx)
const L2_TOP = H.l2;
const L2_BOT = H.l2 - WING_INTERIOR.slab;
export const L3_TOP = WING_ROOF.y - 0.3;
const L3_BOT = L3_TOP - WING_INTERIOR.slab;
// a window's level: the slab over it (its top), and that slab's underside
const over = (w: WindowSpec): Range => (w.y0 < L2_BOT ? [L2_BOT, L2_TOP] : [L3_BOT, L3_TOP]);

// the wing's shell windows at Levels 1 and 2, but not the storefronts down
// to the floor (W1, SF-A: no brick sill) nor the Tree Box (its own walls)
export const isTwoWythe = (w: WindowSpec) =>
  wingWallOf(w.wall, w.u) !== null && !w.shape && w.y0 > 0.5 && w.y0 < L3_BOT && w.w > 0;
// the outer wythe's back, its mortar bed included (BrickFacades BRICK_BACK)
const OUTER_DEPTH = TAN_BRICK.depth + 0.01;

// the window's opening, layer by layer (ft, window frame)
const layout = (w: WindowSpec) => {
  const dep = windowDepths(w);
  const o = outline(w);
  if (o.kind !== "rect") throw new Error("2 wythe: rect windows only");
  const [a0, a1] = o.a;
  const [y0, y1] = o.y;
  const ext = dep.face;
  const outBack = ext - OUTER_DEPTH;
  const innFront = outBack - TW.collar * IN;
  const Wi = innFront - TW.wythe * IN; // the inner wythe's inside face
  const F = dep.front;
  const B = dep.back;
  const rt = XT.recT * IN;
  const st = TW.steel * IN;
  const m = TW.membrane * IN;
  const j = TW.joint * IN;
  // frame edge to rough brick: shim + membrane, FRP, steel or parge
  const eM = TW.shim * IN; // membrane's outer face
  const eF = eM + TW.frpJamb * IN; // FRP's outer face
  const g = eF + st; // the rough opening
  const R0 = y0 - XT.sillRec * IN; // the sill receptor's underside
  const T = R0 - m - TW.flashing * IN; // the sill FRP's top
  const yS = T - TW.frpSill * IN; // its underside: the ledge's top, the bed's top
  const yL = yS - st; // the ledge's underside
  const yB = yS - TW.bed * IN; // the brick's top
  const yH = y1 + XT.headRec * IN; // the head receptor's top
  const RH = yH + g; // the beam's soffit
  const Ds1 = B - rt - j; // stop bar, room side of the joint
  const Ds0 = Ds1 - st;
  return { dep, a0, a1, y0, y1, ext, outBack, innFront, Wi, F, B, rt, st, m, j, eM, eF, g, R0, T, yS, yL, yB, yH, RH, Ds0, Ds1 };
};

// the opening the outer wythe stops at, for BrickFacades: half its width
// past the window's center, and its sill and head (on the shelf angle)
export const twoWytheOpening = (w: WindowSpec) => {
  const L = layout(w);
  return { half: (L.a1 - L.a0) / 2 + L.g, y: [L.yB, L.RH + TW.shelf.t * IN] as Range };
};
// the openings in the walls' inner wythe and collar (BrickFacades), as a:
// the rough opening (the collar's with the pocket patch round it), and the
// beam over the whole bay, up to the slab
export const twoWytheHoles = (w: WindowSpec) => {
  const L = layout(w);
  const rough: Range = [L.a0 - L.g, L.a1 + L.g];
  const bay = bayOf(w, rough, [L.yB, L.RH]);
  const top = over(w)[1];
  const pt = TW.patch * IN;
  return {
    inner: [
      { a: rough, y: [L.yB, L.RH] as Range },
      { a: bay, y: [L.RH, top] as Range },
    ],
    collar: [
      { a: [rough[0] - pt, rough[1] + pt] as Range, y: [L.yB - pt, L.RH] as Range },
      { a: bay, y: [L.RH, top] as Range },
    ],
  };
};

// the beam's return round an outside corner (WingWall.ret), if this window's
// bay reaches it: the other wall, its s from its pier's center to the
// corner, and the heights (Collin 2026-12-05: grid B's beam over W29 turns
// the grid 10 corner and runs back to the column)
export const twoWytheReturn = (w: WindowSpec) => {
  const ww = wingWallOf(w.wall, w.u);
  if (!ww?.ret) return null;
  const L = layout(w);
  const rough: Range = [L.a0 - L.g, L.a1 + L.g];
  const bay = bayOf(w, rough, [L.yB, L.RH]);
  const f = wallFrame(w);
  const [cx, cz] = WINDOW_WALLS[w.wall].at(w.u);
  const c = (cx - ww.o[0]) * ww.dir[0] + (cz - ww.o[1]) * ww.dir[1];
  const sg = f.right[0] * ww.dir[0] + f.right[1] * ww.dir[1];
  const aEnd = sg * (ww.inner[0] - c);
  if (Math.abs(bay[0] - aEnd) > 0.05 && Math.abs(bay[1] - aEnd) > 0.05) return null;
  const rw = (WING_WALLS as Record<string, WingWall>)[ww.ret.wall];
  const pier = PIERS.find((q) => rw.pier(q.name));
  if (!pier) return null;
  const px = pier.poly.reduce((t, q) => t + q[0], 0) / pier.poly.length;
  const pz = pier.poly.reduce((t, q) => t + q[1], 0) / pier.poly.length;
  const sP = (px - rw.o[0]) * rw.dir[0] + (pz - rw.o[1]) * rw.dir[1];
  const [ceil, top] = over(w);
  return { rw, s: [sP, ww.ret.corner] as Range, RH: L.RH, ceil, top, L };
};

// a along the wall at u (the wall line)
const aOf = (w: WindowSpec, u: number) => {
  const at = WINDOW_WALLS[w.wall].at;
  const [cx, cz] = at(w.u);
  const [x, z] = at(u);
  const r = wallFrame(w).right;
  return (x - cx) * r[0] + (z - cz) * r[1];
};

// the window's bay along the wall: out to the piers' centers each side (the
// beam's ends die in them), split halfway with a neighbor on the same level
// in the same bay, and inside the wall's inner face span
const bayOf = (w: WindowSpec, rough: Range, yr: Range): Range => {
  const ww = wingWallOf(w.wall, w.u) as WingWall;
  const f = wallFrame(w);
  const ad = (x: number, z: number) => [(x - f.x) * f.right[0] + (z - f.z) * f.right[1], (x - f.x) * f.out[0] + (z - f.z) * f.out[1]];
  let lo = -Infinity, hi = Infinity;
  for (const p of PIERS.filter((q) => ww.pier(q.name))) {
    const cx = p.poly.reduce((t, q) => t + q[0], 0) / p.poly.length;
    const cz = p.poly.reduce((t, q) => t + q[1], 0) / p.poly.length;
    const [a, d] = ad(cx, cz);
    if (Math.abs(d) > 2.5) continue;
    if (a < rough[0]) lo = Math.max(lo, a);
    if (a > rough[1]) hi = Math.min(hi, a);
  }
  const plo = lo, phi = hi;
  for (const n of WINDOWS) {
    if (n === w || n.wall !== w.wall || n.w <= 0) continue;
    const ny: Range = [n.y0, n.y0 + n.h / 12];
    if (ny[1] < yr[0] || ny[0] > yr[1]) continue;
    const c = aOf(w, n.u);
    const na: Range = [c - n.w / 24 - 0.1, c + n.w / 24 + 0.1];
    // (only one in the same pier-to-pier bay)
    if (na[1] <= rough[0] && na[1] > plo) lo = Math.max(lo, (na[1] + rough[0]) / 2);
    if (na[0] >= rough[1] && na[0] < phi) hi = Math.min(hi, (na[0] + rough[1]) / 2);
  }
  // the wall's inner face span, as a
  const [cx, cz] = WINDOW_WALLS[w.wall].at(w.u);
  const c = (cx - ww.o[0]) * ww.dir[0] + (cz - ww.o[1]) * ww.dir[1];
  const sg = f.right[0] * ww.dir[0] + f.right[1] * ww.dir[1];
  const ia = [sg * (ww.inner[0] - c), sg * (ww.inner[1] - c)];
  lo = Math.max(lo, Math.min(...ia));
  hi = Math.min(hi, Math.max(...ia));
  const m = (TW.patch + 1) * IN;
  return [Math.min(lo, rough[0] - m), Math.max(hi, rough[1] + m)];
};

// rectangle minus rectangle
type Rect = { a: Range; y: Range };
const minus = (r: Rect, h: Rect): Rect[] => {
  const a0 = Math.max(r.a[0], h.a[0]), a1 = Math.min(r.a[1], h.a[1]);
  const y0 = Math.max(r.y[0], h.y[0]), y1 = Math.min(r.y[1], h.y[1]);
  if (a0 >= a1 || y0 >= y1) return [r];
  const out: Rect[] = [];
  if (r.a[0] < a0) out.push({ a: [r.a[0], a0], y: r.y });
  if (a1 < r.a[1]) out.push({ a: [a1, r.a[1]], y: r.y });
  if (r.y[0] < y0) out.push({ a: [a0, a1], y: [r.y[0], y0] });
  if (y1 < r.y[1]) out.push({ a: [a0, a1], y: [y1, r.y[1]] });
  return out;
};

// a (d, y) profile run along a
const along = (pts: [number, number][], a: Range) =>
  new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([d, y]) => new THREE.Vector2(d, y))), { depth: a[1] - a[0], bevelEnabled: false })
    .rotateY(-Math.PI / 2)
    .translate(a[1], 0, 0);
// an (a, y) outline run through d
const through = (pts: [number, number][], d: Range) =>
  new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, y]) => new THREE.Vector2(a, y))), { depth: d[1] - d[0], bevelEnabled: false }).translate(0, 0, d[0]);
// a rod (backer rod, screw, anchor) of radius r between two points on one axis
const rod = (axis: "a" | "y" | "d", c: [number, number, number], len: number, r: number) => {
  const g = new THREE.CylinderGeometry(r, r, len, 14);
  if (axis === "a") g.rotateZ(Math.PI / 2);
  if (axis === "d") g.rotateX(Math.PI / 2);
  return g.translate(c[0], c[1], c[2]);
};

// a frame of mitered pieces between an inner and an outer rectangle, each
// side run through its own d: the sill mitered at its ends, the jambs run
// square up to top, no head piece (the steel stops at the head's concrete;
// Collin 2026-12-05)
type Side = "sill" | "right" | "left";
const headless = (inner: Rect, outer: Rect, top: number, d: (s: Side) => Range) => {
  const [ia0, ia1] = inner.a, [iy0] = inner.y;
  const [oa0, oa1] = outer.a, [oy0] = outer.y;
  const pieces: [Side, [number, number][]][] = [
    ["sill", [[oa0, oy0], [oa1, oy0], [ia1, iy0], [ia0, iy0]]],
    ["right", [[oa1, oy0], [oa1, top], [ia1, top], [ia1, iy0]]],
    ["left", [[oa0, top], [oa0, oy0], [ia0, iy0], [ia0, top]]],
  ];
  return pieces.map(([s, pts]) => through(pts, d(s)));
};
const grow = (r: Rect, e: number): Rect => ({ a: [r.a[0] - e, r.a[1] + e], y: [r.y[0] - e, r.y[1] + e] });

// the inner wythe's brick: the tan brick's size and bond, painted
export const PAINTED: MasonryUnit = {
  ...TAN_BRICK,
  depth: TW.wythe * IN,
  colors: TW.colors.paint,
  mortar: TW.colors.paintMortar,
};

// head joints of the outer wythe in course `course` (BrickFacades: s along
// the wall from its origin, a head joint of the unshifted courses at its
// bond, the odd courses half a brick back), as a in this window
const outerHeadJoints = (w: WindowSpec, course: number, a: Range) => {
  const ww = wingWallOf(w.wall, w.u) as WingWall;
  const f = wallFrame(w);
  const c = (f.x - ww.o[0]) * ww.dir[0] + (f.z - ww.o[1]) * ww.dir[1]; // the window's center, as s
  const sg = f.right[0] * ww.dir[0] + f.right[1] * ww.dir[1];
  const par = ((course % 2) + 2) % 2;
  const out: number[] = [];
  const n0 = Math.floor((c - 60 - ww.bond) / TAN_BRICK.w);
  for (let n = n0; n < n0 + Math.ceil(120 / TAN_BRICK.w) + 2; n++) {
    const at = sg * (ww.bond - par * (TAN_BRICK.w / 2) + n * TAN_BRICK.w - c);
    if (at > a[0] && at < a[1]) out.push(at);
  }
  return out.sort((p, q) => p - q);
};

export const twoWytheParts = (w: WindowSpec, p: Parts) => {
  const L = layout(w);
  const { a0, a1, y0, y1, ext, outBack, innFront, Wi, F, B, rt, st, m, j, eM, eF, g, R0, T, yS, yL, yB, yH, RH, Ds0, Ds1 } = L;
  const col = (hex: string) => new THREE.Color(hex);
  const C = TW.colors;
  const steel = col(C.steel), frp = col(C.frp), mem = col(C.membrane), parge = col(C.parge), seal = col(XT.colors.sealant);
  const box = (a: Range, y: Range, d: Range, color: THREE.Color) => p.boxes.push({ x: a, y, z: d, color });
  const shape = (geo: THREE.BufferGeometry, color: string) => p.shapes.push({ geo, color });

  const rough: Rect = { a: [a0 - g, a1 + g], y: [yB, RH] };
  const bay = bayOf(w, rough.a, rough.y);
  const [ceil, top] = over(w); // the slab over it
  const pt = TW.patch * IN;

  // ---- the wall round it (its wythes and collar: BrickFacades) -----------
  // the former window pocket patched in the collar round the jambs and sill
  const collarD: Range = [innFront, outBack];
  const patch = col(C.patch);
  box([rough.a[0] - pt, rough.a[0]], [yB - pt, RH], collarD, patch);
  box([rough.a[1], rough.a[1] + pt], [yB - pt, RH], collarD, patch);
  box(rough.a, [yB - pt, yB], collarD, patch);
  // the concrete beam over it, the bay's width, up to the slab, its face in
  // the frame's face plane
  const beam = new THREE.BoxGeometry(bay[1] - bay[0], top - RH, F - Wi).translate((bay[0] + bay[1]) / 2, (RH + top) / 2, (F + Wi) / 2);
  p.fillers.push(beam);
  // between the beam's face and the outer wythe: grout, and over the opening
  // the shelf angle the outer wythe sits on (3/A933)
  const sh = TW.shelf;
  const grout = col(TAN_BRICK.mortar);
  for (const r of minus({ a: bay, y: [RH, top] }, { a: rough.a, y: [RH, RH + sh.up * IN] })) box(r.a, r.y, [F, outBack], grout);
  box(rough.a, [RH + sh.t * IN, RH + sh.up * IN], [F + sh.t * IN, outBack], grout);
  const shelf = col(C.shelf);
  const toe = ext + sh.toe * IN;
  box(rough.a, [RH, RH + sh.t * IN], [F, toe], shelf);
  box(rough.a, [RH + sh.t * IN, RH + sh.up * IN], [F, F + sh.t * IN], shelf);
  // the stainless drip at its toe, set in sealant, turned down and out
  const dt = 0.03 * IN; // 0.03" stainless
  const dr = 0.35 * IN;
  shape(
    along(
      [
        [toe - 0.5 * IN, RH],
        [toe, RH],
        [toe + dr, RH - dr],
        [toe + dr - 0.04 * IN, RH - dr],
        [toe - 0.02 * IN, RH - dt],
        [toe - 0.5 * IN, RH - dt],
      ],
      rough.a,
    ),
    C.ss,
  );
  // the membrane on the soffit, bridging the beam / angle joint, stopping
  // 1/2" short of the toe
  box(rough.a, [RH - m, RH], [F, toe - 0.5 * IN], mem);
  // weep vents in the outer wythe's first course over the angle, 24" o.c.
  const bh = TAN_BRICK.h, bj = TAN_BRICK.joint;
  let k = Math.floor((RH + sh.t * IN) / bh + 1e-6);
  if ((k + 1) * bh - bj / 2 - (RH + sh.t * IN) < 0.06) k++;
  const vy: Range = [Math.max(RH + sh.t * IN, k * bh + bj / 2), (k + 1) * bh - bj / 2];
  const joints = outerHeadJoints(w, k, [rough.a[0] + 0.25, rough.a[1] - 0.25]);
  const vent = col("#3b3b39");
  for (let i = 1; i < joints.length; i += 3) box([joints[i] - bj * 0.45, joints[i] + bj * 0.45], vy, [ext - 0.25, ext - 0.004], vent);

  // ---- the sill (1/A933) -------------------------------------------------
  const Ff = F + IN / 16; // the sill receptor's face
  const sillA: Range = [a0 - eF, a1 + eF];
  const k12 = TW.wash / 12;
  const yAt = (d: number) => T - k12 * (d - Ff); // the wash line from the FRP's front edge
  // leveling bed / sloped wash on both wythes, the collar under it full
  shape(along([[Wi, yB], [ext, yB], [ext, yAt(ext)], [Ff, T], [Ff, yS], [Wi, yS]], rough.a), COL.wash);
  // 3/4" FRP strip the receptor bears on, over the brick and the steel ledge
  box(sillA, [yS, T], [Ds1, Ff], frp);
  // metal sill flashing: back edge under the receptor, down the wash and
  // out past the face to a hemmed drip
  const ft = TW.flashing * IN;
  const tip = ext + L.dep.sillProud;
  const yt = yAt(tip);
  const yD = yt - TW.drip * IN;
  const hem = TW.hem * IN;
  shape(
    along(
      [
        [F - TW.flashBack * IN, T],
        [Ff, T],
        [tip - ft, yAt(tip - ft)],
        [tip - ft, yD + ft],
        [tip - hem, yD + ft],
        [tip - hem, yD],
        [tip, yD],
        [tip, yt + ft],
        [Ff, T + ft],
        [F - TW.flashBack * IN, T + ft],
      ],
      rough.a,
    ),
    COL.flashing,
  );
  // pan membrane under the receptor, lapping the flashing's back; its back
  // dam up the receptor's room-side leg, its end dams 6" up each jamb
  const rodS = j / 2;
  const sealTopS = y0 + TW.stopIn * IN;
  box([a0 - eM, a1 + eM], [R0 - m, R0], [B - rt, F - 0.5 * IN], mem);
  box([a0 - eM, a1 + eM], [R0 - m, sealTopS - j - 2 * rodS], [B - rt - m, B - rt], mem);
  for (const e of [-1, 1]) {
    const at = e < 0 ? a0 - eM : a1 + eM;
    box(e < 0 ? [at, at + m] : [at - m, at], [R0 - m, R0 + TW.panDam * IN], [B - rt, F - 0.5 * IN], mem);
  }
  // the receptor's integral end dams
  const fr = col(COL.frame);
  box([a0 - rt, a0], [R0, y0 + IN], [B - rt, Ff], fr);
  box([a1, a1 + rt], [R0, y0 + IN], [B - rt, Ff], fr);
  // sealant fillet, receptor to flashing, below the weeps
  const fl = TW.fillet * IN;
  shape(along([[Ff, T + ft], [Ff + fl, yAt(Ff + fl) + ft], [Ff, R0 + fl]], [a0, a1]), XT.colors.sealant);

  // ---- the steel picture frame: ledges and jamb / head legs --------------
  const padS = TW.frpSillPad * IN;
  const padJ = TW.frpJamb * IN;
  box([a0 - g, a1 + g], [yL, yS], [Ds0, Wi - padS], steel); // sill ledge
  box([a0 - g, a0 - eF], [yL, RH], [Ds0, Wi - padJ], steel); // jamb face legs
  box([a1 + eF, a1 + g], [yL, RH], [Ds0, Wi - padJ], steel);
  // (no head leg: the frame runs up to the head's concrete)
  // the stop bars, mitered, from the ledges in past the frame's edge
  const stopIn = TW.stopIn * IN;
  const stopInner: Rect = { a: [a0 + stopIn, a1 - stopIn], y: [y0 + stopIn, y1 - stopIn] };
  for (const geo of headless(stopInner, { a: [a0 - g, a1 + g], y: [yL, RH] }, RH, () => [Ds0, Ds1])) shape(geo, C.steel);
  // the expressed casing on the wall's inside face, its FRP pads behind,
  // the sealant bead at its outer edge, all mitered
  const casIn: Rect = { a: [a0 - eF, a1 + eF], y: [yS, RH - st] };
  const casOut = grow(casIn, TW.casing * IN);
  const pad = (s: Side) => (s === "sill" ? padS : padJ);
  for (const geo of headless(casIn, casOut, RH, (s) => [Wi - pad(s) - st, Wi - pad(s)])) shape(geo, C.steel);
  for (const geo of headless(casIn, casOut, RH, (s) => [Wi - pad(s), Wi])) shape(geo, C.frp);
  // the head's concrete is thicker than the wall below (the photo; Collin
  // 2026-12-05): from the beam's soffit up to Level 3's slab it comes in to
  // the stop bars' room face, so the steel Z (stop bars, jamb legs) and the
  // casing's jambs all die into its underside
  const dHead = Ds0;
  for (const r of [{ a: bay, y: [RH, ceil] as Range }])
    p.fillers.push(new THREE.BoxGeometry(r.a[1] - r.a[0], r.y[1] - r.y[0], Wi - dHead).translate((r.a[0] + r.a[1]) / 2, (r.y[0] + r.y[1]) / 2, (Wi + dHead) / 2));
  // round the outside corner and back along the other wall to its pier: the
  // beam in that wall (its collar and inner wythe, BrickFacades opens them),
  // and the head's downstand, wrapping the corner. Boxes in that wall's
  // (s, depth in), taken to this frame (both walls square to the axes)
  const ret = twoWytheReturn(w);
  if (ret) {
    const { rw } = ret;
    const fr = wallFrame(w);
    const at = (s: number, dIn: number): [number, number] => {
      const x = rw.o[0] + rw.dir[0] * s - rw.dir[1] * dIn, z = rw.o[1] + rw.dir[1] * s + rw.dir[0] * dIn;
      return [(x - fr.x) * fr.right[0] + (z - fr.z) * fr.right[1], (x - fr.x) * fr.out[0] + (z - fr.z) * fr.out[1]];
    };
    const piece = (s: Range, dIn: Range, y: Range) => {
      const q = [at(s[0], dIn[0]), at(s[1], dIn[1])];
      const a: Range = [Math.min(q[0][0], q[1][0]), Math.max(q[0][0], q[1][0])];
      const d: Range = [Math.min(q[0][1], q[1][1]), Math.max(q[0][1], q[1][1])];
      p.fillers.push(new THREE.BoxGeometry(a[1] - a[0], y[1] - y[0], d[1] - d[0]).translate((a[0] + a[1]) / 2, (y[0] + y[1]) / 2, (d[0] + d[1]) / 2));
    };
    const [sP, corner] = ret.s;
    // in the wall: up to this beam's outer face, which runs through the corner
    piece([sP, corner - (F - Wi)], [-outBack, -Wi], [RH, top]);
    piece([sP, corner + (Wi - dHead)], [-Wi, -dHead], [RH, ceil]);
  }
  for (const geo of headless(casOut, grow(casOut, IN / 8), RH, () => [Wi - IN / 8, Wi])) shape(geo, XT.colors.sealant);
  // SS masonry screws through the casing and pads into the inner wythe
  // at the sill and jambs, 16" o.c.
  const sc = TW.screw;
  const mid = casIn.a[0] - (TW.casing * IN) / 2; // the legs' middle, left; mirrored right
  const screw = (axisPos: [number, number], pd: number) => {
    const [a, y] = axisPos;
    const headD = Wi - pd - st;
    shape(rod("d", [a, y, headD - IN / 16], IN / 8, (sc.head * IN) / 2), C.ss);
    shape(rod("d", [a, y, headD + (sc.len * IN) / 2], sc.len * IN, (sc.d * IN) / 2), C.ss);
  };
  const along16 = (lo: number, hi: number, oc: number = sc.oc) => {
    const n = Math.max(1, Math.round((hi - lo) / (oc * IN)));
    return Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);
  };
  const yMidS = yS - (TW.casing * IN) / 2;
  for (const a of along16(a0, a1)) {
    screw([a, yMidS], padS);
  }
  for (const y of along16(y0 + 0.3, y1 - 0.3)) {
    screw([mid, y], padJ);
    screw([a1 + eF + (TW.casing * IN) / 2, y], padJ);
  }

  // ---- jambs (2/A933) and head, each side ---------------------------------
  const extStop = TW.extStop * IN;
  const rodX = j / 2;
  const sealIn = (Ds1 + B) / 2;
  const rodJ = (B - Ds1) / 2;
  for (const e of [-1, 1]) {
    // [frame edge + e0, frame edge + e1] outward from this jamb
    const out = (e0: number, e1: number): Range => (e < 0 ? [a0 - e1, a0 - e0] : [a1 + e0, a1 + e1]);
    const edge = e < 0 ? a0 : a1;
    // membrane over the FRP, turned onto the frame's back, lapping the
    // pan's end dam; ends under the outside backer rod
    box(out(eM - m, eM), [R0, yH + eM], [B, F - extStop], mem);
    box(out(-0.5 * IN, eM), [R0, yH + eM], [B - m, B], mem);
    // 1/4" FRP strip, flush with the frame's back, 3/4" short of its face
    box(out(eM, eF), [T, yH + eF], [B, F - extStop], frp);
    // parge / grout setting bed to the true rough jamb, flush with the face
    box(out(eF, g), [yS, RH - st], [Wi, F], parge);
    // outside seal: sealant over backer rod, frame to parge, flush with the
    // frame's face
    box(out(0, j), [R0, yH + j], [F - j, F], seal);
    shape(rod("y", [edge + e * rodX, (R0 + yH) / 2, F - j - rodX], yH - R0, rodX), C.backer);
    // inside air seal: 3/8" sealant, stop bar to frame back, over backer rod
    const ai = edge - e * stopIn;
    box(e < 0 ? [ai - j, ai] : [ai, ai + j], [y0 + stopIn, y1 - stopIn], [Ds1, B], seal);
    shape(rod("y", [ai + e * (j + rodJ), (y0 + y1) / 2, sealIn], y1 - y0 - 2 * stopIn, rodJ * 0.95), C.backer);
    // SS anchors through the frame's warm side, shim, membrane and FRP into
    // the steel leg, on isolation washers; shims at each
    const an = TW.anchor;
    const dA = (B + Wi - padJ) / 2;
    for (const y of along16(y0 + 0.5, y1 - 0.5, an.oc)) {
      const len = g + 0.5 * IN;
      shape(rod("a", [edge + e * (len / 2 - 0.5 * IN), y, dA], len, (an.d * IN) / 2), C.ss);
      shape(rod("a", [edge - e * (0.5 * IN + IN / 32), y, dA], IN / 16, (an.washer * IN) / 2), "#7c7f6e");
      box(out(0, eM - m), [y - 2 * IN, y + 2 * IN], [B + IN / 8, Wi - padJ], col("#8a7a5c"));
    }
  }
  // head: membrane, FRP strip, parge (the jambs' layers across the top)
  box([a0 - eM, a1 + eM], [yH + eM - m, yH + eM], [B, F - extStop], mem);
  box([a0 - eF, a1 + eF], [yH + eM, yH + eF], [B, F - extStop], frp);
  box([a0 - eF, a1 + eF], [RH - st, RH], [Wi, F], parge);
  // head outside seal, capped to the soffit membrane
  box([a0, a1], [yH, yH + j], [F - j, F], seal);
  shape(rod("a", [(a0 + a1) / 2, yH + rodX, F - j - rodX], a1 - a0, rodX), C.backer);
  // head and sill inside air seals along the stop bars' inner edges
  const ia: Range = [a0 + stopIn - j, a1 - stopIn + j];
  box(ia, [sealTopS - j, sealTopS], [Ds1, B - rt], seal);
  shape(rod("a", [(ia[0] + ia[1]) / 2, sealTopS - j - rodS, (Ds1 + B - rt) / 2], ia[1] - ia[0], rodS * 0.95), C.backer);
  // the head: no stop bar, so a caulk joint frame head to concrete, against
  // the frame's back and meeting the jambs' air seals, the concrete's soffit
  // left as an exposed reveal in front of it (Collin 2026-12-05: hides the
  // head's FRP / membrane layers)
  box(ia, [yH, RH], [B - j, B], seal);
};
