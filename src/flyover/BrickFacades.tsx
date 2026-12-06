import { useMemo } from "react";
import * as THREE from "three";
import {
  BRICK_FACADES,
  BrickFacade,
  CMU_BLOCK,
  FINISH_GRADE,
  GX,
  H,
  PIERS,
  WEST_HM_DOORS,
  WINDOWS,
  WING_ROOF,
  WING_WEST,
  WING_WEST_BRICK,
  WING_NORTH_BRICK,
  WING_EAST_BRICK,
  WING_GRID_B_BRICK,
  GZ,
  wingEastZ,
  EAST_HM_DOOR,
  WING_EAST,
  NORTH_STAIR_GAP,
  DECK_PARAPET,
  SOUTH_DECK,
  SOUTH_DECK_EDGE,
  STONE_SILL,
  TAN_BRICK,
  WING_INTERIOR,
  TWO_WYTHE,
} from "./plan";
import { TW_INNER, WING_INNER_CORNERS, WING_WALLS } from "./wingWalls";
import { Box, TanBrickWall, TanBrickWallSpec, boxesGeometry, rngFrom, tanBrickShade } from "./TanBrick";
import { DRAWING_PROUD, brickFacadeParts, brickSillDrop, wallFrame } from "./windowGeometry";
import { BoxXYZ } from "./Massing";
import { isTwoWythe, L3_TOP, PAINTED, twoWytheHoles, twoWytheOpening, twoWytheReturn } from "./twoWythe";
import { CorrugatedInfill, SouthInfill } from "./SouthInfill";
import { concreteBumpTexture, concreteTexture } from "./concrete";

// The 3D tan brick facades (BRICK_FACADES in plan.ts): the brick in place of
// the drawing, open at every window, and the stone sills. The drawing behind
// is cleared (useFacadeTextures.ts); the windows themselves are Windows.tsx.
const Facade: React.FC<{ f: BrickFacade }> = ({ f }) => {
  const { brick, sills } = useMemo(() => brickFacadeParts(f), [f]);
  return (
    <group>
      <TanBrickWall spec={brick} />
      {sills.map((s, i) => (
        <BoxXYZ key={i} x={s.x} y={s.y} z={s.z} color={STONE_SILL.color} />
      ))}
    </group>
  );
};

type Range = [number, number];
// a rowlock cap: bricks on edge, each running across the wall, laid along u.
// plane "z": the wall runs along x (u = x), across is z; plane "x": the
// other way round
const rowlockCap = (plane: "x" | "z", u: Range, across: Range, y: Range, seed: number): Box[] => {
  const B = TAN_BRICK;
  const rand = rngFrom(seed);
  const step = B.h; // a brick's height, now its width along the wall
  const n = Math.max(1, Math.round((u[1] - u[0]) / step));
  const w = (u[1] - u[0]) / n;
  const boxes: Box[] = [];
  const j = B.joint / 2;
  for (let i = 0; i < n; i++) {
    // the bricks' faces flush with the wall's faces, and the end bricks
    // with the cap's ends, so the brick shows there and the mortar only in
    // the joints (Collin 2026-11-29)
    const a: Range = [u[0] + i * w + (i === 0 ? 0 : j), u[0] + (i + 1) * w - (i === n - 1 ? 0 : j)];
    const d: Range = [across[0], across[1]];
    const yy: Range = [y[0] + j, y[1]];
    const color = tanBrickShade(rand);
    boxes.push(plane === "z" ? { x: a, y: yy, z: d, color } : { x: d, y: yy, z: a, color });
  }
  // mortar under and between them, set back from their faces and ends and
  // just below their tops
  const m: Range = [y[0], y[1] - B.mortarSet];
  const mu: Range = [u[0] + B.mortarSet, u[1] - B.mortarSet];
  const ma: Range = [across[0] + B.mortarSet, across[1] - B.mortarSet];
  const bed: Box =
    plane === "z"
      ? { x: mu, y: m, z: ma, color: new THREE.Color(B.mortar) }
      : { x: ma, y: m, z: mu, color: new THREE.Color(B.mortar) };
  return [...boxes, bed];
};

// The Level 6 South Deck's parapet (DECK_PARAPET): face brick on the outside
// (in the drawing's place) and on the deck side, a rowlock cap on top, along
// the east edge (wall E) and the south edge (wall S)
const DeckParapet: React.FC = () => {
  const d = SOUTH_DECK;
  const P = DECK_PARAPET;
  const c = d.curbThick;
  const [x0, x1] = d.x;
  const [z0, z1] = d.z;
  const capY0 = d.curbTop - P.cap;
  const outY0 = SOUTH_DECK_EDGE.y[1]; // above the roof edge slab
  const eOut = z1 + DRAWING_PROUD; // east outer face (in the drawing's plane)
  const sOut = x0 - DRAWING_PROUD; // south outer face
  const eIn = z1 - c; // east inner face (deck side)
  const sIn = x0 + c; // south inner face
  const walls: TanBrickWallSpec[] = [
    // east: outside, from the corner (south face's plane) to the deck's end
    { plane: "z", face: eOut, out: 1, u: [sOut, x1], y: [outY0, capY0], seed: P.seed },
    // east: deck side
    { plane: "z", face: eIn, out: -1, u: [sIn, x1], y: [d.y, capY0], seed: P.seed + 1 },
    // south: outside, stopping behind the east wall's corner bricks
    { plane: "x", face: sOut, out: -1, u: [z0, eOut - TAN_BRICK.depth], y: [outY0, capY0], seed: P.seed + 2 },
    // south: deck side
    { plane: "x", face: sIn, out: 1, u: [z0, eIn], y: [d.y, capY0], seed: P.seed + 3 },
  ];
  const cap = useMemo(
    () =>
      boxesGeometry([
        ...rowlockCap("z", [sOut, x1], [eIn, eOut], [capY0, d.curbTop], P.seed + 4),
        ...rowlockCap("x", [z0, eIn], [sOut, sIn], [capY0, d.curbTop], P.seed + 5),
      ]),
    [sOut, x1, eIn, eOut, capY0, d.curbTop, z0, sIn, P.seed],
  );
  return (
    <group>
      {walls.map((s, i) => (
        <TanBrickWall key={i} spec={s} />
      ))}
      <mesh geometry={cap}>
        <meshLambertMaterial vertexColors />
      </mesh>
    </group>
  );
};

// The wing's 3D brick walls (WING_WEST_BRICK, WING_NORTH_BRICK), each built
// in the wall's own frame: x = s, along the wall from `origin`; y up; z
// inward (outside is -z).
type XZ = [number, number];
type Hole = { u: Range; y: Range };
// the inner face of the parapet (deck side): the old 6" parapet's, just
// inside the wall line
const PARAPET_IN = 0.02 + WING_ROOF.parapetT;
// how far the outside brick reaches behind the wall line: where one wall
// stops at a corner so the other's bricks (run on to its outer face) close it
const BRICK_BACK = TAN_BRICK.depth + 0.01 - DRAWING_PROUD;
// a range with the spans in `gaps` taken out
const minus = (r: Range, gaps: Range[]): Range[] => {
  let out: Range[] = [r];
  for (const [g0, g1] of gaps)
    out = out
      .flatMap(([a, b]) => [[a, Math.min(b, g0)], [Math.max(a, g1), b]] as Range[])
      .filter(([a, b]) => b - a > 0.01);
  return out;
};
// the rectangle u x y less the holes, as rectangles (a grid of the holes'
// edges, the free cells merged up each column)
const rectsMinus = (u: Range, y: Range, holes: Hole[]): Hole[] => {
  const cut = (lo: number, hi: number, vs: number[]) => [...new Set([lo, hi, ...vs.filter((v) => v > lo && v < hi)])].sort((p, q) => p - q);
  const us = cut(u[0], u[1], holes.flatMap((h) => h.u));
  const ys = cut(y[0], y[1], holes.flatMap((h) => h.y));
  const out: Hole[] = [];
  for (let i = 0; i + 1 < us.length; i++) {
    const um = (us[i] + us[i + 1]) / 2;
    let run: number | null = null;
    for (let j = 0; j + 1 < ys.length; j++) {
      const ym = (ys[j] + ys[j + 1]) / 2;
      const free = !holes.some((h) => um > h.u[0] && um < h.u[1] && ym > h.y[0] && ym < h.y[1]);
      if (free && run === null) run = ys[j];
      if (!free && run !== null) {
        out.push({ u: [us[i], us[i + 1]], y: [run, ys[j]] });
        run = null;
      }
    }
    if (run !== null) out.push({ u: [us[i], us[i + 1]], y: [run, ys[ys.length - 1]] });
  }
  return out;
};
const WingWallBrick: React.FC<{
  origin: XZ;
  dir: XZ; // unit, along the wall
  outer: Range; // s span of the outside brick (and the concrete below)
  inner: Range; // s span of the parapet's deck side and its cap
  seed: number;
  bottom: number;
  pier: (name: string) => boolean; // the columns standing on the wall
  wall: string; // its windows' wall (WINDOWS)
  uToS: (u: number) => number;
  holes?: Hole[]; // more openings in the brick, as s spans
  gaps?: Range[]; // where the parapet is open, roof to cap (s spans)
  blocks?: TanBrickWallSpec[]; // CMU patches etc., in this frame
  children?: React.ReactNode; // more parts, in world coordinates
  corners?: TanBrickWallSpec["corners"]; // toothed corners of the outside brick
  bond?: number; // s of a head joint in the even courses (default 0)
  capSpan?: Range; // s span of the cap if not `inner`
  local?: React.ReactNode; // more parts, in this frame
  lining?: Range; // s span of the inside: the 2 Wythe Wall's collar and inner wythe
  liningHoles?: Hole[]; // its openings besides the windows
  liningCorners?: TanBrickWallSpec["corners"]; // the inner wythe's toothed ends
  // an exposed concrete band in the outside face, column to column, but not
  // in the skip spans (Collin 2026-12-06)
  band?: { y: Range; skip: Range[] };
  winU?: Range; // only the wall's windows centered in this u span
}> = ({ origin, dir, outer, inner, seed, bottom, pier, wall, uToS, holes = [], gaps = [], blocks = [], children, corners, bond = 0, capSpan, local, lining, liningHoles = [], liningCorners, winU, band }) => {
  const [foundMap, foundBump] = useMemo(() => [concreteTexture("westBand"), concreteBumpTexture("westBand")], []);
  const [precastMap, precastBump] = useMemo(() => [concreteTexture("precast"), concreteBumpTexture("precast")], []);
  const parts = useMemo(() => {
    const capY0 = WING_ROOF.cap - WING_WEST_BRICK.cap;
    const WALL_WINDOWS = WINDOWS.filter((w) => w.wall === wall && (!winU || (w.u > winU[0] && w.u < winU[1])));
    // the columns on the wall, as s spans (to their tops)
    const cols: Hole[] = PIERS.filter((p) => pier(p.name)).map((p) => {
      const ss = p.poly.map(([x, z]) => (x - origin[0]) * dir[0] + (z - origin[1]) * dir[1]);
      return { u: [Math.min(...ss), Math.max(...ss)] as Range, y: [FINISH_GRADE, p.top] as Range };
    });
    // the windows: their outlines, centered on u
    const wins: Hole[] = WALL_WINDOWS.map((w) => {
      const c = uToS(w.u), h = w.w / 24;
      // a 2 Wythe Wall window: open to its rough opening (twoWythe.ts)
      if (isTwoWythe(w)) {
        const o = twoWytheOpening(w);
        return { u: [c - o.half, c + o.half] as Range, y: o.y };
      }
      return { u: [c - h, c + h] as Range, y: [w.y0 - brickSillDrop(w), w.y0 + w.h / 12] as Range };
    });
    const gapHoles: Hole[] = gaps.map((g) => ({ u: g, y: [WING_ROOF.y, WING_ROOF.cap] }));
    // the concrete band's pieces, between the columns
    const bandHoles: Hole[] = band ? minus(outer, [...cols.map((k) => k.u), ...band.skip]).map((u) => ({ u, y: band.y })) : [];
    // the brick's openings at the columns filled with the same concrete, so
    // where a column stands a little skew to the wall the sliver beside it
    // is concrete, not the mortar behind (Collin 2026-12-06)
    const colFills: Hole[] = cols
      .map((k) => ({ u: [Math.max(k.u[0], outer[0]), Math.min(k.u[1], outer[1])] as Range, y: [bottom, Math.min(k.y[1], capY0)] as Range }))
      .filter((k) => k.u[1] > k.u[0] && k.y[1] > k.y[0]);
    const fills = [...bandHoles, ...colFills];
    const bandGeo = fills.length
      ? boxesGeometry(fills.map((k) => ({ x: k.u, y: k.y, z: [-DRAWING_PROUD + 0.01, BRICK_BACK] as Range, color: new THREE.Color("#ffffff") })))
      : null;
    if (bandGeo) {
      // UVs in feet along the wall and up (the texture tiles in feet)
      const pos = bandGeo.getAttribute("position") as THREE.BufferAttribute;
      const uv = new Float32Array(pos.count * 2);
      const nrm = bandGeo.getAttribute("normal") as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const side = Math.abs(nrm.getX(i)) > 0.5;
        uv[2 * i] = side ? pos.getZ(i) : pos.getX(i);
        uv[2 * i + 1] = Math.abs(nrm.getY(i)) > 0.5 ? pos.getZ(i) : pos.getY(i);
      }
      bandGeo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    }
    // stone sills (STONE_SILL) under the windows that have one: past each
    // jamb by the lug (but not into a column), from the brick's back out
    // past its face
    const sills = WALL_WINDOWS.filter((w) => w.stoneSill && !isTwoWythe(w)).map((w) => {
      const c = uToS(w.u), h = w.w / 24;
      let a0 = c - h - STONE_SILL.lug, a1 = c + h + STONE_SILL.lug;
      for (const k of cols) {
        if (k.u[0] >= c + h - 0.01 && k.u[0] < a1) a1 = k.u[0];
        if (k.u[1] <= c - h + 0.01 && k.u[1] > a0) a0 = k.u[1];
      }
      return {
        u: [a0, a1] as Range,
        y: [w.y0 - STONE_SILL.h, w.y0] as Range,
        z: [-DRAWING_PROUD - STONE_SILL.proud, -DRAWING_PROUD + TAN_BRICK.depth + 0.01] as Range,
      };
    });
    const origin0 = { u: 0, y: 0 };
    // outside: tan brick to the cap (over the columns above their tops),
    // open at the columns, windows and the rest; the bed reaches just past
    // the parapet's middle
    const out: TanBrickWallSpec = {
      plane: "z",
      face: -DRAWING_PROUD,
      out: -1,
      u: outer,
      y: [bottom, capY0],
      seed,
      holes: [...cols, ...wins, ...holes, ...blocks.map((k) => ({ u: k.u, y: k.y })), ...gapHoles, ...sills, ...bandHoles],
      bedDepth: TAN_BRICK.depth + 0.01,
      origin: { u: bond, y: 0 },
      corners,
    };
    // the parapet's deck side, roof to the cap, and the cap (both open at
    // the gaps)
    const spans = minus(inner, gaps);
    const ins: TanBrickWallSpec[] = spans.map((u, i) => ({
      plane: "z",
      face: PARAPET_IN,
      out: 1,
      u,
      y: [WING_ROOF.y, capY0],
      seed: seed + 2 + i * 7,
      bedDepth: PARAPET_IN + DRAWING_PROUD - TAN_BRICK.depth,
      origin: origin0,
    }));
    const cap = boxesGeometry(
      minus(capSpan ?? inner, gaps).flatMap((u, i) => rowlockCap("z", u, [-DRAWING_PROUD, PARAPET_IN], [capY0, WING_ROOF.cap], seed + 3 + i * 7)),
    );
    // the concrete under it to 100'-0", its face in the brick's plane (the
    // columns stand in front of it): from where the drawings stopped, on
    // the foundation band (Foundation.tsx) that runs on down to the ground
    // down to the finished ground: the drawings' own foundation band
    // (Foundation.tsx) went with the wing's drawings (Collin 2026-12-06)
    const DRAWN_GRADE = FINISH_GRADE;
    // its top held just under 100'-0": the ramp's top is there too, and the
    // two in one plane flickered (Collin 2026-11-29)
    const top = bottom - 0.01;
    const fh = top - DRAWN_GRADE;
    const fl = outer[1] - outer[0];
    const found = new THREE.BoxGeometry(fl, fh, 1);
    const uv = found.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * fl, uv.getY(i) * fh);
    found.translate((outer[0] + outer[1]) / 2, (top + DRAWN_GRADE) / 2, -DRAWING_PROUD + 0.5);
    // the inside (the old solid core's gone, Collin 2026-11-29): the "2 Wythe
    // Wall" (Collin 2026-12-05, TWO_WYTHE): behind the tan brick a collar
    // joint filled solid and a painted inner wythe, the Level 1 floor's
    // underside to the roof deck. Open at the 2 Wythe windows' rough openings
    // and the concrete beams over their bays (twoWythe.ts builds those), at
    // the other windows (a hair wider, so their returns cover the edges),
    // and at liningHoles
    let wythe: TanBrickWallSpec | null = null;
    let collar: THREE.BufferGeometry | null = null;
    if (lining) {
      const y0 = -WING_INTERIOR.floor, y1 = L3_TOP;
      const innerHoles: Hole[] = [...liningHoles];
      const collarHoles: Hole[] = [...liningHoles];
      WALL_WINDOWS.forEach((w, i) => {
        if (!isTwoWythe(w)) {
          const h = wins[i];
          const r = { u: [h.u[0] - 0.01, h.u[1] + 0.01] as Range, y: [h.y[0] - 0.01, h.y[1] + 0.01] as Range };
          innerHoles.push(r);
          collarHoles.push(r);
          return;
        }
        // a (window) -> s (this wall)
        const c = uToS(w.u);
        const r = wallFrame(w).right;
        const sg = r[0] * dir[0] + r[1] * dir[1];
        const toS = (a: Range): Range => {
          const p = c + sg * a[0], q = c + sg * a[1];
          return [Math.min(p, q), Math.max(p, q)];
        };
        const H = twoWytheHoles(w);
        for (const k of H.inner) innerHoles.push({ u: toS(k.a), y: k.y });
        for (const k of H.collar) collarHoles.push({ u: toS(k.a), y: k.y });
      });
      wythe = {
        plane: "z",
        face: TW_INNER,
        out: 1,
        u: lining,
        y: [y0, y1],
        seed: seed + 41,
        holes: innerHoles,
        corners: liningCorners,
        bedDepth: (TWO_WYTHE.wythe / 12) - 0.01,
        unit: PAINTED,
        origin: { u: 0, y: 0 },
      };
      const mortar = new THREE.Color(TAN_BRICK.mortar);
      const cz: Range = [BRICK_BACK, BRICK_BACK + TWO_WYTHE.collar / 12];
      collar = boxesGeometry(rectsMinus(lining, [y0, y1], collarHoles).map((k) => ({ x: k.u, y: k.y, z: cz, color: mortar })));
    }
    return { specs: [out, ...blocks, ...ins, ...(wythe ? [wythe] : [])], cap, found, sills, collar, bandGeo };
  }, [origin, dir, outer, inner, seed, bottom, pier, wall, uToS, holes, gaps, blocks, corners, bond, capSpan, lining, liningHoles, liningCorners, winU, band]);
  return (
    <group>
      <group position={[origin[0], 0, origin[1]]} rotation={[0, -Math.atan2(dir[1], dir[0]), 0]}>
        {parts.specs.map((s, i) => (
          <TanBrickWall key={i} spec={s} />
        ))}
        <mesh geometry={parts.cap}>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh geometry={parts.found}>
          <meshLambertMaterial map={foundMap} bumpMap={foundBump} bumpScale={3} />
        </mesh>
        {parts.sills.map((s, i) => (
          <BoxXYZ key={"sill" + i} x={s.u} y={s.y} z={s.z} color={STONE_SILL.color} />
        ))}
        {parts.bandGeo ? (
          <mesh geometry={parts.bandGeo}>
            <meshLambertMaterial map={precastMap} bumpMap={precastBump} bumpScale={2} />
          </mesh>
        ) : null}
        {parts.collar ? (
          <mesh geometry={parts.collar}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ) : null}
        {local}
      </group>
      {children}
    </group>
  );
};

// the west wall (A401), grid 9 to the NW corner. The corner is toothed
// (Collin 2026-11-29): the north wall's bricks run through the even courses
// to the west wall's face, the west wall's through the odd ones to the north
// wall's face, each stopping behind the other's in between
const WW_LEN = Math.hypot(GX.g13 - GX.g9, WING_WEST.z13 - WING_WEST.z9);
const WW_O: XZ = [GX.g9, WING_WEST.z9];
const WW_DIR: XZ = [(GX.g13 - GX.g9) / WW_LEN, (WING_WEST.z13 - WING_WEST.z9) / WW_LEN];
// an elevation coordinate u (= x) as s
const wwS = (u: number) => (u - GX.g9) / WW_DIR[0];
const wwSpan = (u: Range): Range => [wwS(u[0]), wwS(u[1])];
const WW_OUTER: Range = [0, WW_LEN + DRAWING_PROUD];
const WW_CORNER: TanBrickWallSpec["corners"] = [
  { end: 1, own: WW_LEN + DRAWING_PROUD, behind: WW_LEN - BRICK_BACK, parity: 1 },
];
const WW_INNER: Range = [0, WW_LEN - PARAPET_IN];
const wwPier = (n: string) => n.startsWith("wing west") || n === "wing NW corner";
// the CMU around door 102A
const WW_BLOCKS: TanBrickWallSpec[] = (() => {
  const W = WING_WEST_BRICK;
  const cmu = { u: wwSpan(W.cmu.u), y: [W.bottom, W.cmu.top] as Range };
  const door = { u: wwSpan(WEST_HM_DOORS.d102a.u), y: [FINISH_GRADE, WEST_HM_DOORS.d102a.y[1]] as Range };
  const wins = WINDOWS.filter((w) => w.wall === "WW").map((w) => {
    const c = wwS(w.u), h = w.w / 24;
    if (isTwoWythe(w)) {
      const o = twoWytheOpening(w);
      return { u: [c - o.half, c + o.half] as Range, y: o.y };
    }
    return { u: [c - h, c + h] as Range, y: [w.y0 - brickSillDrop(w), w.y0 + w.h / 12] as Range };
  });
  return [
    {
      plane: "z",
      face: -DRAWING_PROUD,
      out: -1,
      u: cmu.u,
      y: cmu.y,
      seed: W.seed + 1,
      holes: [door, ...wins],
      bedDepth: CMU_BLOCK.depth + 0.01,
      unit: CMU_BLOCK,
      origin: { u: cmu.u[0], y: 0 },
    },
  ];
})();
export const WingWestBrick: React.FC = () => (
  <WingWallBrick
    origin={WW_O}
    dir={WW_DIR}
    outer={WW_OUTER}
    inner={WW_INNER}
    seed={WING_WEST_BRICK.seed}
    bottom={WING_WEST_BRICK.bottom}
    pier={wwPier}
    wall="WW"
    uToS={wwS}
    blocks={WW_BLOCKS}
    corners={WW_CORNER}
    bond={WW_LEN + DRAWING_PROUD + TAN_BRICK.w / 2}
    lining={WW_LINING}
  />
);

// the north wall (2/A402), x = grid 13 from the NW corner east to the NE
// corner, outside +x: it starts at the west wall's outer face (closing the
// corner)
const WN = WING_NORTH_BRICK;
const NW_O: XZ = [GX.g13, WING_WEST.z13];
const NW_DIR: XZ = [0, 1];
const NW_LEN = WING_EAST.z13 - WING_WEST.z13;
const nwS = (u: number) => u - WING_WEST.z13;
const NW_SPAN: Range = [-DRAWING_PROUD, NW_LEN];
// the deck side starts at the west wall's deck side (the inside corner)
const NW_INNER: Range = [PARAPET_IN, NW_LEN];
const NW_CORNER: TanBrickWallSpec["corners"] = [
  { end: 0, own: -DRAWING_PROUD, behind: -DRAWING_PROUD + TAN_BRICK.depth, parity: 0 },
];
const nwPier = (n: string) => n.startsWith("wing north") || n === "wing NW corner" || n === "wing NE corner";
// the corrugated panel's opening, down past its stone sill
const NW_HOLES: Hole[] = [
  { u: [nwS(WN.corrugated.u[0]), nwS(WN.corrugated.u[1])], y: [WN.corrugated.y[0] - STONE_SILL.h, WN.corrugated.y[1]] },
];
const NW_GAPS: Range[] = [[nwS(NORTH_STAIR_GAP.z0), nwS(NORTH_STAIR_GAP.z1)]];
const flipR = ([a, b]: Range): Range => [-b, -a];
export const WingNorthBrick: React.FC = () => (
  <WingWallBrick
    origin={NW_O}
    dir={NW_DIR}
    outer={NW_SPAN}
    inner={NW_INNER}
    capSpan={NW_SPAN}
    corners={NW_CORNER}
    bond={-DRAWING_PROUD}
    seed={WN.seed}
    bottom={WING_WEST_BRICK.bottom}
    pier={nwPier}
    wall="NW"
    uToS={nwS}
    holes={NW_HOLES}
    gaps={NW_GAPS}
    lining={NW_LINING}
  >
    {/* the corrugated panel (its frame: the wall line at x = core, outside
        -x, along z), turned half round onto this wall */}
    <group rotation={[0, Math.PI, 0]}>
      <CorrugatedInfill z={flipR(WN.corrugated.u)} y={WN.corrugated.y} returns={[false, false]} core={-GX.g13} />
    </group>
  </WingWallBrick>
);

// the east wall (A403 right; WING_EAST_BRICK): the oblique wall from the NE
// corner to the grid 10 corner, outside toward +z. Its outside brick runs on
// past each end to where the neighbor's outer face is (closing the corners
// above the corner columns), its deck side from the inside corner.
const WE = WING_EAST_BRICK;
const H_L3 = H.l3;
const EW_O: XZ = [GX.g13, WING_EAST.z13];
const EW_LEN = Math.hypot(GX.g10 - GX.g13, WING_EAST.z10 - WING_EAST.z13);
const EW_DIR: XZ = [(GX.g10 - GX.g13) / EW_LEN, (WING_EAST.z10 - WING_EAST.z13) / EW_LEN];
const EW_OUTX = EW_DIR[1]; // x of the outward normal (dz, -dx)
const ewS = (u: number) => (u - GX.g13) / EW_DIR[0];
// where the outer face meets the north wall's outer face (x = g13 + proud)
// and the grid 10 return's (x = g10)
const EW_OUTER: Range = [(DRAWING_PROUD * (1 - EW_OUTX)) / EW_DIR[0], EW_LEN - (DRAWING_PROUD * (1 + EW_OUTX)) / EW_DIR[0]];
// the deck side from where it meets the north wall's deck side to where it
// meets the grid 10 return's (WingReturnBrick)
const EW_INNER: Range = [(PARAPET_IN * (EW_OUTX - 1)) / EW_DIR[0], EW_LEN + (PARAPET_IN * (1 + EW_OUTX)) / EW_DIR[0]];
const ewPier = (n: string) => n.startsWith("wing east") || n === "wing NE corner";
const TB = WE.treeBox;
const TB_S: Range = [ewS(TB.u[1]), ewS(TB.u[0])];
// the shell wall's depth at the bay: from the brick face back to the light
// well (1 ft inside the wall line)
const TB_BACK = 1;
const TB_HOLES: Hole[] = [{ u: TB_S, y: [TB.sill, H_L3] }];
const TreeBoxBay: React.FC = () => {
  const beam = useMemo(() => {
    const L = TB_S[1] - TB_S[0], h = H_L3 - TB.head, d = TB_BACK + DRAWING_PROUD;
    const g = new THREE.BoxGeometry(L, h, d);
    const uv = g.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L, uv.getY(i) * h);
    g.translate((TB_S[0] + TB_S[1]) / 2, (TB.head + H_L3) / 2, (TB_BACK - DRAWING_PROUD) / 2);
    return g;
  }, []);
  const [map, bump] = useMemo(() => [concreteTexture("precast"), concreteBumpTexture("precast")], []);
  return (
    <group>
      {/* the metal coping on the planter wall's top */}
      <BoxXYZ
        x={TB_S}
        y={[TB.sill, TB.sill + TB.coping.h]}
        z={[-DRAWING_PROUD - TB.coping.proud, TB_BACK]}
        color={TB.coping.color}
      />
      {/* the concrete beam under Level 3, its face in the brick's plane */}
      <mesh geometry={beam}>
        <meshLambertMaterial map={map} bumpMap={bump} bumpScale={3} />
      </mesh>
    </group>
  );
};
// the 2 Wythe Wall's inner face spans (wingWalls.ts): the west from the main
// block's lining to the north wall's, the north between the west's and the
// east's, the east from the north's to the grid 10 return's
const WW_LINING = WING_WALLS.WW.inner;
const NW_LINING = WING_WALLS.NW.inner;
const EW_LINING = WING_WALLS.EW.inner;

export const WingEastBrick: React.FC = () => (
  <WingWallBrick
    origin={EW_O}
    dir={EW_DIR}
    outer={EW_OUTER}
    inner={EW_INNER}
    capSpan={EW_OUTER}
    seed={WE.seed}
    bottom={WING_WEST_BRICK.bottom}
    pier={ewPier}
    wall="EW"
    uToS={ewS}
    holes={TB_HOLES}
    band={{ y: WE.band.y, skip: [TB_S] }}
    local={<TreeBoxBay />}
    lining={EW_LINING}
    liningHoles={TB_HOLES}
  />
);

// grid B, grid 10 to the main NE corner column (WING_GRID_B_BRICK): s from
// the inside corner at grid 10 (x = g10 - s), outside +z. The return's brick
// face closes the corner (this wall's outside starts there), and its deck
// side starts at the return's deck side; both stop at the column.
const GB = WING_GRID_B_BRICK;
const GB_O: XZ = [GX.g10, GZ.B];
const GB_DIR: XZ = [-1, 0];
const gbS = (u: number) => GX.g10 - u;
const GB_END = gbS(GB.colFace);
const GB_DOOR: Hole[] = [{ u: [gbS(EAST_HM_DOOR.u[1]), gbS(EAST_HM_DOOR.u[0])], y: [FINISH_GRADE, EAST_HM_DOOR.y[1]] }];
const gbPier = (n: string) => n.startsWith("main NE corner");
const GB_WIN_U: Range = [GB.colFace, GX.g10];
const GB_INNER: Range = [-PARAPET_IN, GB_END];
const WingGridBBrick: React.FC = () => (
  <WingWallBrick
    origin={GB_O}
    dir={GB_DIR}
    outer={[DRAWING_PROUD, GB_END]}
    inner={GB_INNER}
    seed={GB.seed}
    bottom={WING_WEST_BRICK.bottom}
    pier={gbPier}
    wall="E"
    winU={GB_WIN_U}
    uToS={gbS}
    holes={GB_DOOR}
    lining={WING_WALLS.E.inner}
    liningCorners={WING_INNER_CORNERS.E}
    liningHoles={GB_DOOR}
  />
);
// the grid 10 return (x = g10), s from the wing's east wall corner (z10)
// toward grid B (z = z10 - s), outside -x. The east wall's brick runs on to
// this face (its outside starts behind it); it runs on to grid B's face.
const RT_O: XZ = [GX.g10, WING_EAST.z10];
const RT_DIR: XZ = [0, -1];
const RT_LEN = WING_EAST.z10 - GZ.B;
const EW_COS = -EW_DIR[0]; // the east wall's slant against x
// the east wall's deck side where it crosses x = g10 + PARAPET_IN
const RT_IN0 = WING_EAST.z10 - (wingEastZ(GX.g10 + PARAPET_IN) - PARAPET_IN / EW_COS);
const rtPier = (n: string) => n === "wing east grid 10 corner";
// open for the grid B beam's return to the column (twoWythe.ts builds it)
const RT_HOLES: Hole[] = WINDOWS.flatMap((w) => {
  const r = isTwoWythe(w) ? twoWytheReturn(w) : null;
  return r && r.rw === WING_WALLS.RT ? [{ u: r.s, y: [r.RH, r.top] as Range }] : [];
});
const WingReturnBrick: React.FC = () => (
  <WingWallBrick
    origin={RT_O}
    dir={RT_DIR}
    outer={[BRICK_BACK / EW_COS, RT_LEN - DRAWING_PROUD]}
    inner={[RT_IN0, RT_LEN + PARAPET_IN]}
    capSpan={[PARAPET_IN / EW_COS, RT_LEN - DRAWING_PROUD]}
    seed={GB.returnSeed}
    bottom={WING_WEST_BRICK.bottom}
    pier={rtPier}
    wall="none"
    uToS={(u) => u}
    lining={WING_WALLS.RT.inner}
    liningCorners={WING_INNER_CORNERS.RT}
    liningHoles={RT_HOLES}
  />
);

export const BrickFacades: React.FC = () => (
  <group>
    <WingWestBrick />
    <WingNorthBrick />
    <WingEastBrick />
    <WingGridBBrick />
    <WingReturnBrick />
    {BRICK_FACADES.map((f) => (
      <Facade key={f.name} f={f} />
    ))}
    <DeckParapet />
    <SouthInfill />
  </group>
);
