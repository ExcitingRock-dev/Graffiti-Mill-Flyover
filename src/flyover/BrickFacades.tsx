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
  DECK_PARAPET,
  SOUTH_DECK,
  SOUTH_DECK_EDGE,
  STONE_SILL,
  TAN_BRICK,
} from "./plan";
import { Box, TanBrickWall, TanBrickWallSpec, boxesGeometry, rngFrom, tanBrickShade } from "./TanBrick";
import { DRAWING_PROUD, brickFacadeParts } from "./windowGeometry";
import { BoxXYZ } from "./Massing";
import { SouthInfill } from "./SouthInfill";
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
    const a: Range = [u[0] + i * w + j, u[0] + (i + 1) * w - j];
    const d: Range = [across[0] + j, across[1] - j];
    const yy: Range = [y[0] + j, y[1]];
    const color = tanBrickShade(rand);
    boxes.push(plane === "z" ? { x: a, y: yy, z: d, color } : { x: d, y: yy, z: a, color });
  }
  // mortar under and between them, just below their tops
  const m: Range = [y[0], y[1] - B.mortarSet];
  const bed: Box =
    plane === "z"
      ? { x: u, y: m, z: [across[0] + 0.01, across[1] - 0.01], color: new THREE.Color(B.mortar) }
      : { x: [across[0] + 0.01, across[1] - 0.01], y: m, z: u, color: new THREE.Color(B.mortar) };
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

// The wing's west wall (WING_WEST_BRICK), built in the wall's own frame:
// x = s, along the wall from grid 9; y up; z inward (outside is -z).
const WW_DIR = (() => {
  const dx = GX.g13 - GX.g9, dz = WING_WEST.z13 - WING_WEST.z9;
  const l = Math.hypot(dx, dz);
  return [dx / l, dz / l] as [number, number];
})();
const WW_LEN = Math.hypot(GX.g13 - GX.g9, WING_WEST.z13 - WING_WEST.z9);
// an elevation coordinate u (= x) as s
const wwS = (u: number) => (u - GX.g9) / WW_DIR[0];
const wwSpan = (u: Range): Range => [wwS(u[0]), wwS(u[1])];
// the inner face of the parapet (deck side): the old 6" parapet's, just
// inside the wall line
const PARAPET_IN = 0.02 + WING_ROOF.parapetT;
export const WingWestBrick: React.FC = () => {
  const W = WING_WEST_BRICK;
  const [foundMap, foundBump] = useMemo(() => [concreteTexture("westBand"), concreteBumpTexture("westBand")], []);
  const parts = useMemo(() => {
    const capY0 = WING_ROOF.cap - W.cap;
    // the columns on the wall, as s spans (to their tops)
    const cols = PIERS.filter((p) => p.name.startsWith("wing west") || p.name === "wing NW corner").map((p) => {
      const ss = p.poly.map(([x, z]) => (x - GX.g9) * WW_DIR[0] + (z - WING_WEST.z9) * WW_DIR[1]);
      return { u: [Math.min(...ss), Math.max(...ss)] as Range, y: [FINISH_GRADE, p.top] as Range };
    });
    // the windows (WINDOWS on wall WW): their outlines, centered on u
    const wins = WINDOWS.filter((w) => w.wall === "WW").map((w) => {
      const c = wwS(w.u), h = w.w / 24;
      return { u: [c - h, c + h] as Range, y: [w.y0, w.y0 + w.h / 12] as Range };
    });
    const cmu = { u: wwSpan(W.cmu.u), y: [W.bottom, W.cmu.top] as Range };
    const door = { u: wwSpan(WEST_HM_DOORS.d102a.u), y: [FINISH_GRADE, WEST_HM_DOORS.d102a.y[1]] as Range };
    const origin = { u: 0, y: 0 };
    // outside: tan brick ground to the cap (over the columns above their
    // tops), open at the columns, windows and the CMU; the bed reaches just
    // past the parapet's middle
    const outer: TanBrickWallSpec = {
      plane: "z",
      face: -DRAWING_PROUD,
      out: -1,
      u: [0, WW_LEN],
      y: [W.bottom, capY0],
      seed: W.seed,
      holes: [...cols, ...wins, cmu],
      bedDepth: TAN_BRICK.depth + 0.01,
      origin,
    };
    const block: TanBrickWallSpec = {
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
    };
    // the parapet's deck side, roof to the cap
    const inner: TanBrickWallSpec = {
      plane: "z",
      face: PARAPET_IN,
      out: 1,
      u: [0, WW_LEN],
      y: [WING_ROOF.y, capY0],
      seed: W.seed + 2,
      bedDepth: PARAPET_IN + DRAWING_PROUD - TAN_BRICK.depth,
      origin,
    };
    const cap = boxesGeometry(rowlockCap("z", [0, WW_LEN], [-DRAWING_PROUD, PARAPET_IN], [capY0, WING_ROOF.cap], W.seed + 3));
    // the concrete under it to 100'-0", its face in the brick's plane (the
    // columns stand in front of it): from where the drawings stopped, on
    // the foundation band (Foundation.tsx) that runs on down to the ground
    const DRAWN_GRADE = -1.2;
    // its top held just under 100'-0": the ramp's top is there too, and the
    // two in one plane flickered (Collin 2026-11-29)
    const top = W.bottom - 0.01;
    const fh = top - DRAWN_GRADE;
    const found = new THREE.BoxGeometry(WW_LEN, fh, 1);
    const uv = found.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * WW_LEN, uv.getY(i) * fh);
    found.translate(WW_LEN / 2, (top + DRAWN_GRADE) / 2, -DRAWING_PROUD + 0.5);
    return { specs: [outer, block, inner], cap, found };
  }, [W]);
  return (
    <group position={[GX.g9, 0, WING_WEST.z9]} rotation={[0, -Math.atan2(WW_DIR[1], WW_DIR[0]), 0]}>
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
  );
};

export const BrickFacades: React.FC = () => (
  <group>
    <WingWestBrick />
    {BRICK_FACADES.map((f) => (
      <Facade key={f.name} f={f} />
    ))}
    <DeckParapet />
    <SouthInfill />
  </group>
);
