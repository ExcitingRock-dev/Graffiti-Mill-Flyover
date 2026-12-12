import { useMemo } from "react";
import * as THREE from "three";
import {
  GX,
  GZ,
  H,
  LIGHT_WELL,
  LIGHT_WELL_POLY,
  OBE_3000XT,
  TREE_BOX,
  TREE_BOX_CL,
  TREE_BOX_CL_POLY,
  TREE_BOX_SIDE_OPEN,
  TREE_BOX_SILL as TS,
  WINDOW_COLORS,
  WING_INTERIOR as WI,
  WING_POLY,
  WING_ROOF,
  type XZ,
  GRID9_L2,
  GRID9_PRECAST,
  GRID9_COLUMNS,
  WING_WEST,
} from "./plan";
import { BoxXYZ } from "./Massing";
import { TW_INNER } from "./wingWalls";
import { concreteBumpTexture, concreteTexture, sharedConcrete, type ConcreteLook } from "./concrete";
import { worldUV } from "./uv";
import { TreeBoxBirch, TreeBoxGrass, TreeBoxShrubs, soilMaterial } from "./TreeBoxPlants";

// The wing's inside, Levels 1 and 2 (WING_INTERIOR, TREE_BOX in plan.ts;
// Collin 2026-11-29), in place of the old solid core: the floors and slabs,
// the old columns, the linings of the walls that have no 3D brick (the brick
// walls line themselves, BrickFacades.tsx), Level 1's walled-off rooms, and
// the Tree Box: its basin, soil, the walls over its storefront, the drain and
// the tree.

type Range = [number, number];
const L2_TOP = H.l2;
const L2_BOT = H.l2 - WI.slab;
// the roof deck (Massing.tsx) is 0.3 thick over the Level 3 slab
const L3_TOP = WING_ROOF.y - 0.3;
const L3_BOT = L3_TOP - WI.slab;

// a polygon with each edge moved in by its inset (negative: out)
const insetPoly = (P: XZ[], inset: number[]): XZ[] => {
  const n = P.length;
  const cx = P.reduce((s, p) => s + p[0], 0) / n;
  const cz = P.reduce((s, p) => s + p[1], 0) / n;
  const lines = P.map((a, i) => {
    const b = P[(i + 1) % n];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let nx = -(b[1] - a[1]) / l;
    let nz = (b[0] - a[0]) / l;
    if ((cx - a[0]) * nx + (cz - a[1]) * nz < 0) [nx, nz] = [-nx, -nz];
    return { o: [a[0] + nx * inset[i], a[1] + nz * inset[i]] as XZ, d: [b[0] - a[0], b[1] - a[1]] as XZ };
  });
  return P.map((_, i) => {
    const A = lines[(i + n - 1) % n];
    const B = lines[i];
    const den = A.d[0] * B.d[1] - A.d[1] * B.d[0];
    const t = ((B.o[0] - A.o[0]) * B.d[1] - (B.o[1] - A.o[1]) * B.d[0]) / den;
    return [A.o[0] + A.d[0] * t, A.o[1] + A.d[1] * t] as XZ;
  });
};

// a plan shape extruded from y0 to y1; its top and bottom UVs in feet
// (a hole is wound against the outline, so its edges face into the opening:
// three.js only fixes that when it has to turn the outline round itself, and
// the slab openings' edges faced into the slab, unseen from the opening;
// Collin 2026-12-08: "the mezz slab is hollow")
export const prismGeo = (poly: XZ[], y0: number, y1: number, holes: XZ[][] = []) => {
  const outer = poly.map(([x, z]) => new THREE.Vector2(x, -z));
  const s = new THREE.Shape(outer);
  const cw = THREE.ShapeUtils.isClockWise(outer);
  for (const h of holes) {
    const pts = h.map(([x, z]) => new THREE.Vector2(x, -z));
    if (THREE.ShapeUtils.isClockWise(pts) === cw) pts.reverse();
    s.holes.push(new THREE.Path(pts));
  }
  return new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, y0, 0);
};

export const Concrete: React.FC<{ geo: THREE.BufferGeometry; look: ConcreteLook }> = ({ geo, look }) => {
  const [map, bump] = useMemo(() => [concreteTexture(look), concreteBumpTexture(look)], [look]);
  return (
    <mesh geometry={geo}>
      <meshLambertMaterial map={map} bumpMap={bump} bumpScale={1.5} />
    </mesh>
  );
};

// the slabs run to the 2 Wythe Wall's inner face (Collin 2026-12-05: the
// whole wing is two wythes), and into the main block's lining. WING_POLY's
// edges: west, north, east, grid 10 return, grid B (grids 9-10), main block.
// how far the slabs run into the main block lining (Linings)
const SLAB_INTO_LINING = 0.4;
const SLAB_POLY = insetPoly(WING_POLY, [TW_INNER, TW_INNER, TW_INNER, TW_INNER, TW_INNER, SLAB_INTO_LINING]);

const Slabs: React.FC = () => {
  const geos = useMemo(
    () => ({
      l1: prismGeo(SLAB_POLY, -WI.floor, 0),
      l2: prismGeo(SLAB_POLY, L2_BOT, L2_TOP),
      l3: prismGeo(SLAB_POLY, L3_BOT, L3_TOP, [LIGHT_WELL_POLY]),
    }),
    [],
  );
  return (
    <group>
      <Concrete geo={geos.l1} look="oldFloor" />
      <Concrete geo={geos.l2} look="oldFloor" />
      <Concrete geo={geos.l3} look="oldFloor" />
    </group>
  );
};

// the Tree Box's corner columns: square at Level 2, their inner corners on the
// well's back corners; Level 1's round ones under them on the same centers
const CS = WI.corner;
const CORNERS: { x: Range; z: Range }[] = [
  { x: [LIGHT_WELL.x[0] - CS, LIGHT_WELL.x[0]], z: [LIGHT_WELL.z0 - CS, LIGHT_WELL.z0] },
  { x: [LIGHT_WELL.x[1], LIGHT_WELL.x[1] + CS], z: [LIGHT_WELL.z0 - CS, LIGHT_WELL.z0] },
];
const COLUMNS: XZ[] = [
  ...WI.rows.flatMap((z) => WI.colsX.map((x) => [x, z] as XZ)),
  ...CORNERS.map((c) => [(c.x[0] + c.x[1]) / 2, (c.z[0] + c.z[1]) / 2] as XZ),
];

// world-placed pieces with world UVs, so the concrete runs on at its true scale
const cyl = (rTop: number, rBot: number, h: number, x: number, y: number, z: number) =>
  worldUV(new THREE.CylinderGeometry(rTop, rBot, h, 32).translate(x, y, z));
const box = (w: number, h: number, d: number, x: number, y: number, z: number) =>
  worldUV(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
// the old columns wear the same cast concrete as outside (Collin 2026-12-08)
const Columns: React.FC = () => {
  const mat = useMemo(() => {
    const t = sharedConcrete("precast");
    return new THREE.MeshLambertMaterial({ map: t.map, bumpMap: t.bump, bumpScale: 1.5 });
  }, []);
  const A = WI.l1;
  const B = WI.l2;
  const dropBot = L2_BOT - A.dropT;
  const capBot1 = dropBot - A.capH;
  const capBot2 = L3_BOT - B.capH;
  const geos = useMemo(
    () => [
      // Level 1: shaft, flared capital, square drop panel
      ...COLUMNS.flatMap(([x, z]) => [
        cyl(A.r, A.r, capBot1, x, capBot1 / 2, z),
        cyl(A.capR, A.r, A.capH, x, capBot1 + A.capH / 2, z),
        box(A.drop, A.dropT, A.drop, x, dropBot + A.dropT / 2, z),
      ]),
      // Level 2: round with a capital, square at the Tree Box
      ...COLUMNS.slice(0, -CORNERS.length).flatMap(([x, z]) => [
        cyl(B.r, B.r, capBot2 - L2_TOP, x, (L2_TOP + capBot2) / 2, z),
        cyl(B.capR, B.r, B.capH, x, capBot2 + B.capH / 2, z),
      ]),
      ...CORNERS.map((c) =>
        box(c.x[1] - c.x[0], L3_BOT - L2_TOP, c.z[1] - c.z[0], (c.x[0] + c.x[1]) / 2, (L2_TOP + L3_BOT) / 2, (c.z[0] + c.z[1]) / 2),
      ),
    ],
    [A, B, capBot1, capBot2, dropBot],
  );
  return (
    <group>
      {geos.map((g, i) => (
        <mesh key={i} material={mat} geometry={g} />
      ))}
    </group>
  );
};

// the main block's side, lined full height (its outside face where the old
// core's was), between the west wall's and grid B's 2 Wythe Wall inner faces;
// and Level 1's rooms between grids 9 and 10, to grid B's inner face
// a run less the pieces taken out of it
const gaps = (run: [number, number], taken: [number, number][]) => {
  const out: [number, number][] = [];
  let at = run[0];
  for (const t of [...taken].sort((a, b) => a[0] - b[0])) {
    if (t[1] <= at || t[0] >= run[1]) continue;
    if (t[0] > at) out.push([at, t[0]]);
    at = t[1];
  }
  if (at < run[1]) out.push([at, run[1]]);
  return out;
};
// grid 9's old wall left between the precast, the partitions and the columns
const GRID9_OLD: [number, number][] = (() => {
  const G = GRID9_L2;
  const taken = [G.precast.z, ...G.partitions.map((p) => p.z), G.door202B, G.inPier].sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  let at = WING_WEST.z9;
  for (const t of taken) {
    if (t[0] > at + 0.01) out.push([at, t[0]]);
    at = Math.max(at, t[1]);
  }
  return out.filter((r) => r[1] <= GZ.B);
})();
const Linings: React.FC = () => {
  const c = WI.wall;
  const top = L3_TOP;
  const zB = GZ.B - TW_INNER; // grid B's inner wythe face
  return (
    <group>
      {/* against the main block */}
      {/* (Level 2 up: grid 9's own walls, GRID9_L2 in MainInterior.tsx, face
          the wing at the grid line; the old wall shows flush between them) */}
      {/* (Level 1: the grid 9 precast wall shows bare to the ground, GRID9_PRECAST) */}
      {/* (and stops at the main skeleton's two grid 9 columns, GRID9_COLUMNS) */}
      {/* the slabs reach SLAB_INTO_LINING into it: there the lining runs only
          floor to ceiling, so the slabs' tops and undersides are the only
          faces (they were one plane with the lining's and flickered; Collin
          2026-12-09: "search for and repair coplanar issues") */}
      {gaps([GRID9_PRECAST.lowEnd, zB], GRID9_COLUMNS).map((z, i) => (
        <group key={"l1" + i}>
          <BoxXYZ x={[GX.g9, GX.g9 + SLAB_INTO_LINING]} y={[-WI.floor, GRID9_L2.y[0]]} z={z} color={c} lineColor="none" />
          <BoxXYZ x={[GX.g9 + SLAB_INTO_LINING, GX.g9 + 0.85]} y={[0, L2_BOT]} z={z} color={c} lineColor="none" />
        </group>
      ))}
      {GRID9_OLD.map((z, i) => (
        <BoxXYZ key={i} x={[GX.g9 - 0.3, GX.g9 + 0.02]} y={[GRID9_L2.y[0], top]} z={z} color={c} lineColor="none" />
      ))}
      {/* Level 1's rooms */}
      <BoxXYZ x={[GX.g9 + 0.4, WI.rooms.x[1]]} y={[0, L2_BOT]} z={[WI.rooms.z[0], zB]} color={c} lineColor="none" />
    </group>
  );
};

// ---- the Tree Box
const IN = 1 / 12;
const SILL = H.l2 + TREE_BOX.wallH; // the concrete's top
const T = TREE_BOX.wallT;
// the storefront's head: the frame, its head receptor and sealant joint
const HEAD = H.l2 + TREE_BOX.frameAt + TREE_BOX.storefrontH + (OBE_3000XT.headRec + OBE_3000XT.joint) * IN;
// TREE_BOX_CL_POLY's edges: back (grid B side, W32), grid 12 side (W34), the
// shell wall, grid 11 side (W33). The walls are centered on the corner
// columns' centerlines on the glazed sides (Collin 2026-11-29) and stand
// inside the shell wall on the open one.
const BASIN_OUT = insetPoly(TREE_BOX_CL_POLY, [-T / 2, -T / 2, 0, -T / 2]);
const BASIN_IN = insetPoly(TREE_BOX_CL_POLY, [T / 2, T / 2, T, T / 2]);
// the soil runs to the tub liner on the glazed sides (3/A639)
const LINER_IN = TS.liner[1] * IN;
const SOIL_POLY = insetPoly(TREE_BOX_CL_POLY, [LINER_IN, LINER_IN, T, LINER_IN]);
const SOIL_TOP = SILL - TREE_BOX.soilDown;
// over the storefront, the walls up to the Level 3 slab: a U, 12" on the
// centerlines of the glazed sides (the shell wall's beam closes the open side)
const HEADER_U: XZ[] = (() => {
  const o = insetPoly(TREE_BOX_CL_POLY, [-T / 2, -T / 2, 0, -T / 2]);
  const i = insetPoly(TREE_BOX_CL_POLY, [T / 2, T / 2, 0, T / 2]);
  return [o[3], o[0], o[1], o[2], i[2], i[1], i[0], i[3]];
})();

// The glazed sides' sill (3/A639), as cross sections (e across the wall from
// its centerline, + toward the soil; y up) run along each side between the
// corner columns' faces and the shell wall.
type Side = { along: "x" | "z"; at: number; n: 1 | -1; t: Range };
const CS2 = WI.corner / 2;
const SIDES: Side[] = [
  { along: "x", at: TREE_BOX_CL.z, n: 1, t: [TREE_BOX_CL.x[0] + CS2, TREE_BOX_CL.x[1] - CS2] },
  // the sides stop at the wing east piers (TREE_BOX_SIDE_OPEN)
  { along: "z", at: TREE_BOX_CL.x[0], n: 1, t: [TREE_BOX_CL.z + CS2, TREE_BOX_SIDE_OPEN.LS[1]] },
  { along: "z", at: TREE_BOX_CL.x[1], n: -1, t: [TREE_BOX_CL.z + CS2, TREE_BOX_SIDE_OPEN.LN[1]] },
];
// a section (inches, y from the concrete's top) swept along a side
const sweep = (side: Side, pts: [number, number][]) => {
  const shape = new THREE.Shape(pts.map(([e, y]) => new THREE.Vector2(e * IN, SILL + y * IN)));
  const [t0, t1] = side.t;
  const g = new THREE.ExtrudeGeometry(shape, { depth: t1 - t0, bevelEnabled: false });
  // local (e, y, t) -> world, keeping the faces' winding (a positive determinant)
  const m = new THREE.Matrix4();
  const n = side.n;
  if (side.along === "x") {
    const s = -n;
    m.set(0, 0, s, s > 0 ? t0 : t1, 0, 1, 0, 0, n, 0, 0, side.at, 0, 0, 0, 1);
  } else {
    const s = n;
    m.set(n, 0, 0, side.at, 0, 1, 0, 0, 0, 0, s, s > 0 ? t0 : t1, 0, 0, 0, 1);
  }
  return g.applyMatrix4(m);
};
const rect = (e0: number, e1: number, y0: number, y1: number): [number, number][] => [
  [e0, y0],
  [e1, y0],
  [e1, y1],
  [e0, y1],
];
const mergeAll = (geos: THREE.BufferGeometry[]) => {
  // the sweeps are all non-indexed ExtrudeGeometry: concatenate them
  const pos: number[] = [];
  const nor: number[] = [];
  for (const g of geos) {
    pos.push(...(g.getAttribute("position").array as Float32Array));
    nor.push(...(g.getAttribute("normal").array as Float32Array));
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return out;
};

const TreeBoxSill: React.FC = () => {
  const geos = useMemo(() => {
    const half = 6; // the wall's half thickness (in)
    const fd = 2.25; // the frame's half depth (4-1/2")
    const rec = OBE_3000XT.recT + 1 / 16; // the sill receptor past the frame
    const { block, liner, linerBelowSoil, stool: st, flashing: fl } = TS;
    // the steel angle stool: over the blocking from the wall's room face, down
    // that face, its upturned leg just off the frame's room side
    const up0 = -fd - OBE_3000XT.recT - st.gap;
    const stool: [number, number][] = [
      [-half - st.t, block + st.t - st.down],
      [-half, block + st.t - st.down],
      [-half, block],
      [up0, block],
      [up0, block + st.upturn],
      [up0 - st.t, block + st.upturn],
      [up0 - st.t, block + st.t],
      [-half - st.t, block + st.t],
    ];
    // the sill flashing: from under the receptor's outside edge, sloped to the
    // soil, a drip down over the liner's top
    const f0 = fd + rec;
    const flash: [number, number][] = [
      [f0, fl.rise[0]],
      [fl.tip, fl.rise[1]],
      [fl.tip, fl.rise[1] - fl.drip],
      [fl.tip - fl.t, fl.rise[1] - fl.drip],
      [fl.tip - fl.t, fl.rise[1] - fl.t],
      [f0, fl.rise[0] - fl.t],
    ];
    const soilBelow = (SOIL_TOP - SILL) / IN - linerBelowSoil;
    // the blocking's top tapers with the flashing past the frame (3/A639)
    const under = (e: number) => fl.rise[0] - fl.t + ((fl.rise[1] - fl.rise[0]) * (e - f0)) / (fl.tip - f0) - 0.02;
    const blocking: [number, number][] = [
      [-half, 0],
      [liner[0], 0],
      [liner[0], under(liner[0])],
      [f0, block],
      [-half, block],
    ];
    return {
      blocking: mergeAll(SIDES.map((s) => sweep(s, blocking))),
      liner: mergeAll(SIDES.map((s) => sweep(s, rect(liner[0], liner[1], soilBelow, fl.rise[1] - fl.t - 0.02)))),
      stool: mergeAll(SIDES.map((s) => sweep(s, stool))),
      flashing: mergeAll(SIDES.map((s) => sweep(s, flash))),
    };
  }, []);
  return (
    <group>
      <mesh geometry={geos.blocking}>
        <meshLambertMaterial color={TS.blocking} />
      </mesh>
      <mesh geometry={geos.liner}>
        <meshLambertMaterial color={WINDOW_COLORS.flashing} />
      </mesh>
      <mesh geometry={geos.stool}>
        <meshLambertMaterial color={TS.steel} />
      </mesh>
      <mesh geometry={geos.flashing}>
        <meshLambertMaterial color={WINDOW_COLORS.flashing} />
      </mesh>
    </group>
  );
};

const TreeBox: React.FC = () => {
  const geos = useMemo(
    () => ({
      basin: prismGeo(BASIN_OUT, L2_TOP, SILL, [BASIN_IN]),
      soil: prismGeo(SOIL_POLY, L2_TOP + 0.3, SOIL_TOP),
      header: prismGeo(HEADER_U, HEAD, L3_BOT),
    }),
    [],
  );
  // the soil: loam with bark mulch and stones (TREE_BOX.plants.soil)
  const soilMat = useMemo(() => soilMaterial(), []);
  return (
    <group>
      <Concrete geo={geos.basin} look="basin" />
      <mesh geometry={geos.soil} material={soilMat} />
      <Concrete geo={geos.header} look="basin" />
      <TreeBoxSill />
      <Drain />
      <Tree />
      <TreeBoxShrubs soilTop={SOIL_TOP} />
      <TreeBoxGrass soil={SOIL_POLY} soilTop={SOIL_TOP} trunk={[LIGHT_WELL.hole.x, LIGHT_WELL.hole.z]} />
    </group>
  );
};

// the drain (TREE_BOX.drain, 1/A638): down out of the basin through the slab,
// an insulated elbow and run under the slab toward grid B, then straight
// down to the Level 1 floor
const Drain: React.FC = () => {
  const D = TREE_BOX.drain;
  const run = D.z - D.zDrop;
  const pipe = useMemo(() => new THREE.MeshLambertMaterial({ color: D.pipe }), [D.pipe]);
  const ins = useMemo(() => new THREE.MeshLambertMaterial({ color: D.ins }), [D.ins]);
  return (
    <group>
      {/* out of the basin, through the slab */}
      <mesh material={pipe} position={[D.x, (D.y + L2_TOP + 0.3) / 2, D.z]}>
        <cylinderGeometry args={[D.r, D.r, L2_TOP + 0.3 - D.y, 20]} />
      </mesh>
      {/* insulated under the slab: the elbow and the run */}
      <mesh material={ins} position={[D.x, (D.y + L2_BOT) / 2, D.z]}>
        <cylinderGeometry args={[D.insR, D.insR, L2_BOT - D.y, 24]} />
      </mesh>
      <mesh material={ins} position={[D.x, D.y, D.z]}>
        <sphereGeometry args={[D.insR, 24, 12]} />
      </mesh>
      <mesh material={ins} position={[D.x, D.y, D.z - run / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[D.insR, D.insR, run, 24]} />
      </mesh>
      <mesh material={pipe} position={[D.x, D.y, D.zDrop]}>
        <sphereGeometry args={[D.r * 1.15, 20, 10]} />
      </mesh>
      {/* and down to the floor */}
      <mesh material={pipe} position={[D.x, D.y / 2, D.zDrop]}>
        <cylinderGeometry args={[D.r, D.r, D.y, 20]} />
      </mesh>
    </group>
  );
};

// the tree: the library's paper birch, grown to fit (TreeBoxPlants.tsx), its
// foot on the soil at the grate opening's center
const Tree: React.FC = () => <TreeBoxBirch at={[LIGHT_WELL.hole.x, SOIL_TOP, LIGHT_WELL.hole.z]} />;

export const WingInterior: React.FC = () => (
  <group name="WingInterior">
    <Slabs />
    <Columns />
    <Linings />
    <TreeBox />
  </group>
);
