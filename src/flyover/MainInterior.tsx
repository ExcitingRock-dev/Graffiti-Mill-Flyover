import { useMemo } from "react";
import * as THREE from "three";
import { H, MAIN, MAIN_BUILT_TO, SOUTH_DECK, TOWER_TERRACE, L5_DOUBLE_HEIGHT, MAIN_L1 as M, MAIN_L2, MAIN_L3, MAIN_L4, MAIN_L5, MAIN_L55, MAIN_E6, MAIN_DOOR_SCHEDULE, STUD_WALL, WD_FLUSH_DOOR, CMU_BLOCK, GRID9_L2, type MainDoor, type MainFixture, type MainFlight, type MainWall, type XZ } from "./plan";
import { BoxXYZ } from "./Massing";
import { Concrete, prismGeo } from "./WingInterior";
import { WdFlushDoor, wdDoorOpening } from "./WdFlushDoor";
import { sharedConcrete } from "./concrete";
import { worldUV } from "./uv";
import { MainExposedBrick } from "./MainExposedBrick";
import { ConcreteBrickWalls } from "./ConcreteBrickWalls";
import { Stair3Rail } from "./Stair3Rail";
import { TubeGuard } from "./TubeGuard";
import { boxesGeometry, tanBrickWallBoxes, type Box } from "./TanBrick";
import { subtractAll, type Box3 } from "./boxes";

// The main building's inside, Levels 1 to E6 (MAIN_L1 to MAIN_E6 in
// plan.ts; Collin 2026-12-03, from 1/A100, 1/A102, 2/A102), in place of the old solid core
// (Massing.tsx cuts it back to a lining along the outside walls): the floor
// and the Level 2 to E6 slabs, the old columns, the grid 5 masonry wall, the
// bathrooms' rooms and fixtures, the elevators, the stairs up (Stair 4, the
// stair behind ST1-3, and on Level 2 Stair 1's inside portion), and the
// cafe's stair down to the Lower Level. Each level is built in its own local
// y (0 = its floor) and lifted into place.

type Range = [number, number];
const C = M.colors;
const L2_TOP = H.l2;
const L2_BOT = H.l2 - M.slab;
// one level's contents (MAIN_L1, MAIN_L2)
type Level = {
  columns: { x: Range; z: Range }[];
  walls: MainWall[];
  doors: MainDoor[];
  cased: MainDoor[];
  interiorWindow?: { x: Range; z: Range; y: Range };
  elevators: typeof M.elevators;
  stairs: MainFlight[];
  landings: { x: Range; z: Range; y: number }[];
  toilets: MainFixture[];
  lavs: MainFixture[];
  urinals: MainFixture[];
  screens: { x: number; z: Range }[];
  fountains: (MainFixture & { top: number })[];
  guards?: { x: Range; z: Range }[];
  ramps?: { x: Range; z: Range; rise: number }[];
  platforms?: { x: Range; z: Range; y: number }[];
};
// the slabs reach into the lining, short of the outside walls
const IN = M.lining - 0.35;
const rect = (x: Range, z: Range): XZ[] => [
  [x[0], z[0]],
  [x[1], z[0]],
  [x[1], z[1]],
  [x[0], z[1]],
];
const SLAB = rect([MAIN.x0 + IN, MAIN.x1 - IN], [MAIN.z0 + IN, MAIN.z1 - IN]);
// the slabs over the tower roof terrace's height stop at its lining
const TX = TOWER_TERRACE.x0 - TOWER_TERRACE.lining + 0.35;
const TZ = TOWER_TERRACE.z1 + TOWER_TERRACE.lining - 0.35;
const SLAB_UP: XZ[] = [
  [MAIN.x0 + IN, MAIN.z0 + IN],
  [TX, MAIN.z0 + IN],
  [TX, TZ],
  [MAIN.x1 - IN, TZ],
  [MAIN.x1 - IN, MAIN.z1 - IN],
  [MAIN.x0 + IN, MAIN.z1 - IN],
];
// L5.5's open-to-below over the SW room runs right to the west and south linings,
// so it is notched out of the outline instead of cut as a hole (a hole left a
// ~1 ft floor strip along those walls that showed through the windows)
const SLAB_L55: XZ[] = [
  [MAIN.x0 + IN, MAIN.z0 + IN],
  [TX, MAIN.z0 + IN],
  [TX, TZ],
  [MAIN.x1 - IN, TZ],
  [MAIN.x1 - IN, MAIN.z1 - IN],
  [L5_DOUBLE_HEIGHT.x[1], MAIN.z1 - IN],
  [L5_DOUBLE_HEIGHT.x[1], L5_DOUBLE_HEIGHT.z[0]],
  [MAIN.x0 + IN, L5_DOUBLE_HEIGHT.z[0]],
];
// Level E6's slab stops where the South Deck (Massing.tsx) is: the deck is
// the floor there, its top at the same height, and the two together showed as
// blotchy stripes across the deck (Collin 2026-12-05). The deck sits in the
// slab's southeast corner, so it is notched out of the outline.
const SLAB_E6: XZ[] = [
  ...SLAB_UP.slice(0, 5),
  [SOUTH_DECK.x[1], MAIN.z1 - IN],
  [SOUTH_DECK.x[1], SOUTH_DECK.z[0]],
  [MAIN.x0 + IN, SOUTH_DECK.z[0]],
];
// the slabs' outlines as boxes, Level 2 to E6 (holes left out): Massing.tsx
// cuts them out of the main core, so where a slab reaches into the lining its
// top is the only face there. The core's top used to sit at the slab's top
// under every window that starts at a floor, and the two flickered (coplanar
// faces; Collin 2026-12-09: "search for and repair coplanar issues")
export const mainSlabBoxes = (): Box3[] => {
  const x0 = MAIN.x0 + IN, x1 = MAIN.x1 - IN, z0 = MAIN.z0 + IN, z1 = MAIN.z1 - IN;
  const full = (y: Range): Box3[] => [{ x: [x0, x1], y, z: [z0, z1] }];
  const up = (y: Range): Box3[] => [
    { x: [x0, TX], y, z: [z0, z1] },
    { x: [TX, x1], y, z: [TZ, z1] },
  ];
  const at = (top: number): Range => [top - M.slab, top];
  return [
    ...full([L2_BOT, L2_TOP]),
    ...full(at(H.l3)),
    ...full(at(H.l4)),
    ...full(at(H.l5)),
    ...subtractAll(up(at(H.l55)), [{ x: [x0, L5_DOUBLE_HEIGHT.x[1]], y: at(H.l55), z: [L5_DOUBLE_HEIGHT.z[0], z1] }]),
    ...subtractAll(up(at(H.e6)), [{ x: [x0, SOUTH_DECK.x[1]], y: at(H.e6), z: [SOUTH_DECK.z[0], z1] }]),
  ];
};
const HOLE = M.cafeStairHole;
// Level 5's walls, column and shaft round 501 go on up through where the
// Level 5.5 slab would be, to meet Level 5.5's
const L5_UP: Up = { ...L5_DOUBLE_HEIGHT, by: M.slab };

const Slabs: React.FC = () => {
  const geos = useMemo(
    () => ({
      l1: prismGeo(SLAB, -M.floor, 0, [rect(HOLE.x, HOLE.z)]),
      l2: prismGeo(SLAB, L2_BOT, L2_TOP, M.l2Holes.map((h) => rect(h.x, h.z))),
      l3: prismGeo(SLAB, H.l3 - M.slab, H.l3, MAIN_L2.l3Holes.map((h) => rect(h.x, h.z))),
      l4: prismGeo(SLAB, H.l4 - M.slab, H.l4, MAIN_L3.l4Holes.map((h) => rect(h.x, h.z))),
      l5: prismGeo(SLAB, H.l5 - M.slab, H.l5, MAIN_L4.l5Holes.map((h) => rect(h.x, h.z))),
      l55: prismGeo(SLAB_L55, H.l55 - M.slab, H.l55, MAIN_L5.l55Holes.slice(1).map((h) => rect(h.x, h.z))),
      e6: prismGeo(SLAB_E6, H.e6 - M.slab, H.e6, MAIN_L55.e6Holes.map((h) => rect(h.x, h.z))),
    }),
    [],
  );
  return (
    <group>
      <Concrete geo={geos.l1} look="oldFloor" />
      <Concrete geo={geos.l2} look="oldFloor" />
      <Concrete geo={geos.l3} look="oldFloor" />
      <Concrete geo={geos.l4} look="oldFloor" />
      <Concrete geo={geos.l5} look="oldFloor" />
      <Concrete geo={geos.l55} look="oldFloor" />
      <Concrete geo={geos.e6} look="oldFloor" />
    </group>
  );
};

// where a level's walls, columns and shaft run on up through the slab over
// it (a double-height room), and by how much
type Up = { x: Range; z: Range; by: number } | undefined;
const hits = (up: Up, x: Range, z: Range) => !!up && x[1] > up.x[0] && x[0] < up.x[1] && z[1] > up.z[0] && z[0] < up.z[1];
const topAt = (ceil: number, up: Up, x: Range, z: Range) => (hits(up, x, z) ? ceil + up!.by : ceil);

// the old columns: squares with chamfered corners, floor to slab; one
// standing in an opening of the slab over it runs on up through where the
// slab would be (Collin 2026-12-08: the Level 5.5 "OPEN TO BELOW" column was
// cut short by a slab's depth there)
const CHAMFER = 0.25;
type Hole = { x: Range; z: Range };
const inHole = (holes: Hole[] | undefined, x: Range, z: Range) => {
  const mx = (x[0] + x[1]) / 2, mz = (z[0] + z[1]) / 2;
  return !!holes?.some((h) => h.x[0] < mx && mx < h.x[1] && h.z[0] < mz && mz < h.z[1]);
};
const Columns: React.FC<{ L: Level; ceil: number; up?: Up; holes?: Hole[] }> = ({ L, ceil, up, holes }) => {
  const geo = useMemo(() => {
    const geos = L.columns.map(({ x, z }) => {
      const c = CHAMFER;
      const poly: XZ[] = [
        [x[0] + c, z[0]],
        [x[1] - c, z[0]],
        [x[1], z[0] + c],
        [x[1], z[1] - c],
        [x[1] - c, z[1]],
        [x[0] + c, z[1]],
        [x[0], z[1] - c],
        [x[0], z[0] + c],
      ];
      return worldUV(prismGeo(poly, 0, inHole(holes, x, z) ? ceil + M.slab : topAt(ceil, up, x, z)));
    });
    return geos;
  }, [L, ceil, up, holes]);
  // the old cast concrete, as the columns outside (Collin 2026-12-08: "All
  // columns should be textured as concrete")
  const tex = sharedConcrete("precast");
  return (
    <group>
      {geo.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshLambertMaterial map={tex.map} bumpMap={tex.bump} bumpScale={1.5} />
        </mesh>
      ))}
    </group>
  );
};

// a wall whose end is flush with a column's far face (it runs right through
// the column) ends at the column's near face instead: its end face and the
// column's face were one plane and flickered (Level 3 between 4 and 5 / G;
// Collin 2026-12-09: "search for and repair coplanar issues"). Only where the
// wall's whole width meets the column's flat face, clear of the chamfers.
const trimAtColumns = (walls: MainWall[], cols: Level["columns"]): MainWall[] =>
  walls.map((w0) => {
    const w: MainWall = { ...w0, x: [...w0.x] as Range, z: [...w0.z] as Range };
    for (const c of cols)
      for (const ax of ["x", "z"] as const) {
        const cr = ax === "x" ? "z" : "x";
        if (w[cr][0] < c[cr][0] + CHAMFER - 0.001 || w[cr][1] > c[cr][1] - CHAMFER + 0.001) continue;
        const a = w[ax], ca = c[ax];
        if (Math.abs(a[0] - ca[0]) < 0.01 && a[1] > ca[1]) a[0] = ca[1];
        else if (Math.abs(a[1] - ca[1]) < 0.01 && a[0] < ca[0]) a[1] = ca[0];
      }
    return w;
  });
const Walls: React.FC<{ L: Level; ceil: number; up?: Up }> = ({ L: L0, ceil, up }) => {
  const L = { ...L0, walls: trimAtColumns(L0.walls, L0.columns) };
  const w = L.interiorWindow;
  return (
    <group>
      {L.walls.map((wall, i) =>
        wall.kind === "cmu" ? null : wall.kind === "concrete" ? (
          <ConcreteBox key={i} x={wall.x} y={[0, topAt(ceil, up, wall.x, wall.z)]} z={wall.z} />
        ) : (
          <BoxXYZ key={i} x={wall.x} y={[0, topAt(ceil, up, wall.x, wall.z)]} z={wall.z} color={C[wall.kind]} lineColor="none" />
        ),
      )}
      <CmuWalls walls={L.walls.filter((w) => w.kind === "cmu")} ceil={ceil} up={up} />
      {L.walls.filter((w) => w.kind === "stud").flatMap((w, i) => studBase(w).map((b, j) => (
        <BoxXYZ key={"b" + i + "-" + j} x={b.x} y={[0, STUD_WALL.base.h]} z={b.z} color={STUD_WALL.base.color} lineColor="none" />
      )))}
      {/* the interior window beside the stair room: sill, head, glass */}
      {w && (
        <>
          <BoxXYZ x={w.x} y={[0, w.y[0]]} z={w.z} color={C.masonry} lineColor="none" />
          <BoxXYZ x={w.x} y={[w.y[1], ceil]} z={w.z} color={C.masonry} lineColor="none" />
          <BoxXYZ x={w.x} y={w.y} z={[(w.z[0] + w.z[1]) / 2 - 0.02, (w.z[0] + w.z[1]) / 2 + 0.02]} color="#bcd3d6" lineColor="none" opacity={0.3} />
        </>
      )}
    </group>
  );
};

// CMU partitions: 3D block in running bond on both faces, each face's units
// half the wall deep, a mortar core between, and plain ends
const CmuWalls: React.FC<{ walls: MainWall[]; ceil: number; up?: Up }> = ({ walls, ceil, up }) => {
  const geo = useMemo(() => {
    if (!walls.length) return null;
    const boxes: Box[] = [];
    walls.forEach((w, i) => {
      const top = topAt(ceil, up, w.x, w.z);
      const alongX = w.x[1] - w.x[0] >= w.z[1] - w.z[0];
      const [a, b] = alongX ? w.z : w.x;
      const unit = { ...CMU_BLOCK, depth: Math.min(CMU_BLOCK.depth, (b - a) / 2 - 0.01) };
      for (const [face, out] of [[a, -1], [b, 1]] as const)
        boxes.push(
          ...tanBrickWallBoxes({
            plane: alongX ? "z" : "x",
            face,
            out,
            u: alongX ? w.x : w.z,
            y: [0, top],
            seed: 501 + i * 2 + (out > 0 ? 1 : 0),
            unit,
            bedDepth: (b - a) / 2,
          }),
        );
    });
    return boxesGeometry(boxes);
  }, [walls, ceil, up]);
  if (!geo) return null;
  return (
    <mesh geometry={geo}>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
};

// Grid 9 at Level 2 (GRID9_L2): the precast wall, the concrete partitions,
// the two columns into the wing and the platforms each side of door 202B
const Grid9Wall: React.FC = () => {
  const geos = useMemo(() => {
    const G = GRID9_L2;
    const P = G.platform;
    const box = (x: Range, y: Range, z: Range) =>
      worldUV(new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2));
    const wall: Range = [G.back - 0.02, G.face + 0.02];
    // (the precast wall itself: GRID9_PRECAST, one piece, Massing.tsx)
    const precast: THREE.BufferGeometry[] = [];
    const conc = [
      ...G.partitions.map((p) => box(wall, [G.y[0], G.y[1] - G.topBelow], p.z)),
      // (the two columns: the wing's standard, WingInterior.tsx)
      // over door 202B, from its frame's head (off the platform)
      box(wall, [H.l2 + P.h + WD_FLUSH_DOOR.height + WD_FLUSH_DOOR.head.F2, G.y[1] - G.topBelow], G.door202B),
      // under it, the platforms' height through the wall
      box(wall, [H.l2 - 0.05, H.l2 + P.h], G.door202B),
    ];
    // the platforms, from the slab up; the wing's steps up from the north
    const top = H.l2 + P.h;
    const rise = P.h / P.risers;
    const floor = [
      box(P.wing.x, [H.l2 - 0.05, top], P.wing.z),
      ...P.stair.map((p) => box(p.x, [H.l2 - 0.05, top], p.z)),
      ...Array.from({ length: P.risers - 1 }, (_, i) => {
        const run = (P.stairSteps.x[1] - P.stairSteps.x[0]) / P.risers;
        return box([P.stairSteps.x[0] + run * (i + 1), P.stairSteps.x[1]], [H.l2 - 0.05, H.l2 + rise * (i + 1)], P.stairSteps.z);
      }),
      ...Array.from({ length: P.risers - 1 }, (_, i) =>
        box(P.wing.x, [H.l2 - 0.05, H.l2 + rise * (i + 1)], [P.wing.stepsFrom + P.tread * (i + 1), P.wing.z[0]]),
      ),
    ];
    // (its guard: Stairwell 3's gray railing, Stair3Rail.tsx)
    return { precast, conc, floor };
  }, []);
  const pre = sharedConcrete("precast");
  const wall = sharedConcrete("interior");
  const old = sharedConcrete("oldFloor");
  return (
    <group name="Grid9Wall">
      {geos.precast.map((g, i) => (
        <mesh key={"p" + i} geometry={g}>
          <meshLambertMaterial map={pre.map} bumpMap={pre.bump} bumpScale={1.5} />
        </mesh>
      ))}
      {geos.conc.map((g, i) => (
        <mesh key={"c" + i} geometry={g}>
          <meshLambertMaterial map={wall.map} bumpMap={wall.bump} bumpScale={1.5} />
        </mesh>
      ))}
      {geos.floor.map((g, i) => (
        <mesh key={"f" + i} geometry={g}>
          <meshLambertMaterial map={old.map} bumpMap={old.bump} bumpScale={1.5} />
        </mesh>
      ))}
    </group>
  );
};

// the Stud Wall's 4" base on both long faces of a stud partition
const studBase = (w: MainWall): { x: Range; z: Range }[] => {
  const p = STUD_WALL.base.proud;
  return w.x[1] - w.x[0] >= w.z[1] - w.z[0]
    ? [{ x: w.x, z: [w.z[0] - p, w.z[0]] }, { x: w.x, z: [w.z[1], w.z[1] + p] }]
    : [{ x: [w.x[0] - p, w.x[0]], z: w.z }, { x: [w.x[1], w.x[1] + p], z: w.z }];
};

// a box given along / across a wall: u along it, e across it (from its plane)
const wallBox = (d: { along: "x" | "z"; plane: number }, u: Range, y: Range, e: Range) =>
  d.along === "x"
    ? { x: u, y, z: [d.plane + e[0], d.plane + e[1]] as Range }
    : { x: [d.plane + e[0], d.plane + e[1]] as Range, y, z: u };

const FRAME = 2 / 12; // the door frame's face
const LEAF_T = 1.75 / 12;
const Door: React.FC<{ d: MainDoor; leaf: boolean; ceil: number; up?: Up; wd?: boolean }> = ({ d, leaf, ceil: ceil0, up, wd }) => {
  const sched = wd && leaf ? MAIN_DOOR_SCHEDULE[d.tag] : undefined;
  if (sched) return <ScheduledDoor d={d} sched={sched} ceil={ceil0} up={up} />;
  if (d.sill) return <group position={[0, d.sill, 0]}><Door d={{ ...d, sill: undefined }} leaf={leaf} ceil={ceil0 - d.sill} up={up} /></group>;
  const [u0, u1] = d.span;
  const t = d.t / 2;
  const fp = wallBox(d, [u0, u1], [0, 1], [-t, t]);
  const ceil = topAt(ceil0, up, fp.x, fp.z);
  const head = leaf ? M.head : M.casedHead;
  const parts: { b: ReturnType<typeof wallBox>; color: string; key: string }[] = [];
  if (d.header !== false)
    parts.push({ key: "hdr", b: wallBox(d, [u0, u1], [head, ceil], [-t, t]), color: C[d.kind ?? "stud"] });
  // the frame (or the cased opening's trim): jambs and head
  parts.push({ key: "j0", b: wallBox(d, [u0, u0 + FRAME], [0, head], [-t - 0.02, t + 0.02]), color: C.frame });
  parts.push({ key: "j1", b: wallBox(d, [u1 - FRAME, u1], [0, head], [-t - 0.02, t + 0.02]), color: C.frame });
  parts.push({ key: "hd", b: wallBox(d, [u0, u1], [head - FRAME, head], [-t - 0.02, t + 0.02]), color: C.frame });
  if (leaf) parts.push({ key: "leaf", b: wallBox(d, [u0 + FRAME, u1 - FRAME], [0.05, head - FRAME], [-LEAF_T / 2, LEAF_T / 2]), color: C.door });
  return (
    <group>
      {parts.map((p) => (
        <BoxXYZ key={p.key} x={p.b.x} y={p.b.y} z={p.b.z} color={p.color} lineColor="none" />
      ))}
      {leaf && <Lever d={d} />}
    </group>
  );
};
// the wall's opening for an A910 door: 1" past the frame's opening each side,
// so the wall's ends sit inside the frame's jambs, which wrap round them
// (the asset library's rough opening: 2" wider than the door)
const roughOpening = (s: { d: MainDoor; w: number }): Range => {
  const [x0, x1] = wdDoorOpening({ ...s, frame: "F1", hinge: 0, swing: 1 });
  return [x0 - WD_FLUSH_DOOR.face / 2, x1 + WD_FLUSH_DOOR.face / 2];
};
// walls in line with a scheduled door are trimmed (or run on) to its rough
// opening (Collin 2026-12-08: "trim walls back to fit behind the face of the
// door jambs. HM Doors are designed to wrap around a stud wall")
// A wall across the door's line whose face is a jamb (it ends the opening)
// has the part within the door's wall split off first, so that part is
// trimmed too: its face was coplanar with the frame's jamb (Collin
// 2026-12-09: "coplanar issue at 104D")
// how near a wall's face must be to the door's wall face to count as in it
const JAMB_TOL = 0.05;
const splitAtJambs = (walls: MainWall[], doors: MainDoor[]): MainWall[] =>
  doors.reduce((ws, d) => {
    if (!MAIN_DOOR_SCHEDULE[d.tag]) return ws;
    const t = d.t / 2;
    return ws.flatMap((w) => {
      const across = d.along === "x" ? w.z : w.x;
      const along = d.along === "x" ? w.x : w.z;
      // any wall reaching into the door's wall, also one ending flush with
      // its face or just short of it (104D's other side and the doors at x 98
      // and 69.8: Collin 2026-12-09, "search for and repair coplanar issues")
      const b0 = d.plane - t, b1 = d.plane + t;
      if (!(across[0] < b1 - JAMB_TOL && b0 + JAMB_TOL < across[1])) return [w];
      if (across[0] >= b0 - JAMB_TOL && across[1] <= b1 + JAMB_TOL) return [w];
      if (!d.span.some((e) => Math.abs(along[0] - e) < 0.05 || Math.abs(along[1] - e) < 0.05)) return [w];
      const cuts: Range[] = [[across[0], b0], [Math.max(across[0], b0), Math.min(across[1], b1)], [b1, across[1]]];
      return cuts.filter((c) => c[1] - c[0] > 0.01).map((c) => (d.along === "x" ? { ...w, z: c } : { ...w, x: c }));
    });
  }, walls);
const fitWallsToDoors = (walls0: MainWall[], doors: MainDoor[]): MainWall[] =>
  splitAtJambs(walls0, doors).map((w) => {
    const out: MainWall = { ...w, x: [...w.x] as Range, z: [...w.z] as Range };
    for (const d of doors) {
      const sch = MAIN_DOOR_SCHEDULE[d.tag];
      if (!sch) continue;
      const across = d.along === "x" ? out.z : out.x;
      const along = d.along === "x" ? out.x : out.z;
      // the door's own wall: it runs through the door's centreline, about its thickness
      const inBand = across[0] >= d.plane - d.t / 2 - JAMB_TOL && across[1] <= d.plane + d.t / 2 + JAMB_TOL;
      if (!((across[0] < d.plane && d.plane < across[1]) || inBand) || across[1] - across[0] > d.t + 0.3) continue;
      const r = roughOpening({ d, w: sch.w });
      const mid = (d.span[0] + d.span[1]) / 2;
      if (along[1] <= mid && along[1] > d.span[0] - 0.7) along[1] = r[0];
      else if (along[0] >= mid && along[0] < d.span[1] + 0.7) along[0] = r[1];
    }
    return out;
  });
// an A910 door (MAIN_DOOR_SCHEDULE): the asset library's WD Flush Door (or HM
// Narrow Lite Door), the wall
// closed over it from the frame's head to the ceiling
const ScheduledDoor: React.FC<{ d: MainDoor; sched: (typeof MAIN_DOOR_SCHEDULE)[string]; ceil: number; up?: Up }> = ({ d, sched, ceil: ceil0, up }) => {
  const s = useMemo(() => ({ d, w: sched.w, frame: sched.frame, hinge: sched.hinge, swing: sched.swing, type: sched.type ?? "F" }), [d, sched]);
  const t = d.t / 2;
  const fp = wallBox(d, d.span, [0, 1], [-t, t]);
  const ceil = topAt(ceil0, up, fp.x, fp.z);
  const hdr = wallBox(d, roughOpening(s), [WD_FLUSH_DOOR.height + WD_FLUSH_DOOR.head[sched.frame], ceil], [-t, t]);
  return (
    <group>
      {d.header !== false && <BoxXYZ x={hdr.x} y={hdr.y} z={hdr.z} color={C[d.kind ?? "stud"]} lineColor="none" />}
      <group position={[0, d.sill ?? 0, 0]}>
        <WdFlushDoor {...s} />
      </group>
    </group>
  );
};
// a lever handle on both faces, near the latch side
const Lever: React.FC<{ d: MainDoor }> = ({ d }) => {
  const u = d.span[1] - FRAME - 0.3;
  return (
    <group>
      {[1, -1].map((s) => {
        const b = wallBox(d, [u - 0.35, u], [3.4, 3.5], s > 0 ? [LEAF_T / 2, LEAF_T / 2 + 0.2] : [-LEAF_T / 2 - 0.2, -LEAF_T / 2]);
        return <BoxXYZ key={s} x={b.x} y={b.y} z={b.z} color={C.steel} lineColor="none" />;
      })}
    </group>
  );
};

// the two elevators: one solid block, each shaft's door on its face
const Elevators: React.FC<{ L: Level; ceil: number }> = ({ L, ceil }) => {
  const E = L.elevators;
  return (
    <group>
      <BoxXYZ x={E.x} y={[0, ceil]} z={E.z} color={C.concrete} lineColor="none" />
      {E.doors.map((d) => {
        const [u0, u1] = d.span;
        const o = d.out;
        const e = (a: number, b: number): Range => (o > 0 ? [a, b] : [-b, -a]);
        const mid = (u0 + u1) / 2;
        const parts = [
          { k: "f0", b: wallBox(d, [u0 - 0.35, u0], [0, 7.85], e(0, 0.12)), c: C.steel },
          { k: "f1", b: wallBox(d, [u1, u1 + 0.35], [0, 7.85], e(0, 0.12)), c: C.steel },
          { k: "fh", b: wallBox(d, [u0 - 0.35, u1 + 0.35], [7.5, 7.85], e(0, 0.12)), c: C.steel },
          { k: "l0", b: wallBox(d, [u0, mid - 0.01], [0, 7.5], e(0, 0.05)), c: C.steel },
          { k: "l1", b: wallBox(d, [mid + 0.01, u1], [0, 7.5], e(0, 0.05)), c: C.steel },
          { k: "gap", b: wallBox(d, [mid - 0.01, mid + 0.01], [0, 7.5], e(0, 0.03)), c: "#3a3c3f" },
        ];
        return (
          <group key={d.tag}>
            {parts.map((p) => (
              <BoxXYZ key={p.k} x={p.b.x} y={p.b.y} z={p.b.z} color={p.c} lineColor="none" />
            ))}
          </group>
        );
      })}
    </group>
  );
};

// a box of the interior's cast concrete (CONCRETE_LOOKS.interior), its
// texture continuous across pieces in one plane
const ConcreteBox: React.FC<{ x: Range; y: Range; z: Range }> = ({ x, y, z }) => {
  const geo = useMemo(
    () => worldUV(new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2)),
    [x, y, z],
  );
  const t = sharedConcrete("interior");
  return (
    <mesh geometry={geo}>
      <meshLambertMaterial map={t.map} bumpMap={t.bump} bumpScale={1.5} />
    </mesh>
  );
};

// a straight flight of concrete steps, with a steel rail on the open side(s)
const STEP_T = 0.5; // the steps' depth under each tread
const Flight: React.FC<{ f: MainFlight }> = ({ f }) => {
  const n = Math.max(1, Math.round(Math.abs(f.y[1] - f.y[0]) / M.riser));
  const rise = (f.y[1] - f.y[0]) / n;
  const run = (f.to - f.from) / n;
  const steps = Array.from({ length: n }, (_, i) => {
    const a = f.from + run * i;
    const b = a + run;
    const top = rise > 0 ? f.y[0] + rise * (i + 1) : f.y[0] + rise * (i + 1);
    const u: Range = [Math.min(a, b), Math.max(a, b)];
    return { u, y: [top - Math.abs(rise) - STEP_T, top] as Range };
  });
  return (
    <group>
      {steps.map((s, i) => (
        <ConcreteBox key={i} x={s.u} y={s.y} z={f.side} />
      ))}
    </group>
  );
};

// a sloped steel guard over a flight's edge, 3'-0" over the nosings
const Rail: React.FC<{ f: MainFlight; z: number }> = ({ f, z }) => {
  const dx = f.to - f.from;
  const dy = f.y[1] - f.y[0];
  const len = Math.hypot(dx, dy);
  const ang = Math.atan2(dx < 0 ? -dy : dy, Math.abs(dx)); // keep local +y up
  return (
    <group position={[(f.from + f.to) / 2, (f.y[0] + f.y[1]) / 2, z]} rotation={[0, 0, ang]}>
      {/* the top rail and a solid steel guard panel under it */}
      <mesh position={[0, 3, 0]}>
        <boxGeometry args={[len, 0.12, 0.12]} />
        <meshLambertMaterial color={C.frame} />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <boxGeometry args={[len, 2.6, 0.04]} />
        <meshLambertMaterial color={C.frame} transparent opacity={0.55} />
      </mesh>
    </group>
  );
};

const Stairs: React.FC<{ L: Level }> = ({ L }) => (
  <group>
    {L.stairs.map((f, i) => (
      <Flight key={i} f={f} />
    ))}
    {L.landings.map((l, i) => (
      <ConcreteBox key={"l" + i} x={l.x} y={[l.y - STEP_T - M.riser, l.y]} z={l.z} />
    ))}
    {/* the guards between the switchbacks' flights */}
    {L.stairs.map((f, i) =>
      f.rail === undefined ? null : f.railColor ? (
        <TubeGuard key={"r" + i} base={[[f.from, f.y[0], f.side[f.rail]], [f.to, f.y[1], f.side[f.rail]]]} color={f.railColor} />
      ) : (
        <Rail key={"r" + i} f={f} z={f.side[f.rail]} />
      ),
    )}
  </group>
);

// the cafe's stair down: the well's walls to the Lower Level, a floor there,
// and half walls (guards) around the opening on its long sides and low end
const CafeStairWell: React.FC = () => {
  const { x, z, pit, guard, guardT: t } = HOLE;
  // the walls stop under the Level 1 slab, which laps over them: their tops
  // and the slab's top were one plane and flickered (Collin 2026-12-09:
  // "search for and repair coplanar issues")
  const y: Range = [pit - 0.5, -M.floor];
  return (
    <group>
      <BoxXYZ x={[x[0] - t, x[1] + t]} y={y} z={[z[0] - t, z[0]]} color={C.pit} lineColor="none" />
      <BoxXYZ x={[x[0] - t, x[1] + t]} y={y} z={[z[1], z[1] + t]} color={C.pit} lineColor="none" />
      <BoxXYZ x={[x[0] - t, x[0]]} y={y} z={z} color={C.pit} lineColor="none" />
      <BoxXYZ x={[x[1], x[1] + t]} y={y} z={z} color={C.pit} lineColor="none" />
      <BoxXYZ x={x} y={[pit - 0.5, pit]} z={z} color={C.pit} lineColor="none" />
      {/* guards */}
      <BoxXYZ x={[x[0], x[1] + t]} y={[0, guard]} z={[z[0] - t, z[0]]} color={C.stud} lineColor="none" />
      <BoxXYZ x={[x[0], x[1] + t]} y={[0, guard]} z={[z[1], z[1] + t]} color={C.stud} lineColor="none" />
      <BoxXYZ x={[x[1], x[1] + t]} y={[0, guard]} z={z} color={C.stud} lineColor="none" />
    </group>
  );
};

// the cafe's shaft: four walls, floor to slab
const Shaft: React.FC<{ ceil: number; up?: Up }> = ({ ceil, up }) => {
  const { x, z, t } = M.shaft;
  const y: Range = [0, topAt(ceil, up, x, z)];
  return (
    <group>
      <BoxXYZ x={x} y={y} z={[z[0], z[0] + t]} color={C.stud} lineColor="none" />
      <BoxXYZ x={x} y={y} z={[z[1] - t, z[1]]} color={C.stud} lineColor="none" />
      <BoxXYZ x={[x[0], x[0] + t]} y={y} z={[z[0] + t, z[1] - t]} color={C.stud} lineColor="none" />
      <BoxXYZ x={[x[1] - t, x[1]]} y={y} z={[z[0] + t, z[1] - t]} color={C.stud} lineColor="none" />
    </group>
  );
};

// ---- plumbing fixtures, built facing local +z with their back on the wall
const Mat: React.FC<{ c: string }> = ({ c }) => <meshLambertMaterial color={c} />;
const AtWall: React.FC<{ f: MainFixture; children: React.ReactNode }> = ({ f, children }) => (
  <group position={[f.at[0], 0, f.at[1]]} rotation={[0, Math.atan2(-f.back[0], -f.back[1]), 0]}>
    {children}
  </group>
);
const Toilet: React.FC<{ f: MainFixture }> = ({ f }) => (
  <AtWall f={f}>
    {/* tank */}
    <mesh position={[0, 2.25, 0.35]}>
      <boxGeometry args={[1.6, 1.2, 0.65]} />
      <Mat c={C.porcelain} />
    </mesh>
    {/* bowl: an oval pedestal and rim */}
    <mesh position={[0, 0.65, 1.35]} scale={[1, 1, 1.35]}>
      <cylinderGeometry args={[0.6, 0.45, 1.3, 24]} />
      <Mat c={C.porcelain} />
    </mesh>
    <mesh position={[0, 0.65, 0.85]}>
      <boxGeometry args={[0.8, 1.3, 0.5]} />
      <Mat c={C.porcelain} />
    </mesh>
    {/* seat */}
    <mesh position={[0, 1.33, 1.4]} scale={[1, 1, 1.35]}>
      <cylinderGeometry args={[0.62, 0.62, 0.06, 24]} />
      <Mat c="#e9e8e3" />
    </mesh>
  </AtWall>
);
const Lav: React.FC<{ f: MainFixture }> = ({ f }) => (
  <AtWall f={f}>
    <mesh position={[0, 2.6, 0.8]}>
      <boxGeometry args={[1.8, 0.5, 1.6]} />
      <Mat c={C.porcelain} />
    </mesh>
    {/* the basin, sunk in its top */}
    <mesh position={[0, 2.86, 0.9]} scale={[1, 1, 0.8]}>
      <cylinderGeometry args={[0.6, 0.6, 0.02, 24]} />
      <Mat c="#cfd3d6" />
    </mesh>
    {/* faucet */}
    <mesh position={[0, 3.05, 0.3]}>
      <boxGeometry args={[0.12, 0.4, 0.12]} />
      <Mat c={C.steel} />
    </mesh>
    {/* mirror over it */}
    <mesh position={[0, 5, 0.03]}>
      <boxGeometry args={[1.8, 3, 0.04]} />
      <meshLambertMaterial color="#c9d4da" />
    </mesh>
  </AtWall>
);
const Urinal: React.FC<{ f: MainFixture }> = ({ f }) => (
  <AtWall f={f}>
    <mesh position={[0, 2.3, 0.5]}>
      <boxGeometry args={[1.25, 2, 1]} />
      <Mat c={C.porcelain} />
    </mesh>
  </AtWall>
);
const Fountain: React.FC<{ f: MainFixture & { top: number } }> = ({ f }) => (
  <AtWall f={f}>
    <mesh position={[0, f.top - 0.3, 0.75]}>
      <boxGeometry args={[1.3, 0.6, 1.5]} />
      <Mat c={C.steel} />
    </mesh>
  </AtWall>
);

const Fixtures: React.FC<{ L: Level }> = ({ L }) => (
  <group>
    {L.toilets.map((f, i) => (
      <Toilet key={"t" + i} f={f} />
    ))}
    {L.lavs.map((f, i) => (
      <Lav key={"l" + i} f={f} />
    ))}
    {L.urinals.map((f, i) => (
      <Urinal key={"u" + i} f={f} />
    ))}
    {L.screens.map((s, i) => (
      <BoxXYZ key={"s" + i} x={[s.x - 0.04, s.x + 0.04]} y={[1, 5]} z={s.z} color={C.partition} lineColor="none" />
    ))}
    {L.fountains.map((f, i) => (
      <Fountain key={"f" + i} f={f} />
    ))}
  </group>
);

// a ramp rising along +x (its top sloped, its sides and low end flush), and
// the half-wall guards round floor openings
const GUARD_H = 3.5;
const Ramp: React.FC<{ r: { x: Range; z: Range; rise: number } }> = ({ r }) => {
  const geo = useMemo(() => {
    const g = new THREE.BoxGeometry(r.x[1] - r.x[0], 1, r.z[1] - r.z[0]);
    const p = g.attributes.position;
    const len = r.x[1] - r.x[0];
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i) + len / 2; // 0 at the low end
      p.setY(i, p.getY(i) > 0 ? Math.max(0.01, (r.rise * lx) / len) : 0);
    }
    g.computeVertexNormals();
    return g.translate(r.x[0] + len / 2, 0, (r.z[0] + r.z[1]) / 2);
  }, [r]);
  return (
    <mesh geometry={geo}>
      <meshLambertMaterial color={C.concrete} />
    </mesh>
  );
};
const Extras: React.FC<{ L: Level }> = ({ L }) => (
  <group>
    {L.guards?.map((g, i) => (
      <BoxXYZ key={"g" + i} x={g.x} y={[0, GUARD_H]} z={g.z} color={C.stud} lineColor="none" />
    ))}
    {L.ramps?.map((r, i) => (
      <Ramp key={"r" + i} r={r} />
    ))}
    {L.platforms?.map((p, i) => (
      <BoxXYZ key={"p" + i} x={p.x} y={[0, p.y]} z={p.z} color={C.concrete} lineColor="none" />
    ))}
  </group>
);

// one level's rooms, in its own y (0 = its floor, ceil = the slab over it)
// holes: the openings in the slab over the level
const LevelInside: React.FC<{ L: Level; ceil: number; up?: Up; wd?: boolean; holes?: Hole[] }> = ({ L, ceil, up, wd, holes }) => (
  <group>
    <Columns L={L} ceil={ceil} up={up} holes={holes} />
    <Walls L={wd ? { ...L, walls: fitWallsToDoors(L.walls, L.doors) } : L} ceil={ceil} up={up} />
    {L.doors.map((d) => (
      <Door key={"d" + d.tag} d={d} leaf ceil={ceil} up={up} wd={wd} />
    ))}
    {L.cased.map((d) => (
      <Door key={"c" + d.tag} d={d} leaf={false} ceil={ceil} up={up} />
    ))}
    <Elevators L={L} ceil={ceil} />
    <Stairs L={L} />
    <Shaft ceil={ceil} up={up} />
    <Fixtures L={L} />
    <Extras L={L} />
  </group>
);

export const MainInterior: React.FC = () => (
  <group name="MainInterior">
    <Slabs />
    <LevelInside L={M} ceil={L2_BOT} wd holes={M.l2Holes} />
    <MainExposedBrick />
    <Grid9Wall />
    <ConcreteBrickWalls />
    <Stair3Rail />
    <CafeStairWell />
    <group position={[0, H.l2, 0]}>
      <LevelInside L={MAIN_L2} ceil={H.l3 - H.l2 - M.slab} wd holes={MAIN_L2.l3Holes} />
    </group>
    <group position={[0, H.l3, 0]}>
      <LevelInside L={MAIN_L3} ceil={H.l4 - H.l3 - M.slab} wd holes={MAIN_L3.l4Holes} />
    </group>
    <group position={[0, H.l4, 0]}>
      <LevelInside L={MAIN_L4} ceil={H.l5 - H.l4 - M.slab} wd holes={MAIN_L4.l5Holes} />
    </group>
    <group position={[0, H.l5, 0]}>
      <LevelInside L={MAIN_L5} ceil={H.l55 - H.l5 - M.slab} up={L5_UP} wd holes={MAIN_L5.l55Holes.slice(1)} />
    </group>
    <group position={[0, H.l55, 0]}>
      <LevelInside L={MAIN_L55} ceil={H.e6 - H.l55 - M.slab} wd holes={MAIN_L55.e6Holes} />
    </group>
    <group position={[0, H.e6, 0]}>
      <LevelInside L={MAIN_E6} ceil={MAIN_BUILT_TO - H.e6} wd />
    </group>
  </group>
);
