// The wing's brick walls, as BrickFacades.tsx lays them and twoWythe.ts
// details their windows: each wall's line (origin, unit direction along it,
// s from the origin), the s of a head joint in its outer brick's unshifted
// courses (bond), the piers standing on it, and the s span of its "2 Wythe
// Wall" inside face (Collin 2026-12-05: the whole wing is two wythes, the
// outer the tan brick, a collar joint, a painted inner wythe).
import { GX, GZ, TAN_BRICK, TWO_WYTHE as TW, WING_EAST, WING_GRID_B_BRICK, WING_WEST } from "./plan";
import { DRAWING_PROUD } from "./windowGeometry";

type Range = [number, number];
export type XZ = [number, number];
export type WingWall = {
  o: XZ;
  dir: XZ;
  len: number;
  bond: number;
  pier: (name: string) => boolean;
  inner: Range; // s span of the inner wythe's face
  winU?: Range; // only the windows centered in this u span (WINDOWS' wall)
  // the concrete beam over a window at this wall's inner[0] end turns the
  // (outside) corner there and runs back along that wall's inside face to
  // its pier; corner = that wall's s at the corner (Collin 2026-12-05)
  ret?: { wall: string; corner: number };
};

// the inner wythe's face, in from the wall line (the outer brick's face is
// DRAWING_PROUD out of it): outer brick and its bed, collar, inner wythe
export const TW_INNER = TAN_BRICK.depth + 0.01 + (TW.collar + TW.wythe) / 12 - DRAWING_PROUD;

// a point on wall (o, d)'s inside face, `depth` in from its line (the inside
// is to the left of d)
const inside = (o: XZ, d: XZ, depth: number): XZ => [o[0] - d[1] * depth, o[1] + d[0] * depth];
// where wall (o, d)'s inner face crosses the line through q along e: the s
export const meetS = (o: XZ, d: XZ, depth: number, q: XZ, e: XZ) => {
  const p = inside(o, d, depth);
  return ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / (d[0] * e[1] - d[1] * e[0]);
};
const unit = (a: XZ, b: XZ): [XZ, number] => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [[(b[0] - a[0]) / l, (b[1] - a[1]) / l], l];
};

// west (A401): grid 9 to the NW corner
const [WW_DIR, WW_LEN] = unit([GX.g9, WING_WEST.z9], [GX.g13, WING_WEST.z13]);
const WW_O: XZ = [GX.g9, WING_WEST.z9];
// north (2/A402): the NW corner east to the NE corner
const NW_O: XZ = [GX.g13, WING_WEST.z13];
const NW_DIR: XZ = [0, 1];
// east (A403 right): the NE corner to the grid 10 corner
const EW_O: XZ = [GX.g13, WING_EAST.z13];
const [EW_DIR, EW_LEN] = unit(EW_O, [GX.g10, WING_EAST.z10]);
// the grid 10 return: the east wall's corner toward grid B, outside -x
const RT_O: XZ = [GX.g10, WING_EAST.z10];
const RT_DIR: XZ = [0, -1];
const RT_LEN = WING_EAST.z10 - GZ.B;
// grid B: grid 10 west to the main NE corner column, outside +z
const GB_O: XZ = [GX.g10, GZ.B];
const GB_DIR: XZ = [-1, 0];
const GB_END = GX.g10 - WING_GRID_B_BRICK.colFace;

const T = TW_INNER;
export const WING_WALLS = {
  WW: {
    o: WW_O,
    dir: WW_DIR,
    len: WW_LEN,
    bond: WW_LEN + DRAWING_PROUD + TAN_BRICK.w / 2,
    pier: (n: string) => n.startsWith("wing west") || n === "wing NW corner",
    // from the main block's lining (grid 9, 0.85 thick) to the north wall's inner face
    inner: [meetS(WW_O, WW_DIR, T, [GX.g9 + 0.85, 0], [0, 1]), meetS(WW_O, WW_DIR, T, inside(NW_O, NW_DIR, T), NW_DIR)],
  },
  NW: {
    o: NW_O,
    dir: NW_DIR,
    len: WING_EAST.z13 - WING_WEST.z13,
    bond: -DRAWING_PROUD,
    pier: (n: string) => n.startsWith("wing north") || n === "wing NW corner" || n === "wing NE corner",
    inner: [meetS(NW_O, NW_DIR, T, inside(WW_O, WW_DIR, T), WW_DIR), meetS(NW_O, NW_DIR, T, inside(EW_O, EW_DIR, T), EW_DIR)],
  },
  EW: {
    o: EW_O,
    dir: EW_DIR,
    len: EW_LEN,
    bond: 0,
    pier: (n: string) => n.startsWith("wing east") || n === "wing NE corner",
    inner: [meetS(EW_O, EW_DIR, T, inside(NW_O, NW_DIR, T), NW_DIR), meetS(EW_O, EW_DIR, T, inside(RT_O, RT_DIR, T), RT_DIR)],
  },
  RT: {
    o: RT_O,
    dir: RT_DIR,
    len: RT_LEN,
    bond: 0,
    pier: (n: string) => n === "wing east grid 10 corner",
    // the east wall's inner face to grid B's (the corner turns out into the
    // room; the two wythes tooth there, WING_RT_CORNER)
    inner: [meetS(RT_O, RT_DIR, T, inside(EW_O, EW_DIR, T), EW_DIR), RT_LEN + T],
  },
  E: {
    o: GB_O,
    dir: GB_DIR,
    len: GB_END,
    bond: 0,
    pier: (n: string) => n.startsWith("main NE corner"),
    inner: [-T, GB_END],
    winU: [WING_GRID_B_BRICK.colFace, GX.g10],
    ret: { wall: "RT", corner: RT_LEN + T },
  },
} satisfies Record<string, WingWall>;
export type WingWallKey = keyof typeof WING_WALLS;

// the wall a window's on, if it's one of these
export const wingWallOf = (wall: string, u: number): WingWall | null => {
  const ww = (WING_WALLS as Record<string, WingWall>)[wall];
  if (!ww || wall === "RT") return null;
  if (ww.winU && !(u > ww.winU[0] && u < ww.winU[1])) return null;
  return ww;
};

// the grid 10 / grid B outside corner of the inner wythes, toothed like the
// outer brick's corners: grid B's bricks run to the corner in the even
// courses, the return's in the odd, each stopping behind the other's in
// between (both run full through it flickered; Collin 2026-12-05)
const WY = TW.wythe / 12;
export const WING_INNER_CORNERS = {
  E: [{ end: 0 as const, own: -T, behind: -T + WY, parity: 0 as const }],
  RT: [{ end: 1 as const, own: RT_LEN + T, behind: RT_LEN + T - WY, parity: 1 as const }],
};
