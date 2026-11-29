import { useMemo } from "react";
import * as THREE from "three";
import {
  BRICK_FACADES,
  BrickFacade,
  CMU_BLOCK,
  FINISH_GRADE,
  GX,
  PIERS,
  WEST_HM_DOORS,
  WINDOWS,
  WING_ROOF,
  WING_WEST,
  WING_WEST_BRICK,
  WING_NORTH_BRICK,
  WING_EAST,
  NORTH_STAIR_GAP,
  DECK_PARAPET,
  SOUTH_DECK,
  SOUTH_DECK_EDGE,
  STONE_SILL,
  TAN_BRICK,
} from "./plan";
import { Box, TanBrickWall, TanBrickWallSpec, boxesGeometry, rngFrom, tanBrickShade } from "./TanBrick";
import { DRAWING_PROUD, brickFacadeParts } from "./windowGeometry";
import { BoxXYZ } from "./Massing";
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
}> = ({ origin, dir, outer, inner, seed, bottom, pier, wall, uToS, holes = [], gaps = [], blocks = [], children, corners, bond = 0, capSpan }) => {
  const [foundMap, foundBump] = useMemo(() => [concreteTexture("westBand"), concreteBumpTexture("westBand")], []);
  const parts = useMemo(() => {
    const capY0 = WING_ROOF.cap - WING_WEST_BRICK.cap;
    // the columns on the wall, as s spans (to their tops)
    const cols: Hole[] = PIERS.filter((p) => pier(p.name)).map((p) => {
      const ss = p.poly.map(([x, z]) => (x - origin[0]) * dir[0] + (z - origin[1]) * dir[1]);
      return { u: [Math.min(...ss), Math.max(...ss)] as Range, y: [FINISH_GRADE, p.top] as Range };
    });
    // the windows: their outlines, centered on u
    const wins: Hole[] = WINDOWS.filter((w) => w.wall === wall).map((w) => {
      const c = uToS(w.u), h = w.w / 24;
      return { u: [c - h, c + h] as Range, y: [w.y0, w.y0 + w.h / 12] as Range };
    });
    const gapHoles: Hole[] = gaps.map((g) => ({ u: g, y: [WING_ROOF.y, WING_ROOF.cap] }));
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
      holes: [...cols, ...wins, ...holes, ...blocks.map((k) => ({ u: k.u, y: k.y })), ...gapHoles],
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
    const DRAWN_GRADE = -1.2;
    // its top held just under 100'-0": the ramp's top is there too, and the
    // two in one plane flickered (Collin 2026-11-29)
    const top = bottom - 0.01;
    const fh = top - DRAWN_GRADE;
    const fl = outer[1] - outer[0];
    const found = new THREE.BoxGeometry(fl, fh, 1);
    const uv = found.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * fl, uv.getY(i) * fh);
    found.translate((outer[0] + outer[1]) / 2, (top + DRAWN_GRADE) / 2, -DRAWING_PROUD + 0.5);
    return { specs: [out, ...blocks, ...ins], cap, found };
  }, [origin, dir, outer, inner, seed, bottom, pier, wall, uToS, holes, gaps, blocks, corners, bond, capSpan]);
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
    return { u: [c - h, c + h] as Range, y: [w.y0, w.y0 + w.h / 12] as Range };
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
  >
    {/* the corrugated panel (its frame: the wall line at x = core, outside
        -x, along z), turned half round onto this wall */}
    <group rotation={[0, Math.PI, 0]}>
      <CorrugatedInfill z={flipR(WN.corrugated.u)} y={WN.corrugated.y} returns={[false, false]} core={-GX.g13} />
    </group>
  </WingWallBrick>
);

export const BrickFacades: React.FC = () => (
  <group>
    <WingWestBrick />
    <WingNorthBrick />
    {BRICK_FACADES.map((f) => (
      <Facade key={f.name} f={f} />
    ))}
    <DeckParapet />
    <SouthInfill />
  </group>
);
