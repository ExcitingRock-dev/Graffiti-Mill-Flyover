// Windows: where each one sits and what it is made of (data: WINDOWS in
// plan.ts). Pure geometry, no React, so Massing (wall pockets), the facade
// texture loader (holes in the drawings) and Windows.tsx (the 3D units) all
// work from the same numbers.
//
// Every window is built in its wall's LOCAL frame:
//   a: along the wall, 0 at the window's center, + to the right as seen from
//      outside
//   y: height (ft above Level 1)
//   d: out of the wall, 0 on the wall line (the plan line the drawings are
//      mapped to), + toward the outside
// and placed with wallFrame(): position (x, z) and a rotation about y.

import type { TanBrickWallSpec } from "./TanBrick";
import {
  OHD_MAIN_INNER,
  PM4,
  PM_BAYS,
  PM_BAY_DEPTH,
  type PmBay,
  BRICK_FACADES,
  H,
  HM_DOOR,
  MAIN_L1,
  NORTH_PRECAST_DOORS,
  CMU_BLOCK,
  DRAWING_ERASES,
  BrickFacade,
  BrickInfill,
  GX,
  GZ,
  STONE_SILL,
  TAN_BRICK,
  TREE_BOX_CL,
  PIERS,
  RAKED_W6,
  ROUND_CW6,
  ROUND_W22,
  OBE_3000XT,
  OBE_TCR225,
  TOWER,
  TOWER_OPEN,
  TOWER_TCR_SILL,
  STAIR1_NORTH_DOOR,
  WEST_CONCRETE,
  WEST_L1,
  WEST_L1_SF,
  WINDOW_SETTINGS,
  WINDOW_SYSTEMS,
  WING_EAST,
  WING_WEST,
  WindowSetting,
  WindowSpec,
  WindowWall,
  WINDOWS,
  XZ,
  wingEastZ,
  CONCRETE_BRICK,
  isConcreteBrickBay,
} from "./plan";

type Range = [number, number];
export type Box3 = { x: Range; y: Range; z: Range };

// sill flashing under a window (Windows.tsx): its thickness, and the hair it
// is lifted so its faces never share a plane with the brick
export const FLASH_T = 0.05;
export const FLASH_LIFT = 0.01;
// a 3000XT unit built in full (Windows.tsx xtParts): its 1/2" sill receptor
// sits on the flashing, so the flashing drops 1/2" below the opening
// (a door in it too: XT_DOOR; Collin 2026-12-10)
export const isXtUnit = (w: WindowSpec) => w.sys === "SF" && !w.panelRows;
// how far below the opening the 3D brick stops (ft): under a 3000XT unit,
// at the flashing's underside, so the flashing and receptor sit on the top
// course as in 4/A933 (Collin 2026-12-05: the top course ran up through
// them and hid the flashing); under anything else, at the opening
export const brickSillDrop = (w: WindowSpec) =>
  w.stoneSill || !isXtUnit(w) ? 0 : OBE_3000XT.sillRec / 12 + FLASH_T - FLASH_LIFT + 0.005;

// a TCR-225 unit built in full (Windows.tsx tcrParts); the overhead doors
// framed in the WW system keep the simple frame
export const isTcrUnit = (w: WindowSpec) => w.sys === "WW" && w.tag.startsWith("WW") && !w.door && !w.panelRows;
// one in the stair tower: on shims, its flashing a joint below it
// (TOWER_TCR_SILL; Collin 2026-12-05)
export const isTowerTcr = (w: WindowSpec) => WINDOW_WALLS[w.wall].setting === "tower" && isTcrUnit(w);
// (ft) below the frame to the flashing's top at the room side: the sill
// receptor and the shim joint; and down to its underside at the face
export const towerSillUnder = (w: WindowSpec) => (isTowerTcr(w) ? (OBE_TCR225.sillRec + TOWER_TCR_SILL.shim) / 12 : 0);
export const towerSillDrop = (w: WindowSpec) => (isTowerTcr(w) ? towerSillUnder(w) + TOWER_TCR_SILL.drop / 12 + FLASH_T : 0);

// the facade drawings float this far proud of the wall line (Building.tsx)
export const DRAWING_PROUD = 0.15;

const unit = (dx: number, dz: number): XZ => {
  const l = Math.hypot(dx, dz);
  return [dx / l, dz / l];
};
const wingWestZ = (x: number) =>
  WING_WEST.z9 + ((x - GX.g9) * (WING_WEST.z13 - WING_WEST.z9)) / (GX.g13 - GX.g9);
// outward normals of the two oblique wing walls
const EW_OUT = (() => {
  const [dx, dz] = unit(GX.g13 - GX.g10, WING_EAST.z13 - WING_EAST.z10);
  return [-dz, dx] as XZ; // east-ish
})();
const WW_OUT = (() => {
  const [dx, dz] = unit(GX.g13 - GX.g9, WING_WEST.z13 - WING_WEST.z9);
  return [dz, -dx] as XZ; // west-ish
})();

type WallDef = {
  at: (u: number) => XZ; // point on the wall line at elevation coordinate u
  out: XZ;
  setting: WindowSetting;
  // the wall's visible face (d): the drawing plane, or the concrete / siding face
  face: number;
  // straight walls on a grid axis get pockets cut in their solids
  pocket: boolean;
  // which facade sheet draws it (null: none, e.g. inside the light well)
  sheet: "east" | "west" | "south" | "north" | null;
};
export const WINDOW_WALLS: Record<WindowWall, WallDef> = {
  E: { at: (u) => [u, GZ.B], out: [0, 1], setting: "brick", face: DRAWING_PROUD, pocket: true, sheet: "east" },
  ET: { at: (u) => [u, TOWER.z1], out: [0, 1], setting: "tower", face: 0, pocket: true, sheet: "east" },
  EW: { at: (u) => [u, wingEastZ(u)], out: EW_OUT, setting: "brick", face: DRAWING_PROUD, pocket: false, sheet: "east" },
  W: { at: (u) => [u, GZ.K], out: [0, -1], setting: "brick", face: DRAWING_PROUD, pocket: true, sheet: "west" },
  // the New Precast skin stands 0.1 proud of grid K (NEW_PRECAST.skin)
  WP: { at: (u) => [u, GZ.K], out: [0, -1], setting: "precast", face: 0.1, pocket: true, sheet: "west" },
  WC: { at: (u) => [u, GZ.K], out: [0, -1], setting: "concrete", face: DRAWING_PROUD - WEST_CONCRETE.recess, pocket: true, sheet: "west" },
  WW: { at: (u) => [u, wingWestZ(u)], out: WW_OUT, setting: "brick", face: DRAWING_PROUD, pocket: false, sheet: "west" },
  S: { at: (u) => [GX.g2, u], out: [-1, 0], setting: "brick", face: DRAWING_PROUD, pocket: true, sheet: "south" },
  ST: { at: (u) => [TOWER.x0, u], out: [-1, 0], setting: "tower", face: 0, pocket: true, sheet: "south" },
  N: { at: (u) => [GX.g9, u], out: [1, 0], setting: "brick", face: DRAWING_PROUD, pocket: true, sheet: "north" },
  // the New Precast Structure's north face, its skin 0.1 proud of grid 9
  NP: { at: (u) => [GX.g9, u], out: [1, 0], setting: "precast", face: 0.1, pocket: true, sheet: "north" },
  NT: { at: (u) => [TOWER.x1, u], out: [1, 0], setting: "tower", face: 0, pocket: true, sheet: "north" },
  NW: { at: (u) => [GX.g13, u], out: [1, 0], setting: "brick", face: DRAWING_PROUD, pocket: false, sheet: "north" },
  // TreeBox: on the basin walls' centerlines (TREE_BOX_CL), facing into the well
  LB: { at: (u) => [u, TREE_BOX_CL.z], out: [0, 1], setting: "interior", face: 0, pocket: false, sheet: null },
  LS: { at: (u) => [TREE_BOX_CL.x[0], u], out: [1, 0], setting: "interior", face: 0, pocket: false, sheet: null },
  LN: { at: (u) => [TREE_BOX_CL.x[1], u], out: [-1, 0], setting: "interior", face: 0, pocket: false, sheet: null },
};

// world placement of a window's local frame
export const wallFrame = (w: WindowSpec) => {
  const wall = WINDOW_WALLS[w.wall];
  const [x, z] = wall.at(w.u);
  const [nx, nz] = wall.out;
  // three.js rotation about y: local +z -> out, local +x -> right seen from outside
  const rotY = Math.atan2(nx, nz);
  return { x, z, rotY, out: wall.out, right: [nz, -nx] as XZ };
};
// local (a, y, d) -> world (x, y, z)
export const toWorld = (w: WindowSpec, a: number, y: number, d: number): [number, number, number] => {
  const f = wallFrame(w);
  return [f.x + f.right[0] * a + f.out[0] * d, y, f.z + f.right[1] * a + f.out[1] * d];
};

// ---- sizes in feet ---------------------------------------------------------
export const IN = 1 / 12;
// a window's outline in local (a, y): the frame's outer edge
export type Outline =
  | { kind: "rect"; a: Range; y: Range }
  | { kind: "round"; c: [number, number]; r: number }
  | { kind: "poly"; pts: [number, number][] };

// W6: the raked parallelogram, corners counter-clockwise from bottom left.
// It rises toward +a (true south on the precast west face).
export const rakedCorners = (w: WindowSpec, inset = 0): [number, number][] => {
  const t = Math.tan((RAKED_W6.angle * Math.PI) / 180);
  const L = RAKED_W6.along * IN * Math.cos((RAKED_W6.angle * Math.PI) / 180) - 2 * inset;
  const e = RAKED_W6.end * IN - (2 * inset) / Math.cos((RAKED_W6.angle * Math.PI) / 180);
  const yc = w.y0;
  const bl = yc - e / 2 - (L / 2) * t;
  const br = yc - e / 2 + (L / 2) * t;
  return [
    [-L / 2, bl],
    [L / 2, br],
    [L / 2, br + e],
    [-L / 2, bl + e],
  ];
};

const rawOutline = (w: WindowSpec): Outline => {
  if (w.shape === "round") return { kind: "round", c: [0, w.y0], r: (w.w * IN) / 2 };
  if (w.shape === "raked") return { kind: "poly", pts: rakedCorners(w) };
  const half = (w.w * IN) / 2;
  return { kind: "rect", a: [-half, half], y: [w.y0, w.y0 + w.h * IN] };
};
// ---- walls with columns --------------------------------------------------
// The brick's plane on a straight wall: the TanBrickWall face is the drawing
// plane, so the brick takes the drawing's place exactly.
const brickPlane = (wall: WindowWall) => {
  const def = WINDOW_WALLS[wall];
  const plane: "x" | "z" = def.out[0] !== 0 ? "x" : "z";
  const [px, pz] = def.at(0);
  const out = (plane === "x" ? def.out[0] : def.out[1]) as 1 | -1;
  return { plane, out, face: (plane === "x" ? px : pz) + out * def.face, ui: plane === "z" ? 0 : 2 };
};
// a local a-range of a window as a range of the wall's elevation coordinate
const uSpan = (w: WindowSpec, a: Range): Range => {
  const ui = brickPlane(w.wall).ui;
  const p = toWorld(w, a[0], 0, 0)[ui];
  const q = toWorld(w, a[1], 0, 0)[ui];
  return [Math.min(p, q), Math.max(p, q)];
};
const overlaps = (a: Range, b: Range) => a[0] < b[1] && b[0] < a[1];
// the concrete columns (PIERS) standing on a straight wall: their extents
// along the wall
const wallColumns = (wall: WindowWall): Range[] => {
  const P = brickPlane(wall);
  const line = P.face - P.out * WINDOW_WALLS[wall].face; // the wall line
  const pi = P.ui === 0 ? 1 : 0; // the plan index across the wall
  const ai = P.ui === 0 ? 0 : 1; // and along it
  return PIERS.flatMap((p) => {
    const across = p.poly.map((q) => q[pi]);
    if (line < Math.min(...across) - 0.01 || line > Math.max(...across) + 0.01) return [];
    const along = p.poly.map((q) => q[ai]);
    return [[Math.min(...along), Math.max(...along)] as Range];
  });
};
// the facade a window stands in, if any
const brickFacadeRaw = (w: WindowSpec): BrickFacade | null => {
  const o = rawOutline(w);
  if (o.kind !== "rect") return null;
  return (
    // a window belongs to the facade its middle is in (one just poking into
    // the bottom of a facade, e.g. under the ring platform, does not)
    BRICK_FACADES.find((f) => {
      const ym = (o.y[0] + o.y[1]) / 2;
      return f.wall === w.wall && overlaps(uSpan(w, o.a), f.u) && ym > f.y[0] && ym < f.y[1];
    }) ?? null
  );
};
export const brickFacadeOf = brickFacadeRaw;
// local a <-> the wall's elevation coordinate u
const uAxis = (w: WindowSpec) => {
  const f = wallFrame(w);
  const ui = brickPlane(w.wall).ui;
  const s = ui === 0 ? f.right[0] : f.right[1]; // +1 or -1 on a straight wall
  const uc = ui === 0 ? f.x : f.z;
  return { toU: (a: number) => uc + s * a, toA: (u: number) => (u - uc) * s };
};
// In a 3D brick facade a jamb within COLUMN_SNAP of a column (or behind it)
// ends at the column: no brick between, the column's side is the jamb
// (Collin 2026-11-27). The frame and its lites stretch or shrink to fit.
const COLUMN_SNAP = 0.75;
const snapToColumns = (w: WindowSpec, a: Range, f: BrickFacade): Range => {
  const ax = uAxis(w);
  let [lo, hi] = [ax.toU(a[0]), ax.toU(a[1])].sort((p, q) => p - q);
  for (const [c0, c1] of wallColumns(w.wall)) {
    // a column just past a jamb, or covering it: the opening ends at its face
    if (c0 > lo && c0 < hi + COLUMN_SNAP && c1 > hi) hi = c0;
    if (c1 < hi && c1 > lo - COLUMN_SNAP && c0 < lo) lo = c1;
  }
  // a brick strip kept beside a wall standing out of the facade (BrickFacade.stops)
  const mid = (lo + hi) / 2;
  for (const s of f.stops ?? []) {
    if (mid < s.u) hi = Math.min(hi, s.u - s.brick);
    else lo = Math.max(lo, s.u + s.brick);
  }
  return [ax.toA(lo), ax.toA(hi)].sort((p, q) => p - q) as Range;
};
// a sill under an opening that stops at a facade end's brick strip ends at
// that jamb, no lug: the strip is brick all the way down (Collin 2026-11-27)
const sillToFacadeEnds = (w: WindowSpec, a: Range, opening: Range): Range => {
  const f = brickFacadeRaw(w);
  if (!f?.stops) return a;
  const ax = uAxis(w);
  let [lo, hi] = [ax.toU(a[0]), ax.toU(a[1])].sort((p, q) => p - q);
  const [o0, o1] = [ax.toU(opening[0]), ax.toU(opening[1])].sort((p, q) => p - q);
  for (const s of f.stops) {
    if (o1 <= s.u && o1 >= s.u - s.brick - 0.01) hi = o1;
    if (o0 >= s.u && o0 <= s.u + s.brick + 0.01) lo = o0;
  }
  return [ax.toA(lo), ax.toA(hi)].sort((p, q) => p - q) as Range;
};
// a sill's lugs stop at a column face
const clipToColumns = (w: WindowSpec, a: Range, opening: Range): Range => {
  const ax = uAxis(w);
  let [lo, hi] = [ax.toU(a[0]), ax.toU(a[1])].sort((p, q) => p - q);
  const [o0, o1] = [ax.toU(opening[0]), ax.toU(opening[1])].sort((p, q) => p - q);
  for (const [c0, c1] of wallColumns(w.wall)) {
    if (c0 >= o1 - 0.01 && c0 < hi) hi = c0;
    if (c1 <= o0 + 0.01 && c1 > lo) lo = c1;
  }
  return [ax.toA(lo), ax.toA(hi)].sort((p, q) => p - q) as Range;
};
export const outline = (w: WindowSpec): Outline => {
  const o = rawOutline(w);
  const f = o.kind === "rect" ? brickFacadeRaw(w) : null;
  if (o.kind !== "rect" || !f) return o;
  return { ...o, a: snapToColumns(w, o.a, f) };
};
// which of a window's jambs (local a0, a1) is a column's side, so it gets no
// wall return of its own (it would sit inside the column, in its side's plane)
export const jambsOnColumns = (w: WindowSpec): [boolean, boolean] => {
  const o = outline(w);
  if (o.kind !== "rect" || !brickFacadeRaw(w)) return [false, false];
  const ax = uAxis(w);
  const faces = wallColumns(w.wall).flat();
  const on = (a: number) => faces.some((c) => Math.abs(ax.toU(a) - c) < 0.01);
  return [on(o.a[0]), on(o.a[1])];
};
// bounding box of the outline in local (a, y)
export const outlineBox = (o: Outline): { a: Range; y: Range } => {
  if (o.kind === "rect") return { a: o.a, y: o.y };
  if (o.kind === "round") return { a: [-o.r, o.r], y: [o.c[1] - o.r, o.c[1] + o.r] };
  const as = o.pts.map((p) => p[0]);
  const ys = o.pts.map((p) => p[1]);
  return { a: [Math.min(...as), Math.max(...as)], y: [Math.min(...ys), Math.max(...ys)] };
};

// depths (local d) of one window's layers
export const windowDepths = (w: WindowSpec) => {
  const wall = WINDOW_WALLS[w.wall];
  const set = WINDOW_SETTINGS[wall.setting];
  const sys = WINDOW_SYSTEMS[w.sys];
  const D = sys.depth * IN;
  // interior (TreeBox) units are centered on the basin wall (3/A639)
  const frontOfFrame = wall.setting === "interior" ? D / 2 : wall.face - set.setback;
  return {
    face: wall.face,
    front: frontOfFrame,
    back: frontOfFrame - D,
    glass: frontOfFrame - 0.4 * D,
    sillProud: set.sillProud,
  };
};

// ---- pockets: the opening cut through each solid behind the drawings ----
// (main core, New Precast body, tower siding). Only for walls on a grid axis;
// the wing's core is inset instead (Massing.tsx).
const POCKET_EXTRA = 0.05; // past the reveals, so the reveal faces win
// pockets cut right through the lining to the inside (the overhead doors': the
// door stands inside the wall, 4/A640): the inside brick only opens round them
export const THROUGH_POCKETS = new WeakSet<Box3>();
export const THROUGH_KEEP = POCKET_EXTRA + 0.03;
// The PM bays (PM_BAYS in plan.ts): the core's inside face cut back to
// PM_BAY_DEPTH from the outside face across each, its new face exposed
// (MainExposedBrick.tsx keeps these pockets whole)
export const PM_CORE_D = DRAWING_PROUD - PM_BAY_DEPTH;
export const pmBayBox = (b: PmBay, u: Range, y: Range, d: Range): Box3 =>
  b.wall === "W"
    ? { x: u, y, z: [GZ.K - d[1], GZ.K - d[0]] }
    : { x: [GX.g2 - d[1], GX.g2 - d[0]], y, z: u };
export const RECESS_POCKETS = new WeakSet<Box3>();
const PM_RECESSES = PM_BAYS.map((b) => {
  const r = pmBayBox(b, b.u, b.y, [OHD_MAIN_INNER - 0.1, PM_CORE_D]);
  RECESS_POCKETS.add(r);
  return r;
});
// a column's side where a bay ends at one: a skin of the column's concrete
// over the recess's end, from the bay's inside face back to the building's
export const PM_PIER_SKINS: Box3[] = PM_BAYS.flatMap((b) =>
  b.piers.flatMap((p, i) => {
    if (!p) return [];
    const e = b.u[i];
    const u: Range = i === 0 ? [e - 0.01, e + 0.02] : [e - 0.02, e + 0.01];
    return [pmBayBox(b, u, b.y, [OHD_MAIN_INNER, PM_CORE_D])];
  }),
);
// the PM's gypsum board on each bay's inside face, over the PM's runs
export const PM_GYP_BOXES = PM_BAYS.flatMap((b) => b.pm.map((p) => pmBayBox(b, p.u, p.y, [PM_CORE_D - PM4.gyp, PM_CORE_D + 0.005])));
// an overhead door's steel jamb stands on its wall's inside face: in a PM
// bay the PM's gypsum, else the main walls' exposed brick
const pmBayOf = (w: WindowSpec) => PM_BAYS.find((b) => b.wall === w.wall && w.u > b.u[0] && w.u < b.u[1] && w.y0 >= b.y[0] - 0.01 && w.y0 < b.y[1]);
export const ohdInner = (w: WindowSpec) => (pmBayOf(w) ? PM_CORE_D - PM4.gyp : OHD_MAIN_INNER);
export const windowPocket = (w: WindowSpec): Box3 | null => {
  const wall = WINDOW_WALLS[w.wall];
  if (!wall.pocket) return null;
  const b = outlineBox(outline(w));
  const dep = windowDepths(w);
  const a: Range = [b.a[0] - POCKET_EXTRA, b.a[1] + POCKET_EXTRA];
  // down to a door's sill (the core's cut wider than the door there, behind
  // the drawing)
  // (in the tower, down past the receptor, the shim joint and the flashing)
  // (in a Concrete-Brick bay, down through the floor: ConcreteBrickWalls.tsx
  // builds the wall under the window, and the old core's last half inch above
  // the slab had brick laid on its face along the floor; Collin 2026-12-10:
  // "This is a concrete floor")
  const y0 = (w.door ? w.door.y0 : b.y[0] - towerSillDrop(w)) - (isConcreteBrickBay(w) ? CONCRETE_BRICK.below + CONCRETE_BRICK.sink : POCKET_EXTRA);
  const y: Range = [y0, b.y[1] + POCKET_EXTRA];
  const through = w.tag === "OHD";
  const d: Range = [through ? ohdInner(w) - POCKET_EXTRA : dep.back - 0.6, 1.0];
  const p = [toWorld(w, a[0], 0, d[0]), toWorld(w, a[1], 0, d[1])];
  const box: Box3 = {
    x: [Math.min(p[0][0], p[1][0]), Math.max(p[0][0], p[1][0])],
    y,
    z: [Math.min(p[0][2], p[1][2]), Math.max(p[0][2], p[1][2])],
  };
  if (through) THROUGH_POCKETS.add(box);
  return box;
};
const pocketsOn = (walls: WindowWall[]) =>
  WINDOWS.filter((w) => walls.includes(w.wall))
    .map(windowPocket)
    .filter((p): p is Box3 => p !== null);
// the west Level 1 storefronts (SouthInfill.tsx) are set like windows in
// brick: cut the core behind them the same way, or its face (in front of
// their glass) shows instead
const westStorefrontPocket = (u: Range, y: Range): Box3 => {
  const back = GZ.K - DRAWING_PROUD + WINDOW_SETTINGS.brick.setback + WINDOW_SYSTEMS.SF.depth * IN;
  return {
    x: [u[0] - POCKET_EXTRA, u[1] + POCKET_EXTRA],
    y: [y[0] - POCKET_EXTRA, y[1] + POCKET_EXTRA],
    z: [GZ.K - 1.0, back + 0.6],
  };
};
// the HM doors on the New Precast Structure's north face (NORTH_PRECAST_DOORS),
// right through the main core's lining, so the doors show from inside the
// building (Collin 2026-12-04; was only through their frames' depth)
const N_DOOR_POCKETS: Box3[] = NORTH_PRECAST_DOORS.doors.map((d) => ({
  x: [Math.min(GX.g9 + 0.1 - HM_DOOR.frame.depth - 0.3, GX.g9 - MAIN_L1.lining - POCKET_EXTRA), GX.g9 + 1],
  y: [H.l3 - POCKET_EXTRA, NORTH_PRECAST_DOORS.transomTop + POCKET_EXTRA],
  z: [Math.min(...d.z) - POCKET_EXTRA, Math.max(...d.z) + POCKET_EXTRA],
}));
export const MAIN_CORE_POCKETS = [
  // (the main core runs on behind the New Precast Structure: its north face
  // openings cut it too)
  ...pocketsOn(["E", "W", "WC", "WP", "S", "N", "NP"]),
  ...N_DOOR_POCKETS,
  ...PM_RECESSES,
  westStorefrontPocket(WEST_L1.door.u, WEST_L1.door.y),
  westStorefrontPocket(WEST_L1_SF.u, WEST_L1_SF.y),
  // the Fish-Bowl's opening from the building (TOWER_OPEN.door): a plain
  // opening through to the inside, no door (Collin 2026-12-08)
  {
    x: TOWER_OPEN.door.x,
    y: [TOWER_OPEN.y0, TOWER_OPEN.y0 + TOWER_OPEN.door.h],
    z: [GZ.B - MAIN_L1.lining - POCKET_EXTRA, GZ.B + 1],
  } as Box3,
];
export const PRECAST_POCKETS = [...pocketsOn(["WP", "NP"]), ...N_DOOR_POCKETS];
// the openings in the grid 9 precast wall alone (GRID9_PRECAST, Massing.tsx)
export const GRID9_PRECAST_POCKETS = [...pocketsOn(["NP"]), ...N_DOOR_POCKETS];
export const TOWER_POCKETS = [
  ...pocketsOn(["ET", "ST", "NT"]),
  // STAIR1_NORTH_DOOR: cut through the corrugated skin behind its frame
  {
    x: [TOWER.x1 - HM_DOOR.frame.depth - 0.3, TOWER.x1 + 1],
    y: [STAIR1_NORTH_DOOR.y[0] - 0.05, STAIR1_NORTH_DOOR.y[1] + 0.02],
    z: [STAIR1_NORTH_DOOR.z[1], STAIR1_NORTH_DOOR.z[0]],
  } as Box3,
];

// ---- frame members ---------------------------------------------------------
// split [lo, hi] into lites of the given relative sizes with `bar` between
// them; returns the bars' ranges
export const mullionRanges = (lo: number, hi: number, sizes: number[], bar: number): Range[] => {
  const n = sizes.length;
  if (n < 2) return [];
  const total = sizes.reduce((s, v) => s + v, 0);
  const free = hi - lo - (n - 1) * bar;
  const out: Range[] = [];
  let at = lo;
  for (let i = 0; i < n - 1; i++) {
    at += (free * sizes[i]) / total;
    out.push([at, at + bar]);
    at += bar;
  }
  return out;
};

export { ROUND_CW6, ROUND_W22 };

// ---- texture edits: where each window cuts the facade drawings ----------
// Sheet pixel mapping, as in geometry.ts (13.5 px / ft)
const PX = 13.5;
const SHEETS = {
  east: { px: (x: number) => 896 + x * PX, l1: 2824 },
  west: { px: (x: number) => 2107 + (GX.g9 - x) * PX, l1: 2821 },
  south: { px: (z: number) => 832 + (z - GZ.K) * PX, l1: 2794 },
  north: { px: (z: number) => 2678 - z * PX, l1: 2794 },
};
export type SheetName = keyof typeof SHEETS;
// a window's outline on its sheet, in sheet pixels (elevations are
// projections: an oblique wall's widths shrink by the wall's angle)
export type SheetHole = { sheet: SheetName; pts: [number, number][]; round?: { cx: number; cy: number; r: number } };
export const sheetHole = (w: WindowSpec): SheetHole | null => {
  const wall = WINDOW_WALLS[w.wall];
  if (!wall.sheet) return null;
  const s = SHEETS[wall.sheet];
  const f = wallFrame(w);
  // elevation coordinate of local (a): u axis is x on east / west sheets, z on
  // south / north ones
  const uAxis = wall.sheet === "east" || wall.sheet === "west" ? 0 : 1;
  const uOf = (a: number) => (uAxis === 0 ? f.x + f.right[0] * a : f.z + f.right[1] * a);
  const P = (a: number, y: number): [number, number] => [s.px(uOf(a)), s.l1 - y * PX];
  const o = outline(w);
  if (o.kind === "round") {
    const [cx, cy] = P(0, o.c[1]);
    const r = o.r * PX * Math.abs(uAxis === 0 ? f.right[0] : f.right[1]);
    return { sheet: wall.sheet, pts: [], round: { cx, cy, r } };
  }
  const pts =
    o.kind === "rect"
      ? [P(o.a[0], o.y[0]), P(o.a[1], o.y[0]), P(o.a[1], o.y[1]), P(o.a[0], o.y[1])]
      : o.pts.map(([a, y]) => P(a, y));
  return { sheet: wall.sheet, pts };
};
export const SHEET_HOLES: SheetHole[] = WINDOWS.map(sheetHole).filter((h): h is SheetHole => h !== null);

// ---- 3D brick facades (BRICK_FACADES in plan.ts) ---------------------------
const infillSpec = (f: BrickFacade, i: BrickInfill): WindowSpec => ({
  tag: "infill",
  wall: f.wall,
  u: i.u,
  y0: i.y0,
  w: i.w,
  h: i.h,
  cols: [1],
  rows: [1],
  sys: "SF",
  stoneSill: true,
});
// a stone sill under a window's opening, in its local (a, y, d)
export const stoneSillLocal = (w: WindowSpec) => {
  const o = outline(w);
  if (o.kind !== "rect") return null;
  const face = WINDOW_WALLS[w.wall].face;
  const back = w.tag === "infill" ? face - TAN_BRICK.depth : windowDepths(w).back;
  return {
    a: sillToFacadeEnds(w, clipToColumns(w, [o.a[0] - STONE_SILL.lug, o.a[1] + STONE_SILL.lug], o.a), o.a),
    y: [o.y[0] - STONE_SILL.h, o.y[0]] as Range,
    d: [back, face + STONE_SILL.proud] as Range,
  };
};
const localBoxToWorld = (w: WindowSpec, a: Range, y: Range, d: Range): Box3 => {
  const p = toWorld(w, a[0], 0, d[0]);
  const q = toWorld(w, a[1], 0, d[1]);
  return { x: [Math.min(p[0], q[0]), Math.max(p[0], q[0])], y, z: [Math.min(p[2], q[2]), Math.max(p[2], q[2])] };
};
// everything one facade builds: the brick (with its openings) and the sills
// the columns standing through a facade's brick: on its wall line and at or
// proud of the brick's face (a column set back behind the brick keeps it)
const brickColumns = (f: BrickFacade): Range[] => {
  const P = brickPlane(f.wall);
  const line = P.face - P.out * WINDOW_WALLS[f.wall].face;
  const pi = P.ui === 0 ? 1 : 0;
  const ai = P.ui === 0 ? 0 : 1;
  return PIERS.flatMap((p) => {
    const across = p.poly.map((q) => q[pi]);
    if (line < Math.min(...across) - 0.01 || line > Math.max(...across) + 0.01) return [];
    if (Math.max(...across.map((v) => v * P.out)) < P.face * P.out - 0.01) return [];
    const along = p.poly.map((q) => q[ai]);
    const u: Range = [Math.min(...along), Math.max(...along)];
    return overlaps(u, f.u) ? [u] : [];
  });
};
export const brickFacadeParts = (f: BrickFacade) => {
  const P = brickPlane(f.wall);
  const windows = WINDOWS.filter((w) => brickFacadeOf(w) === f);
  const sillUnder = [...windows.filter((w) => w.stoneSill), ...f.infill.map((i) => infillSpec(f, i))];
  const holes: { u: Range; y: Range }[] = (f.openings ?? []).map((o) => ({ u: o.u, y: o.y }));
  for (const w of windows) {
    const o = outline(w);
    if (o.kind === "rect") holes.push({ u: uSpan(w, o.a), y: [o.y[0] - brickSillDrop(w), o.y[1]] });
    // a door in its bottom row runs down below it (WindowSpec.door)
    const d = doorSpan(w);
    if (d && o.kind === "rect") holes.push({ u: uSpan(w, d.out), y: [d.y0, o.y[0]] });
  }
  // no brick inside the columns: they are cast concrete, so the brick is laid
  // in panels between them, its ends against their sides (Collin 2026-12-05;
  // it ran on through them, and its cut ends flickered through their faces)
  for (const c of brickColumns(f)) holes.push({ u: c, y: f.y });
  const sills: Box3[] = [];
  for (const w of sillUnder) {
    const s = stoneSillLocal(w);
    if (!s) continue;
    holes.push({ u: uSpan(w, s.a), y: s.y });
    sills.push(localBoxToWorld(w, s.a, s.y, s.d));
  }
  // the mortar bed runs back into the core (its face 0.3 behind the wall
  // line), so the core's edges (window pockets) never show through the brick
  const bedDepth = WINDOW_WALLS[f.wall].face + 0.35;
  const brick: TanBrickWallSpec = {
    plane: P.plane,
    face: P.face,
    out: P.out,
    u: f.u,
    y: f.y,
    seed: f.seed,
    holes,
    bedDepth,
    unit: f.unit === "cmu" ? CMU_BLOCK : undefined,
    origin: f.courseOrigin,
  };
  return { brick, sills };
};
// where each facade clears its drawing, in sheet pixels
type URect = { u: Range; y: Range };
// rectangle minus rectangle, as up to four rectangles
const minusRect = (r: URect, h: URect): URect[] => {
  const u0 = Math.max(r.u[0], h.u[0]), u1 = Math.min(r.u[1], h.u[1]);
  const y0 = Math.max(r.y[0], h.y[0]), y1 = Math.min(r.y[1], h.y[1]);
  if (u0 >= u1 || y0 >= y1) return [r];
  const out: URect[] = [];
  if (r.u[0] < u0) out.push({ u: [r.u[0], u0], y: r.y });
  if (u1 < r.u[1]) out.push({ u: [u1, r.u[1]], y: r.y });
  if (r.y[0] < y0) out.push({ u: [u0, u1], y: [r.y[0], y0] });
  if (y1 < r.y[1]) out.push({ u: [u0, u1], y: [y1, r.y[1]] });
  return out;
};
const facadeClears = BRICK_FACADES.flatMap((f) => {
  const sheet = WINDOW_WALLS[f.wall].sheet;
  if (!sheet) return [];
  const s = SHEETS[sheet];
  const kept = (f.openings ?? []).filter((o) => o.keep);
  const rects = kept.reduce<URect[]>((acc, h) => acc.flatMap((q) => minusRect(q, h)), [{ u: f.u, y: f.y }]);
  return rects.map((q) => {
    const xs = q.u.map(s.px);
    return { sheet, x0: Math.min(...xs), x1: Math.max(...xs), y0: s.l1 - q.y[1] * PX, y1: s.l1 - q.y[0] * PX };
  });
});

// a window's door (WindowSpec.door), in local (a, y): the clear opening
// between its jamb mullions, their outer edges, the sill and the head (the
// lowest horizontal's underside)
export const doorSpan = (w: WindowSpec) => {
  const o = outline(w);
  if (!w.door || o.kind !== "rect") return null;
  const sys = WINDOW_SYSTEMS[w.sys];
  const b = sys.border * IN;
  const s = sys.sight * IN;
  const verts = mullionRanges(o.a[0] + b, o.a[1] - b, w.cols, s);
  const hors = mullionRanges(o.y[0] + b, o.y[1] - b, [...w.rows].reverse(), s);
  const L = verts[w.door.lites[0] - 1];
  const R = verts[w.door.lites[1]];
  if (!L || !R || !hors.length) throw new Error(w.tag + ": a door needs a mullion each side and a horizontal");
  return { clear: [L[1], R[0]] as Range, out: [L[0], R[1]] as Range, jambs: [L, R], y0: w.door.y0, head: hors[0][0] };
};
// the drawing cleared below each such window, where its door runs down
const doorClears = WINDOWS.flatMap((w) => {
  const d = doorSpan(w);
  const sheet = WINDOW_WALLS[w.wall].sheet;
  if (!d || !sheet) return [];
  const s = SHEETS[sheet];
  const ax = uAxis(w);
  const xs = d.out.map((a) => s.px(ax.toU(a)));
  return [{ sheet, x0: Math.min(...xs), x1: Math.max(...xs), y0: s.l1 - (w.y0 + 0.1) * PX, y1: s.l1 - d.y0 * PX }];
});

// drawn windows taken out of the drawings (DRAWING_ERASES in plan.ts)
const erases = DRAWING_ERASES.map((e) => {
  const s = SHEETS[e.sheet];
  const xs = e.u.map(s.px);
  return { sheet: e.sheet, x0: Math.min(...xs), x1: Math.max(...xs), y0: s.l1 - e.y[1] * PX, y1: s.l1 - e.y[0] * PX, fill: e.fill, repaint: e.repaint };
});
export const BRICK_SHEET_CLEARS = [...facadeClears, ...doorClears, ...erases.filter((e) => !e.fill && !e.repaint)];
// areas whose drawn glazing is repainted with the wall (DrawingErase.repaint)
export const SHEET_REPAINTS = erases.filter((e) => e.repaint);
// areas painted over instead (DrawingErase.fill)
export const SHEET_FILLS = erases.filter((e): e is typeof e & { fill: string } => !!e.fill);
