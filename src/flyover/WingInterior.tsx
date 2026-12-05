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
  TREE_BOX_SILL as TS,
  WINDOW_COLORS,
  WING_INTERIOR as WI,
  WING_POLY,
  WING_ROOF,
  WINDOWS,
  wingEastZ,
  wingWestZ,
  type XZ,
} from "./plan";
import { BoxXYZ } from "./Massing";
import { concreteBumpTexture, concreteTexture, type ConcreteLook } from "./concrete";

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
export const prismGeo = (poly: XZ[], y0: number, y1: number, holes: XZ[][] = []) => {
  const s = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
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

// the slabs reach into the walls' linings, short of the outside: in past the
// brick walls' backs, and a little in from the faces of the walls without
// brick (the grid 10 return, against the main block). WING_POLY's edges: west,
// north, east, grid 10 return, grid B (grids 9-10), main block.
const SLAB_POLY = insetPoly(WING_POLY, [0.85, 0.85, 0.85, 0.4, 0.85, 0.4]);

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

const Columns: React.FC = () => {
  const mat = useMemo(() => new THREE.MeshLambertMaterial({ color: WI.column }), []);
  const A = WI.l1;
  const B = WI.l2;
  const dropBot = L2_BOT - A.dropT;
  const capBot1 = dropBot - A.capH;
  const capBot2 = L3_BOT - B.capH;
  return (
    <group>
      {COLUMNS.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          {/* Level 1: shaft, flared capital, square drop panel */}
          <mesh material={mat} position={[0, capBot1 / 2, 0]}>
            <cylinderGeometry args={[A.r, A.r, capBot1, 32]} />
          </mesh>
          <mesh material={mat} position={[0, capBot1 + A.capH / 2, 0]}>
            <cylinderGeometry args={[A.capR, A.r, A.capH, 32]} />
          </mesh>
          <mesh material={mat} position={[0, dropBot + A.dropT / 2, 0]}>
            <boxGeometry args={[A.drop, A.dropT, A.drop]} />
          </mesh>
        </group>
      ))}
      {/* Level 2: round with a capital, square at the Tree Box */}
      {COLUMNS.slice(0, -CORNERS.length).map(([x, z], i) => (
        <group key={"u" + i} position={[x, 0, z]}>
          <mesh material={mat} position={[0, (L2_TOP + capBot2) / 2, 0]}>
            <cylinderGeometry args={[B.r, B.r, capBot2 - L2_TOP, 32]} />
          </mesh>
          <mesh material={mat} position={[0, capBot2 + B.capH / 2, 0]}>
            <cylinderGeometry args={[B.capR, B.r, B.capH, 32]} />
          </mesh>
        </group>
      ))}
      {CORNERS.map((c, i) => (
        <BoxXYZ key={"c" + i} x={c.x} y={[L2_TOP, L3_BOT]} z={c.z} color={WI.column} lineColor="none" />
      ))}
    </group>
  );
};

// the walls without 3D brick, lined inside like the brick ones: the grid 10
// return and the main block's side full height (their outside faces where
// the old core's were), grid B between grids 9 and 10 at Level 2 open at its
// window (W29); and Level 1's rooms between grids 9 and 10
const Linings: React.FC = () => {
  const c = WI.wall;
  const top = L3_TOP;
  const zB = GZ.B - 0.85; // the old core's face behind the grid B drawing
  const w29 = WINDOWS.find((w) => w.wall === "E" && w.u > GX.g9 && w.u < GX.g10)!;
  const wx: Range = [w29.u - w29.w / 24, w29.u + w29.w / 24];
  const wy: Range = [w29.y0, w29.y0 + w29.h / 12];
  const bz: Range = [zB - 0.4, zB];
  const bx: Range = [GX.g9 + 0.4, GX.g10];
  return (
    <group>
      {/* grid 10 return */}
      <BoxXYZ x={[GX.g10, GX.g10 + 0.85]} y={[-WI.floor, top]} z={[bz[0], wingEastZ(GX.g10 + 0.85) - WI.lining - 0.1]} color={c} lineColor="none" />
      {/* against the main block */}
      <BoxXYZ x={[GX.g9, GX.g9 + 0.85]} y={[-WI.floor, top]} z={[wingWestZ(GX.g9) + WI.lining + 0.1, zB]} color={c} lineColor="none" />
      {/* grid B, grids 9 to 10, Level 2, around W29 */}
      <BoxXYZ x={[bx[0], wx[0]]} y={[L2_TOP, top]} z={bz} color={c} lineColor="none" />
      <BoxXYZ x={[wx[1], bx[1]]} y={[L2_TOP, top]} z={bz} color={c} lineColor="none" />
      <BoxXYZ x={wx} y={[L2_TOP, wy[0]]} z={bz} color={c} lineColor="none" />
      <BoxXYZ x={wx} y={[wy[1], top]} z={bz} color={c} lineColor="none" />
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
const SHELL = (x: number) => wingEastZ(x) - 1;
const SIDES: Side[] = [
  { along: "x", at: TREE_BOX_CL.z, n: 1, t: [TREE_BOX_CL.x[0] + CS2, TREE_BOX_CL.x[1] - CS2] },
  { along: "z", at: TREE_BOX_CL.x[0], n: 1, t: [TREE_BOX_CL.z + CS2, SHELL(TREE_BOX_CL.x[0])] },
  { along: "z", at: TREE_BOX_CL.x[1], n: -1, t: [TREE_BOX_CL.z + CS2, SHELL(TREE_BOX_CL.x[1])] },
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
  return (
    <group>
      <Concrete geo={geos.basin} look="basin" />
      <mesh geometry={geos.soil}>
        <meshLambertMaterial color={TREE_BOX.soil} />
      </mesh>
      <Concrete geo={geos.header} look="basin" />
      <TreeBoxSill />
      <Drain />
      <Tree />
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

// the tree (TREE_BOX.tree): a stand-in, trunk up through the grate's opening,
// a low-poly canopy over the roof
const Tree: React.FC = () => {
  const { trunk, canopy } = TREE_BOX.tree;
  const { x, z } = LIGHT_WELL.hole;
  const y0 = SILL - TREE_BOX.soilDown - 0.5;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, (y0 + trunk.top) / 2, 0]}>
        <cylinderGeometry args={[trunk.r1, trunk.r0, trunk.top - y0, 16]} />
        <meshLambertMaterial color={trunk.color} />
      </mesh>
      {canopy.blobs.map(([dx, y, dz, r], i) => (
        <mesh key={i} position={[dx, y, dz]}>
          <icosahedronGeometry args={[r, 1]} />
          <meshLambertMaterial color={canopy.color[i % canopy.color.length]} flatShading />
        </mesh>
      ))}
    </group>
  );
};

export const WingInterior: React.FC = () => (
  <group name="WingInterior">
    <Slabs />
    <Columns />
    <Linings />
    <TreeBox />
  </group>
);
