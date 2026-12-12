import { useMemo } from "react";
import * as THREE from "three";
import { CorrugatedShed, corrugatedTexture } from "./Sheds";
import { concreteBumpTexture, concreteTexture } from "./concrete";
import { TanBrickWall, TanBrickWallSpec } from "./TanBrick";
import { SpeakeasyWall } from "./SpeakeasyWall";
import { EastDoorBay, EAST_DOOR_BAY_CUT } from "./EastDoorBay";
import { DRAWING_PROUD, GRID9_PRECAST_POCKETS, MAIN_CORE_POCKETS, PM_PIER_SKINS, PRECAST_POCKETS } from "./windowGeometry";
import { Windows } from "./Windows";
import { splitAround, TubeGuard, type Join, type Rect } from "./TubeGuard";
import { BrickFacades } from "./BrickFacades";
import { WestConcrete } from "./WestConcrete";
import { EntryVestibule } from "./EntryVestibule";
import { WingInterior } from "./WingInterior";
import { MainInterior, mainSlabBoxes } from "./MainInterior";
import { worldUV } from "./uv";
import { polyBoxes, subtractAll, subtractBox } from "./boxes";
import { slabOnPan, TowerWall, TOWER_WALL_DEPTH } from "./TowerWall";
import { corrugatedSheet } from "./corrugated";
import { FishbowlCurtainWall } from "./FishbowlCurtainWall";
import { TowerStair } from "./TowerStair";
import {
  EAST_ROOF_EDGE,
  ELEVATOR,
  NEW_PRECAST,
  GZ,
  WEST_ROOF_EDGE,
  NORTH_BAND,
  NORTH_WEST_WALL,
  PRECAST_TOWER,
  speakeasyPocket,
  CONCRETE_ROOF,
  DECKS,
  FINISH_GRADE,
  FRAME,
  FRAME_L2_OPEN,
  Flight,
  FrameEdge,
  TOWER_OPEN,
  TOWER_FLOOR,
  TOWER_WALL,
  HEAD_HOUSE,
  EAVE,
  HG_ROOF_EXTENSION,
  SOUTH_DECK,
  EAST_DOOR_BAY,
  SOUTH_DECK_EDGE,
  DECK_STEP_WALL,
  MAIN,
  MAIN_L1,
  MAIN_BUILT_TO,
  TOWER_TERRACE,
  RINGS,
  LIGHT_WELL,
  LIGHT_WELL_POLY,
  WING_ROOF,
  NORTH_STAIR_GAP,
  GX,
  STAIR,
  STAIR_LANDINGS,
  STEEL_STAIR,
  TUBE_GUARD,
  STAIRS,
  DECK_HATCH,
  DECK_STAIRS,
  TOWER,
  SPEAKEASY,
  PIER,
  speakeasyTop,
  Volume,
  PIERS,
  WING_POLY,
  XZ,
  MAIN_ROOF_SLAB,
  ENTRY_INNER_CUT,
  SW_DECK_STEPS,
  EAST_DECK_STEPS,
  grid9CoreCuts,
  GRID9_PRECAST,
} from "./plan";

// ---- Palette (matches tools/colorize.mjs) ----------------------------------
export const C = {
  brick: "#c8bfaa", // TAN_BRICK.colors[0]
  metal: "#2a2622",
  precast: "#b2b1ac", // grey precast, matches the facade precast texture
  concrete: "#bebdb8",
  roof: "#a9a7a1",
  deck: "#c9c4b8",
  frame: "#d9d6cf",
  rail: "#1c1b1a",
  glass: "#f2c48a",
  line: "#3a3733",
  lineOnDark: "#5a544c",
};

// Thin drawing-style outline on every solid
// omit: leave out edges (by their end points, in the geometry's own
// coordinates), e.g. a seam where two solids meet flush
export type EdgeOmit = (a: THREE.Vector3, b: THREE.Vector3) => boolean;
const Outline: React.FC<{ geometry: THREE.BufferGeometry; color?: string; omit?: EdgeOmit }> = ({
  geometry,
  color = C.line,
  omit,
}) => {
  const edges = useMemo(() => {
    const e = new THREE.EdgesGeometry(geometry, 25);
    if (!omit) return e;
    const p = e.getAttribute("position");
    const keep: number[] = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 2) {
      a.fromBufferAttribute(p, i);
      b.fromBufferAttribute(p, i + 1);
      if (!omit(a, b)) keep.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(keep, 3));
    return g;
  }, [geometry, omit]);
  return (
    <lineSegments geometry={edges}>
      <lineBasicMaterial color={color} />
    </lineSegments>
  );
};

export const Solid: React.FC<{
  geometry: THREE.BufferGeometry;
  color: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  lineColor?: string; // "none": no outline
  opacity?: number;
  omitEdge?: EdgeOmit;
}> = ({ geometry, color, position, rotation, lineColor, opacity, omitEdge }) => (
  <group position={position} rotation={rotation}>
    <mesh geometry={geometry}>
      <meshLambertMaterial
        color={color}
        transparent={opacity !== undefined}
        opacity={opacity ?? 1}
        side={THREE.DoubleSide}
      />
    </mesh>
    {lineColor !== "none" && <Outline geometry={geometry} color={lineColor} omit={omitEdge} />}
  </group>
);

export const BoxXYZ: React.FC<{
  x: [number, number];
  y: [number, number];
  z: [number, number];
  color: string;
  lineColor?: string; // "none": no outline
  opacity?: number;
}> = ({ x, y, z, color, lineColor, opacity }) => {
  const geo = useMemo(
    () => new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]),
    [x, y, z],
  );
  return (
    <Solid
      geometry={geo}
      color={color}
      lineColor={lineColor}
      opacity={opacity}
      position={[(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2]}
    />
  );
};

// Extrude a plan polygon (x,z) between two heights
const Prism: React.FC<{
  poly: XZ[];
  y0: number;
  y1: number;
  color: string;
  lineColor?: string;
  holes?: XZ[][];
  omitEdge?: EdgeOmit; // in the shape's coordinates: (x, -z, height above y0)
  precast?: boolean; // the weathered precast concrete texture instead of color
}> = ({ poly, y0, y1, color, lineColor, holes, omitEdge, precast }) => {
  const geo = useMemo(() => {
    // shape in (x, -z); extrude along +local z, then rotate -90deg about x so local z -> +y
    const s = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
    for (const h of holes ?? [])
      s.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
    return new THREE.ExtrudeGeometry(s, {
      depth: y1 - y0,
      bevelEnabled: false,
    });
  }, [poly, y0, y1, holes]);
  // textured: the faces in world space (worldUV), with no drawn outline so
  // its faces read as one cast piece (Collin 2026-12-06)
  const world = useMemo(
    () => (precast ? worldUV(geo.clone().rotateX(-Math.PI / 2).translate(0, y0, 0)) : null),
    [geo, y0, precast],
  );
  if (world) {
    const t = precastTextures();
    return (
      <group>
        <mesh geometry={world}>
          <meshLambertMaterial map={t.map} bumpMap={t.bump} bumpScale={2} />
        </mesh>
      </group>
    );
  }
  return (
    <Solid
      geometry={geo}
      color={color}
      lineColor={lineColor}
      omitEdge={omitEdge}
      position={[0, y0, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
    />
  );
};

// the weathered precast concrete look (concrete.ts), made once and shared
let PRECAST_TEX: { map: THREE.Texture; bump: THREE.Texture } | null = null;
const precastTextures = () => {
  if (!PRECAST_TEX) {
    PRECAST_TEX = { map: concreteTexture("precast"), bump: concreteBumpTexture("precast") };
    // sharp on the narrow side faces seen at a low angle too
    PRECAST_TEX.map.anisotropy = PRECAST_TEX.bump.anisotropy = 16;
  }
  return PRECAST_TEX;
};

// Gable (or flat) volume
const GableVolume: React.FC<{ v: Volume }> = ({ v }) => {
  const color = v.mat === "metal" ? C.metal : C.precast;
  const lineColor = v.mat === "metal" ? C.lineOnDark : C.line;
  const geo = useMemo(() => {
    const along = v.axis === "x" ? v.x : v.z; // extrusion direction
    const across = v.axis === "x" ? v.z : v.x; // gable profile direction
    const [a0, a1] = across;
    const mid = (a0 + a1) / 2;
    // profile in (u, y); for axis x, u = -z so extrusion maps correctly
    const u = (val: number) => (v.axis === "x" ? -val : val);
    const pts: [number, number][] = [
      [u(a0), v.base],
      [u(a1), v.base],
      [u(a1), v.eave],
      ...(v.ridge > v.eave ? ([[u(mid), v.ridge]] as [number, number][]) : []),
      [u(a0), v.eave],
    ];
    const s = new THREE.Shape(pts.map(([px, py]) => new THREE.Vector2(px, py)));
    const g = new THREE.ExtrudeGeometry(s, {
      depth: along[1] - along[0],
      bevelEnabled: false,
    });
    return g;
  }, [v]);
  // axis x: rotate +90 about y (local z -> world x, local x -> world -z)
  if (v.axis === "x") {
    return (
      <Solid
        geometry={geo}
        color={color}
        lineColor={lineColor}
        position={[v.x[0], 0, 0]}
        rotation={[0, Math.PI / 2, 0]}
      />
    );
  }
  return (
    <Solid
      geometry={geo}
      color={color}
      lineColor={lineColor}
      position={[0, 0, v.z[0]]}
    />
  );
};

const Slab: React.FC<{ poly: XZ[]; y: number; t?: number; color: string; omitEdge?: EdgeOmit }> = ({
  poly,
  y,
  t = 1,
  color,
  omitEdge,
}) => <Prism poly={poly} y0={y - t} y1={y} color={color} omitEdge={omitEdge} />;

// the L1 deck's vertical corner edge where the deck steps (SW_DECK_STEPS)
// meet it flush: a seam, not a corner (Collin 2026-11-29); WestRamp draws
// the short real corner above the top tread
const near = (u: number, v: number) => Math.abs(u - v) < 1e-3;
const omitDeckStepsSeam: EdgeOmit = (a, b) =>
  [
    [SW_DECK_STEPS.x0, SW_DECK_STEPS.z[0]],
    [EAST_DECK_STEPS.x[0], EAST_DECK_STEPS.z0], // the east steps fill the corner beside the bump-out
  ].some(([x, z]) => near(a.x, x) && near(b.x, x) && near(a.y, -z) && near(b.y, -z));

// Welded-wire mesh infill, as drawn on the 402 elevations: one tile = 1 ft of
// guard, two pickets per foot, a mid rail. Transparent between wires.
const MESH = {
  picketsPerFt: 4,
  wire: 0.4, // wire share of a picket spacing (axons read nearly solid black)
  hRails: [0.5], // intermediate rails, as fraction of height
};
let meshTexture: THREE.CanvasTexture | null = null;
const getMeshTexture = () => {
  if (meshTexture) return meshTexture;
  const W = 64;
  const H = 128;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  g.clearRect(0, 0, W, H);
  g.fillStyle = "#000";
  const step = W / MESH.picketsPerFt;
  const ww = Math.max(2, Math.round(step * MESH.wire));
  for (let x = 0; x < W; x += step) g.fillRect(x, 0, ww, H);
  for (const f of MESH.hRails) g.fillRect(0, Math.round(H * f) - 2, W, 4);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  meshTexture = t;
  return t;
};

const MeshPanel: React.FC<{ len: number; h: number }> = ({ len, h }) => {
  const tex = useMemo(() => {
    const t = getMeshTexture().clone();
    t.repeat.set(len, 1);
    t.needsUpdate = true;
    return t;
  }, [len]);
  const posts = Math.max(2, Math.ceil(len / 6) + 1);
  return (
    <group>
      <mesh position={[0, h / 2, 0]}>
        <planeGeometry args={[len, h]} />
        <meshBasicMaterial
          map={tex}
          color={C.rail}
          transparent
          alphaTest={0.4}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* bottom rail */}
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[len, 0.3, 0.2]} />
        <meshLambertMaterial color={C.rail} />
      </mesh>
      {/* posts every ~6 ft */}
      {Array.from({ length: posts }).map((_, k) => (
        <mesh
          key={k}
          position={[-len / 2 + (len * k) / (posts - 1), h / 2, 0]}
        >
          <boxGeometry args={[0.2, h, 0.2]} />
          <meshLambertMaterial color={C.rail} />
        </mesh>
      ))}
    </group>
  );
};

// Horizontal steel slat guard (wing roof, 4/G160 NE axon): flat bars with open
// gaps, so the brick parapet behind shows through. Posts every ~6 ft.
export const SLAT = { pitch: 0.4, depth: 0.12, thick: 0.06 };
const SlatPanel: React.FC<{ len: number; h: number }> = ({ len, h }) => {
  const n = Math.floor((h - 0.3) / SLAT.pitch);
  const posts = Math.max(2, Math.ceil(len / 6) + 1);
  return (
    <group>
      {Array.from({ length: n }, (_, k) => (
        <mesh key={k} position={[0, 0.25 + k * SLAT.pitch, 0]}>
          <boxGeometry args={[len, SLAT.depth, SLAT.thick]} />
          <meshLambertMaterial color={C.rail} />
        </mesh>
      ))}
      {Array.from({ length: posts }, (_, k) => (
        <mesh key={'p' + k} position={[-len / 2 + (len * k) / (posts - 1), h / 2, 0]}>
          <boxGeometry args={[0.2, h, 0.2]} />
          <meshLambertMaterial color={C.rail} />
        </mesh>
      ))}
    </group>
  );
};

// what a tube guard at walking level y stops short of: the south frame's
// columns (both rows) that rise past it (it runs on over the ones stopping
// under its deck, Collin 2026-11-29) and the main block's south face (its
// piers stand PIER.proud out of grid 2)
const guardStops = (y: number): Rect[] => [
  ...FRAME.cols.filter((c) => c.top > y).flatMap((c) =>
    FRAME.x.map((x): Rect => [
      [x - FRAME.colSize / 2, x + FRAME.colSize / 2],
      [c.z - FRAME.colSize / 2, c.z + FRAME.colSize / 2],
    ]),
  ),
  [
    [MAIN.x0 - PIER.proud, MAIN.x1],
    [MAIN.z0 - PIER.proud, MAIN.z1 + PIER.proud], // the corner piers wrap the corners
  ],
];

// Guardrail along a path. "panel" = black welded-mesh guard (axons, 402), "rail" = pipe rail,
// "slats" = horizontal slat guard.
export const Railing: React.FC<{
  path: XZ[];
  y: number;
  h?: number;
  kind?: "panel" | "rail" | "slats" | "tube";
  foot?: number; // tube posts: how far below y they run
  joinStart?: Join; // tube: the path's ends meeting another guard (TubeGuard)
  joinEnd?: Join;
}> = ({ path, y, h = 3.5, kind = "panel", foot, joinStart, joinEnd }) => {
  // tube guards stop a post's clearance off the walls and piers they meet
  const runs = useMemo(() => (kind === "tube" ? splitAround(path, guardStops(y)) : []), [path, kind, y]);
  const segs = useMemo(() => {
    const out: { cx: number; cz: number; len: number; rot: number }[] = [];
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, az] = path[i];
      const [bx, bz] = path[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      out.push({
        cx: (ax + bx) / 2,
        cz: (az + bz) / 2,
        len,
        rot: Math.atan2(-(bz - az), bx - ax),
      });
    }
    return out;
  }, [path]);
  if (kind === "tube")
    return (
      <group>
        {runs.map((r, i) => {
          // the joins hold only where a run still starts or ends on the path's end
          const same = (p: XZ, q: XZ) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6;
          return (
            <TubeGuard
              key={i}
              base={r.map(([x, z]) => [x, y, z] as [number, number, number])}
              h={h}
              foot={foot}
              joinStart={same(r[0], path[0]) ? joinStart : undefined}
              joinEnd={same(r[r.length - 1], path[path.length - 1]) ? joinEnd : undefined}
            />
          );
        })}
      </group>
    );
  return (
    <group>
      {segs.map((s, i) => (
        <group key={i} position={[s.cx, y, s.cz]} rotation={[0, s.rot, 0]}>
          {kind === "panel" ? <MeshPanel len={s.len} h={h} /> : null}
          {kind === "slats" ? <SlatPanel len={s.len} h={h} /> : null}
          {/* top rail */}
          <mesh position={[0, h, 0]}>
            <boxGeometry args={[s.len + 0.2, 0.22, 0.22]} />
            <meshLambertMaterial color={C.rail} />
          </mesh>
          {kind === "rail" ? (
            <>
              <mesh position={[0, h / 2, 0]}>
                <boxGeometry args={[s.len, 0.15, 0.15]} />
                <meshLambertMaterial color={C.rail} />
              </mesh>
              {Array.from({
                length: Math.max(2, Math.ceil(s.len / 5) + 1),
              }).map((_, k, arr) => (
                <mesh
                  key={k}
                  position={[
                    -s.len / 2 + (s.len * k) / (arr.length - 1),
                    h / 2,
                    0,
                  ]}
                >
                  <boxGeometry args={[0.18, h, 0.18]} />
                  <meshLambertMaterial color={C.rail} />
                </mesh>
              ))}
            </>
          ) : null}
        </group>
      ))}
    </group>
  );
};

// A steel C channel stringer (STEEL_STAIR.channel) in a flight's local
// frame (x along the run, y up, z across; climbing toward +x): its top on
// the nosing line (its web covers the treads' ends, welded to it), cut level
// on the floor at the foot, and plumb at the bottom riser and at the top,
// full depth against the landing's framing where the top tread (level with
// the landing) becomes landing (TopDeck). Its flanges and web, each a band between lines y = x * slope + o,
// with where each stands across the flight (side +1; the web inside, the
// flanges' toes at the flight's edge).
const clipPoly = (pts: [number, number][], keep: (p: [number, number]) => number) => {
  // keep where keep(p) >= 0 (keep linear in p)
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const kp = keep(p), kq = keep(q);
    if (kp >= 0) out.push(p);
    if ((kp >= 0) !== (kq >= 0)) {
      const t = kp / (kp - kq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
};
const stringerParts = (run: number, rise: number, width: number) => {
  const S = STEEL_STAIR.channel;
  const n = Math.max(2, Math.round(Math.abs(rise) / STAIR.riser));
  const slope = rise / run;
  const cos = run / Math.hypot(run, rise);
  const dv = S.d / cos, tfv = S.tf / cos;
  const top = rise / n; // the nosing line, a riser over from-to
  const yb = -rise / 2, yt = rise / 2, xr = run / 2;
  const band = (o0: number, o1: number, w: number) => {
    const X = run * 2;
    let pts: [number, number][] = [
      [-X, -X * slope + o0],
      [X, X * slope + o0],
      [X, X * slope + o1],
      [-X, -X * slope + o1],
    ];
    pts = clipPoly(pts, (p) => p[1] - yb);
    pts = clipPoly(pts, (p) => yt - p[1]);
    pts = clipPoly(pts, (p) => xr - run / n - p[0]); // at the landing's edge
    pts = clipPoly(pts, (p) => p[0] + xr); // plumb at the bottom riser too
    const sh = new THREE.Shape();
    pts.forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])));
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false });
    g.translate(0, 0, -w / 2);
    return g;
  };
  const edge = width / 2;
  return [
    { g: band(top - tfv, top, S.bf), z: edge - S.bf / 2 },
    { g: band(top - dv + tfv, top - tfv, S.tw), z: edge - S.bf + S.tw / 2 },
    { g: band(top - dv, top - dv + tfv, S.bf), z: edge - S.bf / 2 },
  ];
};
// the treads' half width: to the channels' webs
const treadHalf = (width: number) => width / 2 - STEEL_STAIR.channel.bf;
// the guard posts' centers off the flight's centerline: STEEL_STAIR.guardCL
// in from its edges, on the channels' top flanges
const guardOff = (width: number) => width / 2 - STEEL_STAIR.guardCL;
// a landing's rail (given on the deck's edges) moved in to the guard's
// centerline (STEEL_STAIR.guardCL), mitered at its corners
const insetRail = (rail: XZ[], poly: XZ[], d: number): XZ[] => {
  const inside = (x: number, z: number) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, zi] = poly[i], [xj, zj] = poly[j];
      if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const n = rail.slice(0, -1).map((a, i) => {
    const b = rail[i + 1];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (!inside(mx + nx * 0.05, mz + nz * 0.05)) { nx = -nx; nz = -nz; }
    return [nx, nz] as XZ;
  });
  return rail.map((p, i) => {
    const a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i)];
    const k = d / (1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k] as XZ;
  });
};

// the tube slat guards (TUBE_GUARD) on both sides of a flight (Collin
// 2026-11-29: the NW stair system), inside the stringers: the rails over the
// nosing line, the posts standing on the treads (at their middles, at most
// postEvery apart, the first on the bottom tread), a level piece over the
// top tread to the landing with a post on it
// where the steel landings' guards end (a flight's guard ending on one
// dies into that guard's post)
const LANDING_RAIL_ENDS: XZ[] = STAIR_LANDINGS.flatMap((l) => {
  const r = insetRail(l.rail, l.poly, STEEL_STAIR.guardCL);
  return [r[0], r[r.length - 1]];
});
const TubeFlightGuards: React.FC<{ f: Flight }> = ({ f }) => {
  const guards = useMemo(() => {
    const [ax, ay, az] = f.from;
    const [bx, by, bz] = f.to;
    const run = Math.hypot(bx - ax, bz - az);
    const rise = by - ay;
    const n = Math.max(2, Math.round(Math.abs(rise) / STAIR.riser));
    const r = rise / n; // the nosing line is a riser over from-to
    const ux = (bx - ax) / run, uz = (bz - az) / run;
    // the sloped treads (all but the top one, level with the landing), and
    // which of them get a post
    const step = Math.max(1, Math.floor(TUBE_GUARD.postEvery / (run / n)));
    const on: number[] = [];
    for (let i = 0; i < n - 1; i += step) on.push(i);
    if (on[on.length - 1] !== n - 2) on.push(n - 2);
    const off = guardOff(f.width);
    return [-1, 1].map((side) => {
      const ox = -uz * side * off, oz = ux * side * off;
      const at = (t: number, y: number): [number, number, number] => [ax + (bx - ax) * t + ox, y, az + (bz - az) * t + oz];
      const nosing = (t: number) => ay + r + rise * t;
      // a post at each chosen tread's middle, standing on the channel's
      // top flange (on the nosing line)
      const base = on.map((i) => at((i + 0.5) / n, nosing((i + 0.5) / n)));
      const kink = base.length;
      base.push(at((n - 1) / n, by)); // the top tread's nosing
      base.push(at((n - 0.5) / n, by)); // its middle
      const posts = [...on.map((_, k) => k), kink + 1];
      const end = base[base.length - 1];
      const intoPost = LANDING_RAIL_ENDS.some(([x, z]) => Math.hypot(x - end[0], z - end[2]) < 0.01);
      // (just into the sloped flange, so no corner floats)
      const postFoot = [...on.map(() => ((TUBE_GUARD.d / 2) * Math.abs(rise)) / run), 0];
      return { base, posts, postFoot, joinEnd: (intoPost ? "post" : undefined) as Join };
    });
  }, [f]);
  return (
    <group>
      {guards.map((g, i) => (
        <TubeGuard key={i} base={g.base} posts={g.posts} postFoot={g.postFoot} joinEnd={g.joinEnd} />
      ))}
    </group>
  );
};

// a steel stair landing (STEEL_STAIR): the deck plate on I-beams around its
// edge, their outer flanges flush with it; every other beam runs between
// its neighbors (no two beams' flanges share a corner's faces)
const LandingFrame: React.FC<{ poly: XZ[]; y: number }> = ({ poly, y }) => {
  const S = STEEL_STAIR, B = S.beam;
  const beams = useMemo(() => {
    const n = poly.length;
    const cx = poly.reduce((a, p) => a + p[0], 0) / n, cz = poly.reduce((a, p) => a + p[1], 0) / n;
    return poly.map((a, i) => {
      const b = poly[(i + 1) % n];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
      let nx = -uz, nz = ux;
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      if (nx * (cx - mx) + nz * (cz - mz) < 0) { nx = -nx; nz = -nz; }
      const trim = i % 2 === 1 || (n % 2 === 1 && i === n - 1) ? B.bf : 0;
      return {
        pos: [mx + (nx * B.bf) / 2, 0, mz + (nz * B.bf) / 2] as [number, number, number],
        len: L - 2 * trim,
        rot: Math.atan2(-uz, ux),
      };
    });
  }, [poly, B.bf]);
  const yTop = y - S.plate;
  return (
    <group>
      <Slab poly={poly} y={y} t={S.plate} color={STEEL_STAIR.color} />
      {beams.map((b, i) => (
        <group key={i} position={b.pos} rotation={[0, b.rot, 0]}>
          {[
            [yTop - B.tf / 2, B.tf, B.bf],
            [yTop - B.d / 2, B.d - 2 * B.tf, B.tw],
            [yTop - B.d + B.tf / 2, B.tf, B.bf],
          ].map(([cy, h, w], k) => (
            <mesh key={k} position={[0, cy, 0]}>
              <boxGeometry args={[b.len, h, w]} />
              <meshLambertMaterial color={STEEL_STAIR.color} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

// an I-beam (STEEL_STAIR.beam) along x or z, its top at yTop
const IBeam: React.FC<{ len: number; along: "x" | "z"; at: [number, number]; yTop: number }> = ({ len, along, at, yTop }) => {
  const B = STEEL_STAIR.beam;
  const parts: [number, number, number][] = [
    [yTop - B.tf / 2, B.tf, B.bf],
    [yTop - B.d / 2, B.d - 2 * B.tf, B.tw],
    [yTop - B.d + B.tf / 2, B.tf, B.bf],
  ];
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, along === "z" ? Math.PI / 2 : 0, 0]}>
      {parts.map(([cy, h, w], k) => (
        <mesh key={k} position={[0, cy, 0]}>
          <boxGeometry args={[len, h, w]} />
          <meshLambertMaterial color={STEEL_STAIR.color} />
        </mesh>
      ))}
    </group>
  );
};
// The landing carried out over a flight's top tread (level with it; Collin
// 2026-11-29: "the deck extended to meet the staircase"), in the flight's
// local frame climbing toward +x: the deck plate on an I-beam across its
// front (the channels' ends meet it) and one along each side, back to the
// landing's own framing.
const TopDeck: React.FC<{ run: number; n: number; width: number; top: number }> = ({ run, n, width, top }) => {
  const S = STEEL_STAIR, B = S.beam;
  const x0 = run / 2 - run / n, x1 = run / 2;
  const yTop = top - S.plate;
  return (
    <group>
      <mesh position={[(x0 + x1) / 2, top - S.plate / 2, 0]}>
        <boxGeometry args={[x1 - x0, S.plate, width]} />
        <meshLambertMaterial color={S.color} />
      </mesh>
      <IBeam len={width} along="z" at={[x0 + B.bf / 2, 0]} yTop={yTop} />
      {[-1, 1].map((side) => (
        <IBeam
          key={side}
          len={x1 - x0 - B.bf}
          along="x"
          at={[(x0 + B.bf + x1) / 2, side * (width / 2 - B.bf / 2)]}
          yTop={yTop}
        />
      ))}
    </group>
  );
};

const StairFlight: React.FC<{ f: Flight; tube?: boolean }> = ({ f, tube }) => {
  const [ax, ay, az] = f.from;
  const [bx, by, bz] = f.to;
  const run = Math.hypot(bx - ax, bz - az);
  const rise = by - ay;
  const yaw = Math.atan2(-(bz - az), bx - ax);
  const slope = rise / run;
  const stringer = useMemo(() => stringerParts(run, Math.abs(rise), f.width), [run, rise, f.width]);
  // local frame: x runs from `from` to `to`, nosing line y = x * slope
  const n = Math.max(2, Math.round(Math.abs(rise) / STAIR.riser));
  const treads = Array.from({ length: n }, (_, i) => {
    const x = -run / 2 + ((i + 0.5) * run) / n;
    const y = -rise / 2 + ((rise > 0 ? i + 1 : i) * rise) / n;
    return [x, y] as [number, number];
  }).filter((_, i) => i !== (rise > 0 ? n - 1 : 0)); // the top one is landing (TopDeck)
  return (
    <group
      position={[(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2]}
      rotation={[0, yaw, 0]}
    >
      {/* steel C channel stringers (a flight that runs down is the same one
          turned round) */}
      <group rotation={[0, rise < 0 ? Math.PI : 0, 0]}>
        {[-1, 1].map((side) =>
          stringer.map((part, k) => (
            <mesh key={side + " " + k} geometry={part.g} position={[0, 0, side * part.z]}>
              <meshLambertMaterial color={STEEL_STAIR.color} />
            </mesh>
          )),
        )}
        <TopDeck run={run} n={n} width={f.width} top={Math.abs(rise) / 2} />
      </group>
      {/* treads welded between the stringers' webs */}
      {treads.map(([x, y], i) => (
        <mesh key={i} position={[x, y - 0.08, 0]}>
          <boxGeometry args={[run / n + 0.05, STEEL_STAIR.tread.t, 2 * treadHalf(f.width)]} />
          <meshLambertMaterial color={STEEL_STAIR.color} />
        </mesh>
      ))}
      {tube
        ? null
        : [-1, 1].map((side) => (
            <group key={side} position={[0, 0, (side * f.width) / 2]}>
              <SlopedMeshGuard run={run} slope={slope} h={STAIR.guard} />
            </group>
          ))}
    </group>
  );
};
// the NW stair system's flights, with the tube guards
const TubeStairFlight: React.FC<{ f: Flight }> = ({ f }) => (
  <group>
    <StairFlight f={f} tube />
    <TubeFlightGuards f={f} />
  </group>
);

// Stair guard: the same welded mesh as the decks, sheared to the stair pitch so
// pickets and posts stay vertical. Centered on x = 0, bottom edge y = x * slope.
const SlopedMeshGuard: React.FC<{ run: number; slope: number; h: number }> = ({
  run,
  slope,
  h,
}) => {
  const { geo, tex } = useMemo(() => {
    const g = new THREE.PlaneGeometry(run, h, 1, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      p.setY(i, p.getY(i) + h / 2 + p.getX(i) * slope);
    }
    p.needsUpdate = true;
    const t = getMeshTexture().clone();
    t.repeat.set(run, 1);
    t.needsUpdate = true;
    return { geo: g, tex: t };
  }, [run, slope, h]);
  const len = run * Math.hypot(1, slope);
  const pitch = Math.atan(slope);
  const posts = Math.max(2, Math.ceil(run / 6) + 1);
  return (
    <group>
      <mesh geometry={geo}>
        <meshBasicMaterial
          map={tex}
          color={C.rail}
          transparent
          alphaTest={0.4}
          side={THREE.DoubleSide}
        />
      </mesh>
      {[0.15, h].map((yy) => (
        <mesh key={yy} position={[0, yy, 0]} rotation={[0, 0, pitch]}>
          <boxGeometry args={[len, 0.25, 0.2]} />
          <meshLambertMaterial color={C.rail} />
        </mesh>
      ))}
      {Array.from({ length: posts }).map((_, k) => {
        const x = -run / 2 + (run * k) / (posts - 1);
        return (
          <mesh key={k} position={[x, x * slope + h / 2, 0]}>
            <boxGeometry args={[0.2, h, 0.2]} />
            <meshLambertMaterial color={C.rail} />
          </mesh>
        );
      })}
    </group>
  );
};

// South frame: columns in two rows, slab decks with edge guardrails (FRAME in plan.ts)
const Frame: React.FC = () => {
  const s = FRAME.colSize / 2;
  const [dx0, dx1] = FRAME.deckX;
  return (
    <group>
      {FRAME.cols.flatMap((c) =>
        FRAME.x.map((x) => (
          <BoxXYZ
            key={`${x}${c.z}`}
            x={[x - s, x + s]}
            y={[FRAME.bottom, c.top]}
            z={[c.z - s, c.z + s]}
            color={C.frame}
          />
        )),
      )}
      {FRAME.decks.map((d) => {
        const [z0, z1] = d.z;
        // keep rails just inside the slab edge
        const e = 0.3;
        // one guard round the slab's railed edges (west, front, east in
        // turn), so the corners share a post and miter (Collin 2026-11-29)
        const corner: Record<FrameEdge, XZ[]> = {
          west: [[dx1, z0 - s + e]],
          front: [
            [dx0 + e, z0 - s + e],
            [dx0 + e, z1 + s - e],
          ],
          east: [[dx1, z1 + s - e]],
        };
        const has = (r: FrameEdge) => d.rails.includes(r);
        const path: XZ[] = [
          ...(has("west") ? corner.west : []),
          ...(has("west") || has("front") ? corner.front.slice(0, 1) : []),
          ...(has("east") || has("front") ? corner.front.slice(1) : []),
          ...(has("east") ? corner.east : []),
        ];
        return (
          <group key={d.name}>
            <BoxXYZ
              x={[dx0, dx1]}
              y={[d.y - d.t, d.y]}
              z={[z0 - s, z1 + s]}
              color={C.frame}
            />
            {path.length > 1 && (has("front") || path.length > 2) ? (
              <Railing path={path} y={d.y} kind="tube" />
            ) : null}
          </group>
        );
      })}
      {/* the open L2 bays under the ring platform: beams and the horizontal pier */}
      {FRAME_L2_OPEN.beams.map((b, i) => (
        <BoxXYZ key={"l2open" + i} x={b.x} y={b.y} z={b.z} color={C.frame} />
      ))}
      {/* the corner bay's floor at door 205, and its guard past the building */}
      <BoxXYZ x={FRAME_L2_OPEN.floor.x} y={FRAME_L2_OPEN.floor.y} z={FRAME_L2_OPEN.floor.z} color={C.frame} />
      {/* the frame's L2 guards: the tube slat guard too (Collin 2026-11-29) */}
      <Railing path={FRAME_L2_OPEN.rail.path} y={FRAME_L2_OPEN.rail.y} h={FRAME_L2_OPEN.rail.h} kind="tube" />
      {FRAME_L2_OPEN.shortRails.paths.map((p, i) => (
        <Railing key={i} path={p} y={FRAME_L2_OPEN.shortRails.y} h={FRAME_L2_OPEN.shortRails.h} kind="tube" />
      ))}
    </group>
  );
};

// A round steel tube between two points, each end cut to lie flat on an
// axis-aligned face (the I-beam it is welded to): `ends` gives, per end, the
// axis the face is square to; the centerline ends on the face.
const WeldedTube: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  d: number;
  ends: ["x" | "z", "x" | "z"];
  color?: string;
}> = ({ from, to, d, ends, color = C.metal }) => {
  const geo = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const len = a.distanceTo(b);
    const dir = b.clone().sub(a).normalize();
    const u = new THREE.Vector3(0, 1, 0).cross(dir);
    if (u.lengthSq() < 1e-6) u.set(1, 0, 0);
    u.normalize();
    const w = dir.clone().cross(u).normalize();
    const g = new THREE.CylinderGeometry(d / 2, d / 2, 1, 20, 1, false);
    const pos = g.attributes.position;
    const p = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getY(i) + 0.5; // 0 at from, 1 at to
      const v = u.clone().multiplyScalar(pos.getX(i)).add(w.clone().multiplyScalar(pos.getZ(i)));
      p.copy(dir).multiplyScalar(t * len).add(a).add(v);
      // slide the end ring along the axis onto its face
      const ax = t < 0.5 ? ends[0] : ends[1];
      p.addScaledVector(dir, -v[ax] / dir[ax]);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    g.computeVertexNormals();
    return g;
  }, [from, to, d, ends]);
  return (
    <mesh geometry={geo}>
      <meshLambertMaterial color={color} />
    </mesh>
  );
};

// Tower observation level: open on S/E/N, building wall + door at the back (z0)
const TowerOpenLevel: React.FC = () => {
  const { x0, x1, z0, z1 } = TOWER;
  const o = TOWER_OPEN;
  const W = o.column;
  const B = o.beam;
  // the columns run the tower's full height, Level 1 to under the roof,
  // inside the 3D walls (TowerWall) above and below the open level
  const colY: Range = [0, TOWER.eave - 0.1];
  const yb = o.y1 - B.d; // underside of the beams
  // column centers: set back from the south (x0), north (x1) and east (z1)
  // faces; the back pair on the brick face (z0 + DRAWING_PROUD)
  const cx: Range = [x0 + o.setback + W.d / 2, x1 - o.setback - W.d / 2];
  const cz: Range = [z0 + DRAWING_PROUD + W.bf / 2, z1 - o.setback - W.bf / 2];
  // the bracing in the plane of the columns' webs and the front flanges' line
  const bz = cz[1];
  // a ring of I-beams with its top at `top` (Collin 2026-12-05): east and
  // back beams run along x between the column pairs' flange faces; south and
  // north beams run along z inside the columns' flanges to their webs; one
  // W12 across the middle (along z, coped to clear the ring's flanges) carries
  // the deck pan's ribs at mid-span. Each: two flanges and a web.
  type WF = { d: number; bf: number; tf: number; tw: number };
  const ring = (top: number, R: WF, key: string, middle = true) => {
    const bot = top - R.d;
    const S = TOWER_FLOOR.beam;
    const xm = (cx[0] + cx[1]) / 2;
    const line = (z: number) => (z < z1 / 2 ? "none" : C.lineOnDark);
    return (
      <group key={key}>
        {cz.map((z) => {
          const xs: Range = [cx[0] + W.d / 2, cx[1] - W.d / 2];
          return (
            <group key={`x${z}`}>
              <BoxXYZ x={xs} y={[top - R.tf, top]} z={[z - R.bf / 2, z + R.bf / 2]} color={C.metal} lineColor={line(z)} />
              <BoxXYZ x={xs} y={[bot, bot + R.tf]} z={[z - R.bf / 2, z + R.bf / 2]} color={C.metal} lineColor={line(z)} />
              <BoxXYZ x={xs} y={[bot + R.tf, top - R.tf]} z={[z - R.tw / 2, z + R.tw / 2]} color={C.metal} lineColor={line(z)} />
            </group>
          );
        })}
        {cx.map((x) => {
          const zs: Range = [cz[0] + W.tw / 2, cz[1] - W.tw / 2];
          return (
            <group key={`z${x}`}>
              <BoxXYZ x={[x - R.bf / 2, x + R.bf / 2]} y={[top - R.tf, top]} z={zs} color={C.metal} lineColor={C.lineOnDark} />
              <BoxXYZ x={[x - R.bf / 2, x + R.bf / 2]} y={[bot, bot + R.tf]} z={zs} color={C.metal} lineColor={C.lineOnDark} />
              <BoxXYZ x={[x - R.tw / 2, x + R.tw / 2]} y={[bot + R.tf, top - R.tf]} z={zs} color={C.metal} lineColor={C.lineOnDark} />
            </group>
          );
        })}
        {middle && (() => {
          const sb = top - S.d;
          const zf: Range = [cz[0] + R.bf / 2, cz[1] - R.bf / 2];
          const zw: Range = [cz[0] + R.tw / 2, cz[1] - R.tw / 2];
          return (
            <group>
              <BoxXYZ x={[xm - S.bf / 2, xm + S.bf / 2]} y={[top - S.tf, top]} z={zf} color={C.metal} lineColor={C.lineOnDark} />
              <BoxXYZ x={[xm - S.bf / 2, xm + S.bf / 2]} y={[sb, sb + S.tf]} z={zf} color={C.metal} lineColor={C.lineOnDark} />
              <BoxXYZ x={[xm - S.tw / 2, xm + S.tw / 2]} y={[sb + S.tf, top - S.tf]} z={zw} color={C.metal} lineColor={C.lineOnDark} />
            </group>
          );
        })()}
      </group>
    );
  };
  // floors: 6" slabs on steel deck pans, stopping at the walls' inside face
  const F = TOWER_FLOOR;
  const T = TOWER_WALL_DEPTH;
  const deckTop = o.y0;
  // only the open level's floor: Level 4 in the tower is just Stair 1's
  // landing at door ST1-4 (TOWER_STAIR), open down to the Fish-Bowl (1/A722;
  // Collin 2026-12-05)
  const floors = useMemo(
    () => [deckTop].map((top) => slabOnPan(top, [x0 + T, x1 - T], [z0, z1 - T], F.slab, F.rib, F.panT)),
    [deckTop, x0, x1, z0, z1, T, F],
  );
  return (
    <group>
      {/* Stair 1 inside the tower */}
      <TowerStair />
      {/* the open level's floor */}
      {floors.map((f, i) => (
        <group key={i}>
          <mesh geometry={f.concrete}>
            <meshLambertMaterial color={i === 0 ? C.deck : TOWER_WALL.colors.slab} />
          </mesh>
          <mesh geometry={f.pan}>
            <meshLambertMaterial color={TOWER_WALL.colors.pan} side={THREE.DoubleSide} />
          </mesh>
          {/* the ribs' folds outlined: from below every face gets the same light */}
          <Outline geometry={f.pan} color={C.lineOnDark} />
        </group>
      ))}
      {/* beams under the open level's deck pan (W12) and under Level 4 (W24) */}
      {ring(deckTop - F.slab / 12, F.beam, "deck")}
      {ring(o.y1, B, "l4", false)}
      {/* corner columns, wide flanges: two flanges across x (running along
          z) and the web between; the back pair stands on the 3D brick's face
          (z0 + DRAWING_PROUD; BRICK_FACADES), not into it (Collin 2026-11-27) */}
      {cx.flatMap((x) =>
        cz.map((z) => {
          // no outline on the back pair: their edges lie in the brick face
          // and show through the joints as a dashed line (Collin 2026-11-27)
          const line = z < z1 / 2 ? "none" : C.lineOnDark;
          const zs: Range = [z - W.bf / 2, z + W.bf / 2];
          return (
            <group key={`${x}${z}`}>
              <BoxXYZ x={[x - W.d / 2, x - W.d / 2 + W.tf]} y={colY} z={zs} color={C.metal} lineColor={line} />
              <BoxXYZ x={[x + W.d / 2 - W.tf, x + W.d / 2]} y={colY} z={zs} color={C.metal} lineColor={line} />
              <BoxXYZ x={[x - W.d / 2 + W.tf, x + W.d / 2 - W.tf]} y={colY} z={[z - W.tw / 2, z + W.tw / 2]} color={C.metal} lineColor={line} />
            </group>
          );
        }),
      )}
      {/* bracing, 2" round tube (Collin 2026-12-05). East face: an X between
          the front pair, each end welded to a column's inner flange face; the
          south-low -> north-high tube passes in front (east), the other behind,
          so they just touch where they cross. South and north faces (Collin 2026-12-05): an X
          each in the columns' web line, ends welded to the webs; the tube
          rising toward the back passes outside, the other inside. */}
      <WeldedTube from={[cx[0] + W.d / 2, o.y0 + 0.5, bz + o.brace / 2]} to={[cx[1] - W.d / 2, yb, bz + o.brace / 2]} d={o.brace} ends={["x", "x"]} />
      <WeldedTube from={[cx[0] + W.d / 2, yb, bz - o.brace / 2]} to={[cx[1] - W.d / 2, o.y0 + 0.5, bz - o.brace / 2]} d={o.brace} ends={["x", "x"]} />
      {cx.flatMap((x, i) => {
        const out = (i === 0 ? -1 : 1) * (o.brace / 2); // toward the open face
        const zf = cz[1] - W.tw / 2;
        const zb = cz[0] + W.tw / 2;
        return [
          <WeldedTube key={`a${x}`} from={[x + out, o.y0 + 0.5, zf]} to={[x + out, yb, zb]} d={o.brace} ends={["z", "z"]} />,
          <WeldedTube key={`b${x}`} from={[x - out, yb, zf]} to={[x - out, o.y0 + 0.5, zb]} d={o.brace} ends={["z", "z"]} />,
        ];
      })}
      {/* back wall: the building's 3D brick (BRICK_FACADES), a plain opening
          through it to the inside (MAIN_CORE_POCKETS; no door, Collin 2026-12-08) */}
      {/* no guard (Collin 2026-12-05) */}
    </group>
  );
};

const Rings: React.FC = () => (
  <group>
    {RINGS.map((r, i) => (
      <group key={i} position={[r.x, r.y + r.h / 2, r.z]}>
        <mesh>
          <cylinderGeometry args={[r.r, r.r, r.h, 48, 1, true]} />
          <meshLambertMaterial color={C.concrete} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, r.h / 2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r.r - 0.6, r.r + 0.05, 48]} />
          <meshLambertMaterial color={C.frame} side={THREE.DoubleSide} />
        </mesh>
      </group>
    ))}
  </group>
);

type Range = [number, number];
type Box3 = { x: Range; y: Range; z: Range };
// nothing above the precast tower's roof (the core stops 0.2 short of the
// elevator enclosure's north wall so the two faces don't fight)
const aboveTower: Box3 = {
  x: [PRECAST_TOWER.x[0] - 0.2, MAIN.x1 + 1],
  y: [PRECAST_TOWER.roof - 0.35, MAIN.top + 1], // core stops under the 0.3 roof slab, not at its top
  z: [MAIN.z0 - 1, PRECAST_TOWER.z[1] + 0.2], // core face sits 0.2 behind the shed / band walls
};
// the Level 6 South Deck: no core or Auger roof slab above it
const aboveDeck: Box3 = {
  x: [MAIN.x0 - 1, SOUTH_DECK.x[1]],
  y: [SOUTH_DECK.y - 1.2, MAIN.top + 1],
  z: [SOUTH_DECK.z[0], MAIN.z1 + 1],
};
// the step wall: 3D tan brick, then concrete 4" behind the brick face. The
// core is cut back behind both; the concrete face is its own textured piece
const STEP_WALL_CONCRETE = {
  x: [DECK_STEP_WALL.brickEnd, SOUTH_DECK.x[1]] as Range,
  y: [SOUTH_DECK.y, DECK_STEP_WALL.top] as Range,
  face: DECK_STEP_WALL.z - DECK_STEP_WALL.recess,
};
const STEP_WALL_BRICK: TanBrickWallSpec = {
  plane: "z",
  face: DECK_STEP_WALL.z,
  out: 1,
  u: [GX.g2, DECK_STEP_WALL.brickEnd],
  y: [SOUTH_DECK.y, DECK_STEP_WALL.top],
  seed: DECK_STEP_WALL.brickSeed,
};
// the recess's north end is a concrete return, cut into the core
const STEP_WALL_RETURN = 0.15;
const stepWallRecess: Box3 = {
  x: [MAIN.x0, STEP_WALL_CONCRETE.x[1] + STEP_WALL_RETURN],
  y: STEP_WALL_CONCRETE.y,
  z: [STEP_WALL_CONCRETE.face - 0.25, DECK_STEP_WALL.z],
};
// under the concrete part's floor slab (so the core's top doesn't share its plane)
const stepWallRecessFloor: Box3 = {
  x: [STEP_WALL_CONCRETE.x[0], STEP_WALL_CONCRETE.x[1] + STEP_WALL_RETURN],
  y: [SOUTH_DECK.y - 0.35, SOUTH_DECK.y],
  z: stepWallRecess.z,
};
const deckHatchShaft: Box3 = { x: DECK_HATCH.x, y: [DECK_HATCH.bottom, SOUTH_DECK.y], z: DECK_HATCH.z };
// the corrugated sheds are hollow skins: no core or roof slab inside them
// (the core and roof slab run SKIN_LAP on in past a shed's west and north
// skins: stopping in the skin's plane, their ends and the skin flickered)
const SKIN_LAP = 0.05;
const insideSheds: Box3[] = HEAD_HOUSE.filter((v) => v.skin === "corrugated" && v.base < MAIN.top).map((v) => ({
  x: [v.x[0] + SKIN_LAP, v.x[1] + 1],
  y: [v.base, MAIN.top + 1],
  z: [v.z[0] + SKIN_LAP, v.z[1] + 1],
}));
// Levels 1 and 2 are built inside (MainInterior.tsx): the core stays only as
// the outside walls' lining, MAIN_L1.lining deep, up to MAIN_BUILT_TO (the
// Level 3 slab's top)
const MAIN_L1_HOLLOW: Box3 = {
  x: [MAIN.x0 + MAIN_L1.lining, MAIN.x1 - MAIN_L1.lining],
  y: [-1, MAIN_BUILT_TO],
  z: [MAIN.z0 + MAIN_L1.lining, MAIN.z1 - MAIN_L1.lining],
};
// over the precast tower's roof terrace the old core stays as a lining round
// it (TOWER_TERRACE), so the hollow levels above 154' are closed off from it
const TERRACE_LINING: Box3 = {
  x: [TOWER_TERRACE.x0 - TOWER_TERRACE.lining, MAIN.x1 + 1],
  y: [PRECAST_TOWER.roof - 0.35, MAIN_BUILT_TO + 1],
  z: [MAIN.z0 - 1, TOWER_TERRACE.z1 + TOWER_TERRACE.lining],
};
const MAIN_HOLLOW: Box3[] = subtractBox(MAIN_L1_HOLLOW, TERRACE_LINING);
// the precast tower's body and the elevator block (NewPrecast below) fill
// the main core's NE corner themselves: the core is cut away there, or its
// tan lining and their precast lining share the same faces and flicker
// (z-fighting; Collin 2026-12-04)
const PRECAST_OWN: Box3[] = [
  {
    x: [PRECAST_TOWER.x[0], GX.g9 + NEW_PRECAST.skin],
    y: [NEW_PRECAST.grade - 1, PRECAST_TOWER.roof],
    z: [GZ.K - NEW_PRECAST.skin, PRECAST_TOWER.z[1]],
  },
  { x: ELEVATOR.x, y: [ELEVATOR.base, MAIN_BUILT_TO], z: ELEVATOR.z },
];
// solids that own their faces where the core runs into them: the concrete
// columns and the precast roof edges. The core inside them shared their side
// and top faces and flickered through (Collin 2026-12-09: "search for and
// repair coplanar issues")
const ownSolids = (): Box3[] => [
  ...PIERS.flatMap((p) => polyBoxes(p.poly, [p.y0, p.top])),
  ...polyBoxes(eastRoofEdgePoly(), EAST_ROOF_EDGE.y),
  ...polyBoxes(westRoofEdgePoly(), WEST_ROOF_EDGE.y),
];
// the core's outside faces start where the facade brick's back is (the wall
// line + 0.35): at 0.3 the brick ran 0.05 into the core and their faces met in
// one plane at every window sill, head and jamb (Collin 2026-12-09: "search
// for and repair coplanar issues")
const CORE_INSET = 0.35;
const mainCorePieces = (): Box3[] => {
  const p = speakeasyPocket();
  return subtractAll(
    [{ x: [MAIN.x0 + CORE_INSET, MAIN.x1 - CORE_INSET], y: [0, MAIN.top - MAIN_ROOF_SLAB], z: [MAIN.z0 + CORE_INSET, MAIN.z1 - CORE_INSET] }],
    [
      p,
      aboveTower,
      aboveDeck,
      deckHatchShaft,
      stepWallRecess,
      stepWallRecessFloor,
      EAST_DOOR_BAY_CUT,
      ENTRY_INNER_CUT, // the inner storefront behind the entry vestibule
      ...MAIN_HOLLOW, // the levels' insides (MainInterior.tsx)
      ...insideSheds,
      ...MAIN_CORE_POCKETS, // window openings (windowGeometry.ts)
      ...PRECAST_OWN,
      ...grid9CoreCuts(), // GRID9_L2 (MainInterior.tsx)
      ...mainSlabBoxes(), // the floor slabs fill their own place in the lining
      ...ownSolids(),
    ],
  );
};
// for the exposed brick inside the main building's outside walls (MainExposedBrick.tsx):
// the core's pieces, the room it opens onto (the hollow and the window
// pockets) and the cuts other parts fill themselves
export const mainCoreOpenings = () => ({
  core: mainCorePieces(),
  hollow: MAIN_HOLLOW,
  pockets: MAIN_CORE_POCKETS,
  filled: [speakeasyPocket(), EAST_DOOR_BAY_CUT, ENTRY_INNER_CUT, stepWallRecess, ...PRECAST_OWN, ...grid9CoreCuts(), ...mainSlabBoxes(), ...ownSolids()] as Box3[],
});
const mainRoofSlab = (): Box3[] => {
  const y: [number, number] = [MAIN.top - MAIN_ROOF_SLAB, MAIN.top];
  // out to the column faces on the south and west edges; on the west it stops
  // at the New Precast Structure, over the grid-5 column (Collin 2026-11-26)
  const slab = subtractAll(
    [
      { x: [MAIN.x0 - PIER.proud, MAIN.x1], y, z: [MAIN.z0, MAIN.z1] },
      { x: [MAIN.x0 - PIER.proud, NEW_PRECAST.x[0]], y, z: [MAIN.z0 - PIER.proud, MAIN.z0] },
    ],
    [
      aboveTower,
      // over the deck's step wall (the bulkhead) the slab runs out flush with
      // the grid-G column's deck-side face, proud of the brick like the
      // columns (Collin 2026-11-27)
      { ...aboveDeck, z: [aboveDeck.z[0] + PIER.proud, aboveDeck.z[1]] },
      ...insideSheds,
    ],
  );
  // every column that stops under the slab is fully capped by it, even where
  // the slab itself stops short (the grid-G south column at the deck edge)
  const caps: Box3[] = PIERS.filter((p) => p.top === y[0]).map((p) => ({
    x: [Math.min(...p.poly.map((q) => q[0])), Math.max(...p.poly.map((q) => q[0]))],
    y,
    z: [Math.min(...p.poly.map((q) => q[1])), Math.max(...p.poly.map((q) => q[1]))],
  }));
  return [...slab, ...subtractAll(caps, slab)];
};

const eastRoofEdgePoly = (): XZ[] => {
  const e = EAST_ROOF_EDGE;
  const c = e.cornerCap;
  // edge strip (out to the band's face); its north end runs on at the same
  // face across the corner column to the column's far edge (Collin 2026-11-26)
  return [
    [e.x[0], e.z[1]],
    [e.x[1], e.z[1]],
    [e.x[1], c.z[0]],
    [c.x[0], c.z[0]],
    [c.x[0], e.z[0]],
    [e.x[0], e.z[0]],
  ];
};

// the Level 6 South Deck's roof edge: one L-shaped slab along the east face
// and around the SE corner along the south face, flush with the columns' faces
const southDeckEdgePoly = (): XZ[] => {
  const e = SOUTH_DECK_EDGE;
  return [
    [GX.g2 - e.out, e.z0],
    [GX.g2 - e.out, GZ.B + e.out],
    [e.x1, GZ.B + e.out],
    [e.x1, GZ.B - e.in],
    [GX.g2 + e.in, GZ.B - e.in],
    [GX.g2 + e.in, e.z0],
  ];
};

// mirror of the east edge: strip along the north block's west wall, widened
// over the NW corner column
const westRoofEdgePoly = (): XZ[] => {
  const e = WEST_ROOF_EDGE;
  const c = e.cornerCap;
  return [
    [e.x[0], e.z[0]],
    [e.x[1], e.z[0]],
    [e.x[1], c.z1],
    [c.x0, c.z1],
    [c.x0, e.z[1]],
    [e.x[0], e.z[1]],
  ];
};

// The central gable's south slope carried past its ridge into the raised
// gable's south wall: a wedge sitting on HG's north slope. Ribs run down the
// slope (along x), like the roof it continues.
const HgRoofExtension: React.FC = () => {
  const e = HG_ROOF_EXTENSION;
  const T = 0.25; // roof thickness, as on the sheds (NORTH_SHEDS.roofThick)
  const tex = useMemo(() => corrugatedTexture(1, 1, 91), []);
  const geo = useMemo(() => {
    const [x0, x1] = e.x;
    const run = x1 - x0;
    // cross-section in (x, y), on top of HG's roof planes (their top = line + T)
    const s = new THREE.Shape(
      (
        [
          [x0, e.ridge + T],
          [x1, e.ridge - run * e.slope + T],
          [x1, e.ridge + run * e.slope + T],
        ] as [number, number][]
      ).map(([x, y]) => new THREE.Vector2(x, y)),
    );
    const g = new THREE.ExtrudeGeometry(s, { depth: e.z[1] - e.z[0], bevelEnabled: false })
      .translate(0, 0, e.z[0])
      .toNonIndexed();
    g.computeVertexNormals();
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const top = Math.abs(n.getY(i)) > 0.5;
      const endFace = Math.abs(n.getZ(i)) > 0.5;
      // roof: ribs along x; end walls: vertical ribs
      const [u, v] = top ? [p.getZ(i), p.getX(i)] : endFace ? [p.getX(i), p.getY(i)] : [p.getZ(i), p.getY(i)];
      uv[2 * i] = u;
      uv[2 * i + 1] = v;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    return g;
  }, [e]);
  return (
    <mesh geometry={geo}>
      <meshLambertMaterial map={tex} />
    </mesh>
  );
};

// The Level 6 South Deck: slab at E6, the brick curb along its south and east
// edges (the drawings show its face), and a guardrail just inside it
const SouthDeck: React.FC = () => {
  const d = SOUTH_DECK;
  const [x0, x1] = d.x;
  const [z0, z1] = d.z;
  const c = d.curbThick;
  const hx = DECK_HATCH.x;
  const hz = DECK_HATCH.z;
  const bay = HEAD_HOUSE.find((v) => v.name === "HG central gable")!.opening!;
  return (
    <group>
      {/* over the east door bay the slab stops behind its 3D brick, which
          runs up to the deck edge; flush with the face its edge showed as a
          gray band across the brick (Collin 2026-12-05) */}
      <Prism
        poly={[
          [x0, z0],
          [x1, z0],
          [x1, z1 - EAST_DOOR_BAY.wall],
          [EAST_DOOR_BAY.x[0], z1 - EAST_DOOR_BAY.wall],
          [EAST_DOOR_BAY.x[0], z1],
          [x0, z1],
        ]}
        y0={d.y - d.slab}
        y1={d.y}
        color={C.deck}
      />
      {/* the deck runs on into the central gable's open bay; the stair up
          from Level 5 comes through a hatch in the bay floor */}
      <Prism
        poly={[
          [x1, bay.z[0]],
          [x1 + bay.depth, bay.z[0]],
          [x1 + bay.depth, bay.z[1]],
          [x1, bay.z[1]],
        ]}
        holes={[
          [
            [hx[0], hz[0]],
            [hx[1], hz[0]],
            [hx[1], hz[1]],
            [hx[0], hz[1]],
          ],
        ]}
        y0={d.y - 0.3}
        y1={d.y + 0.02}
        color={C.deck}
      />
      {/* guard around the hatch, open only at the stair's top (z0) */}
      <Railing
        path={[
          [hx[0], hz[0]],
          [hx[0], hz[1]],
          [hx[1], hz[1]],
          [hx[1], hz[0]],
        ]}
        y={d.y}
        h={d.railTop - d.y}
      />
      {DECK_STAIRS.map((f, i) => (
        <StairFlight key={i} f={f} />
      ))}
      {/* the curb itself is 3D tan brick (DeckParapet in BrickFacades.tsx) */}
      <Railing
        path={[
          [x1, z1 - c - 0.3],
          [x0 + c + 0.3, z1 - c - 0.3],
          [x0 + c + 0.3, z0],
        ]}
        y={d.y}
        h={d.railTop - d.y}
      />
    </group>
  );
};

// The stone band capping the north face: flat bottom, gently pitched top
const NorthBand: React.FC = () => {
  const b = NORTH_BAND;
  const geo = useMemo(() => {
    // profile in (u = -z, y), extruded along +x after the rotation below
    const s = new THREE.Shape(
      (
        [
          [b.z[0], b.bottom],
          [b.z[0], b.endTop],
          [b.peakZ, b.peakTop],
          [b.z[1], b.endTop],
          [b.z[1], b.bottom],
        ] as [number, number][]
      ).map(([z, y]) => new THREE.Vector2(-z, y)),
    );
    return new THREE.ExtrudeGeometry(s, { depth: b.back + b.proud, bevelEnabled: false });
  }, [b]);
  return (
    <Solid
      geometry={geo}
      color={C.precast}
      position={[GX.g9 - b.back, 0, 0]}
      rotation={[0, Math.PI / 2, 0]}
    />
  );
};

// Precast tower roof edge (north and west) and the brick / metal wall
// rising from its roof on the east side
const PrecastTowerTop: React.FC = () => <NorthWestWall />;

const boxAt = (x: Range, y: Range, z: Range) =>
  new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate(
    (x[0] + x[1]) / 2,
    (y[0] + y[1]) / 2,
    (z[0] + z[1]) / 2,
  );

// The New Precast Structure (NEW_PRECAST): the precast tower and the elevator
// shaft as one concrete skin. No automatic outlines (they would draw the
// joints between pieces); only the real corners and roof edges are drawn.
const NewPrecastStructure: React.FC = () => {
  const t = PRECAST_TOWER;
  const e = ELEVATOR;
  const s = NEW_PRECAST.skin;
  const gr = NEW_PRECAST.grade;
  const N = GX.g9 + s; // north face
  const W = GZ.K - s; // west face
  const E = t.z[1]; // the tower's east side, at the shed wall
  const pT = t.parapetT + s;
  const slab = 0.3; // CONCRETE_ROOF thickness: the body stops under it
  const g9 = GRID9_PRECAST;
  const B = g9.back; // the grid 9 wall's back face
  const { pieces, tex, edges } = useMemo(() => {
    // the grid 9 wall: one solid, its outline in (u = -z, y) extruded along +x
    const outline: [number, number][] = [
      [W, gr],
      [g9.lowEnd, gr],
      [g9.lowEnd, g9.step],
      [E, g9.step],
      [E, t.top],
      [W, t.top],
    ];
    const wallShape = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(-z, y)));
    const inside = (z: number, y: number) =>
      z > W && y > gr && y < t.top && (z < g9.lowEnd || (y > g9.step && z < E));
    for (const p of [...GRID9_PRECAST_POCKETS, ...g9.doors.map((d) => ({ x: [B, N] as Range, y: d.y, z: d.z }))]) {
      if (p.x[1] < B || p.x[0] > N) continue;
      const z0 = Math.max(p.z[0], W + 0.05);
      const z1 = Math.min(p.z[1], E - 0.05);
      // over the wing roof (south of Stair 4's wall) the wall starts at its step
      const y0 = Math.max(p.y[0], z0 > g9.lowEnd ? g9.step + 0.01 : gr + 0.05);
      const y1 = Math.min(p.y[1], t.top - 0.05);
      if (z1 <= z0 || y1 <= y0 || !inside((z0 + z1) / 2, (y0 + y1) / 2)) continue;
      const h = [
        [z0, y0],
        [z0, y1],
        [z1, y1],
        [z1, y0],
      ].map(([z, y]) => new THREE.Vector2(-z, y));
      if (THREE.ShapeUtils.isClockWise(h) === THREE.ShapeUtils.isClockWise(wallShape.getPoints())) h.reverse();
      wallShape.holes.push(new THREE.Path(h));
    }
    const grid9 = new THREE.ExtrudeGeometry(wallShape, { depth: N - B, bevelEnabled: false })
      .rotateY(Math.PI / 2)
      .translate(B, 0, 0);
    const grid9Box: Box3[] = [
      { x: [B, N], y: [gr - 1, t.top + 1], z: [W - 1, g9.lowEnd] },
      { x: [B, N], y: [g9.step, t.top + 1], z: [g9.lowEnd - 0.01, E + 1] },
    ];
    // elevator: profile in (u = -z, y) extruded along +x, moved into place
    const prof = new THREE.Shape(
      (
        [
          [e.z[0], MAIN_BUILT_TO],
          [e.z[1], MAIN_BUILT_TO],
          [e.z[1], e.high],
          [e.z[0], e.low],
        ] as [number, number][]
      ).map(([z, y]) => new THREE.Vector2(-z, y)),
    );
    const elev = new THREE.ExtrudeGeometry(prof, { depth: e.x[1] - e.x[0], bevelEnabled: false })
      .rotateY(Math.PI / 2)
      .translate(e.x[0], 0, 0);
    const geos = [
      // tower body, with the window openings cut in (windowGeometry.ts)
      ...subtractAll([{ x: [t.x[0], N], y: [gr, t.roof - slab], z: [W, E] }], [...PRECAST_POCKETS, ...MAIN_HOLLOW, ...grid9Box]).map((b) =>
        boxAt(b.x, b.y, b.z),
      ),
      // the built levels are hollow (MainInterior.tsx): there only the
      // outside walls stay, the elevator shafts are their own block
      ...subtractAll([{ x: e.x, y: [e.base, MAIN_BUILT_TO], z: e.z }], MAIN_HOLLOW).map((b) => boxAt(b.x, b.y, b.z)),
      grid9, // the grid 9 wall and its parapet, one piece (GRID9_PRECAST)
      boxAt([t.x[0], B], [t.roof - slab, t.top], [W, W + pT]), // west parapet
      elev,
    ].map(worldUV);
    const P = (x: number, y: number, z: number) => [x, y, z];
    const seg = (a: number[], b: number[]) => [...a, ...b];
    const lines = [
      seg(P(N, gr, W), P(N, t.top, W)), // NW corner
      seg(P(N, g9.step, E), P(N, t.top, E)),
      seg(P(t.x[0], t.top, W), P(N, t.top, W)), // parapet tops, outer
      seg(P(N, t.top, W), P(N, t.top, E)),
      seg(P(t.x[0], t.top, W + pT), P(B, t.top, W + pT)), // parapet tops, inner
      seg(P(B, t.top, W + pT), P(B, t.top, E)),
      seg(P(t.x[0], t.roof, W + pT), P(B, t.roof, W + pT)), // parapet feet
      seg(P(B, t.roof, W + pT), P(B, t.roof, E)),
      seg(P(e.x[0], gr, W), P(e.x[0], e.low, W)), // grid 5 edge of the west face
      seg(P(e.x[1], t.top, W), P(e.x[1], e.low, W)), // elevator NW corner above the parapet
      seg(P(e.x[0], e.low, W), P(e.x[1], e.low, W)), // west eave
      seg(P(e.x[1], t.roof, e.z[1]), P(e.x[1], e.high, e.z[1])), // elevator NE corner
      seg(P(e.x[1], e.low, W), P(e.x[1], e.high, e.z[1])), // north face top
      seg(P(e.x[0], e.low, W), P(e.x[0], e.high, e.z[1])), // south face top
      seg(P(e.x[0], MAIN_BUILT_TO, e.z[1]), P(e.x[0], e.high, e.z[1])),
      seg(P(e.x[0], e.high, e.z[1]), P(e.x[1], e.high, e.z[1])),
    ].flat();
    const eg = new THREE.BufferGeometry();
    eg.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
    return { pieces: geos, tex: concreteTexture(), edges: eg };
  }, [t, e, N, W, E, pT, gr, g9, B]);
  return (
    <group>
      {pieces.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshLambertMaterial map={tex} />
        </mesh>
      ))}
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={C.line} />
      </lineSegments>
    </group>
  );
};

// the deck step wall's recessed concrete (DECK_STEP_WALL)
const StepWallConcrete: React.FC = () => {
  const c = STEP_WALL_CONCRETE;
  // the face, the recess's floor and its north-end return: all one concrete
  // finish (Collin 2026-11-27)
  const { geos, tex } = useMemo(
    () => ({
      geos: [
        boxAt(c.x, c.y, [c.face - 0.2, c.face]),
        boxAt(c.x, [SOUTH_DECK.y - 0.3, SOUTH_DECK.y], [c.face, DECK_STEP_WALL.z]),
        boxAt([c.x[1], c.x[1] + STEP_WALL_RETURN], c.y, [c.face - 0.2, DECK_STEP_WALL.z]),
      ].map(worldUV),
      tex: concreteTexture(),
    }),
    [c],
  );
  return (
    <group>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshLambertMaterial map={tex} />
        </mesh>
      ))}
    </group>
  );
};

// The precast tower's roof: light concrete; its edges are hidden by the
// parapets, so no outline
const ConcreteRoof: React.FC = () => {
  const r = CONCRETE_ROOF;
  const { geo, tex } = useMemo(
    () => ({ geo: worldUV(boxAt(r.x, [r.y - 0.3, r.y], r.z)), tex: concreteTexture("roof") }),
    [r],
  );
  return (
    <mesh geometry={geo}>
      <meshLambertMaterial map={tex} />
    </mesh>
  );
};

// Elevator roof: single-slope corrugated, low on the west face, ribs running
// down the slope (the walls are part of NewPrecastStructure)
const ElevatorEnclosure: React.FC = () => {
  const e = ELEVATOR;
  const { roof } = useMemo(() => {
    const span = e.z[1] - e.z[0];
    const rise = e.high - e.low;
    const L = Math.hypot(span, rise);
    const w = e.x[1] - e.x[0];
    return {
      roof: { L, w, alpha: Math.atan2(rise, span), tex: corrugatedTexture(w, L, 77) },
    };
  }, [e]);
  return (
    <group>
      <NewPrecastStructure />
      {/* local +y runs down the slope toward the west eave */}
      <group
        position={[(e.x[0] + e.x[1]) / 2, (e.low + e.high) / 2, (e.z[0] + e.z[1]) / 2]}
        rotation={[-(Math.PI / 2 + roof.alpha), 0, 0]}
      >
        <mesh position={[0, 0, e.roofThick + 0.01]}>
          <planeGeometry args={[roof.w, roof.L]} />
          <meshLambertMaterial map={roof.tex} side={THREE.DoubleSide} />
        </mesh>
        <BoxXYZ x={[-roof.w / 2, roof.w / 2]} y={[-roof.L / 2, roof.L / 2]} z={[0, e.roofThick]} color={C.roof} />
      </group>
    </group>
  );
};

// West wall of the north block above the precast roof: brick, stone sill,
// dark corrugated infill set into the old opening, concrete head and end jamb
// (the two columns are PIERS; the roof edge above is WEST_ROOF_EDGE)
const NorthWestWall: React.FC = () => {
  const w = NORTH_WEST_WALL;
  const t = PRECAST_TOWER;
  const top = WEST_ROOF_EDGE.y[0];
  const back: [number, number] = [w.z, w.z + 0.2]; // wall thickness shown, to the core face
  const x: [number, number] = [w.endJamb[1], GX.g9];
  // the infill as real corrugated steel (corrugated.ts): crests at the
  // recess, ribs vertical, the wall's outside toward -z
  const infill = useMemo(
    () =>
      corrugatedSheet(
        w.bays.map(([x0, x1]) => ({ u: [x0, x1] as [number, number], y: [w.sill.top, w.head] as [number, number] })),
        w.corrugation,
        (u, y, n) => [u, y, w.z + w.infillRecess + n],
        (nu, nn) => [nu, 0, nn],
      ),
    [w],
  );
  return (
    <group>
      {/* 3D tan brick under the sill in each bay between the columns */}
      {w.bays.map(([x0, x1], i) => (
        <TanBrickWall
          key={"brick" + i}
          spec={{ plane: "z", face: w.z, out: -1, u: [x0, x1], y: [t.roof, w.brickTop], seed: w.brickSeed + i }}
        />
      ))}
      <BoxXYZ x={x} y={[w.head, top]} z={back} color={C.concrete} />
      <BoxXYZ x={w.endJamb} y={[t.roof, top]} z={back} color={C.concrete} />
      {w.bays.map(([x0, x1], i) => (
        <BoxXYZ key={"sill" + i} x={[x0, x1]} y={[w.brickTop, w.sill.top]} z={[w.z - w.sill.proud, w.z + 0.2]} color={w.sill.color} />
      ))}
      <mesh geometry={infill}>
        <meshLambertMaterial color={w.infillColor} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

export const Massing: React.FC = () => (
  <group>
    {/* Solid cores behind the elevation linework. The main core is built in
        pieces around the dark pocket behind the Speakeasy's broken door
        opening; its top stops under the roof slab so no seam shows there. */}
    {mainCorePieces().map((b, i) => (
      <BoxXYZ key={"core" + i} x={b.x} y={b.y} z={b.z} color={C.brick} />
    ))}
    <SpeakeasyWall />
    <StepWallConcrete />
    <TanBrickWall spec={STEP_WALL_BRICK} />
    <EastDoorBay />
    {/* the wing's inside (its slabs, columns, linings and the Tree Box) */}
    <WingInterior />
    {/* the main building's inside, Level 1 (MainInterior.tsx) */}
    <MainInterior />
    <Windows />
    <BrickFacades />
    <WestConcrete />
    {/* concrete wall columns (pilasters), all faces: PIERS in plan.ts */}
    {PIERS.map((p) => (
      <Prism key={p.name} poly={p.poly} y0={p.y0} y1={p.top} color={C.concrete} precast />
    ))}
    {/* the columns' sides where a PM bay's recess ends at one (PM_PIER_SKINS) */}
    {PM_PIER_SKINS.map((b, i) => (
      <Prism
        key={"pmPier" + i}
        poly={[[b.x[0], b.z[0]], [b.x[1], b.z[0]], [b.x[1], b.z[1]], [b.x[0], b.z[1]]]}
        y0={b.y[0]}
        y1={b.y[1]}
        color={C.concrete}
        precast
      />
    ))}
    {/* tower walls in 3D, layer by layer (A632), open between Level 3 and
        Level 4 */}
    <TowerWall />
    <FishbowlCurtainWall />
    <TowerOpenLevel />
    <EntryVestibule />
    {/* single-slope roof, high on the west, small eaves (4/G160) */}
    <CorrugatedShed
      v={{
        name: "tower roof",
        x: [TOWER.x0, TOWER.x1],
        z: [TOWER.z0, TOWER.z1],
        base: TOWER.eave,
        eave: TOWER.eave,
        ridge: TOWER.ridge,
        axis: "x",
        mat: "metal",
        skin: "corrugated",
        roof: "shed",
        look: "newWhite",
        // the west eave stays short where it passes the central gable's end
        overhang: { start: EAVE, end: EAVE, a: 0.5, b: EAVE },
      }}
    />

    {/* Roofs */}
    {mainRoofSlab().map((b, i) => (
      <BoxXYZ key={"slab" + i} x={b.x} y={b.y} z={b.z} color={C.roof} />
    ))}
    <NorthBand />
    {/* one L-shaped solid (edge + corner cap) so no seams or doubled outlines show */}
    <Prism poly={eastRoofEdgePoly()} y0={EAST_ROOF_EDGE.y[0]} y1={EAST_ROOF_EDGE.y[1]} color={C.precast} precast />
    <Prism poly={westRoofEdgePoly()} y0={WEST_ROOF_EDGE.y[0]} y1={WEST_ROOF_EDGE.y[1]} color={C.precast} precast />
    <Prism poly={southDeckEdgePoly()} y0={SOUTH_DECK_EDGE.y[0]} y1={SOUTH_DECK_EDGE.y[1]} color={C.precast} precast />
    <PrecastTowerTop />
    <SouthDeck />
    <ConcreteRoof />
    {HEAD_HOUSE.map((v) =>
      v.skin === "corrugated" ? (
        <CorrugatedShed
          key={v.name}
          v={v}
          vent={v.name === "HH west shed"}
          eastDoor={v.name === "HH east shed"}
        />
      ) : (
        <GableVolume key={v.name} v={v} />
      ),
    )}
    <ElevatorEnclosure />
    <HgRoofExtension />

    {/* Wing roof deck and its pieces */}
    <Prism poly={WING_POLY} y0={WING_ROOF.y - 0.3} y1={WING_ROOF.y} color={C.deck} holes={WELL_HOLES} />
    <WingRoofGuard />
    <LightWell />
    <RoofVestibule />

    {/* Decks with black guards */}
    {DECKS.map((d) => (
      <group key={d.name}>
        {/* the Level 1 decks stand on the parking lot: solid down to 97'-1"
            (Collin 2026-11-29); the raised ones are 1'-2" slabs */}
        <Slab
          poly={d.poly}
          y={d.y}
          t={d.y <= 0 ? d.y - FINISH_GRADE : 1.2}
          color={C.deck}
          omitEdge={d.y <= 0 ? omitDeckStepsSeam : undefined}
        />
        {(d.rails ?? []).map((r, i) => (
          <Railing key={i} path={r} y={d.y} kind={d.y <= 0 ? "tube" : undefined} />
        ))}
      </group>
    ))}

    <Frame />
    <Rings />
    {STAIRS.map((f, i) => (
      <TubeStairFlight key={i} f={f} />
    ))}
    {STAIR_LANDINGS.map((l) => (
      <group key={l.name}>
        <LandingFrame poly={l.poly} y={l.y} />
        {/* posts on the deck over the edge beams' top flanges */}
        <Railing
          path={insetRail(l.rail, l.poly, STEEL_STAIR.guardCL)}
          y={l.y}
          h={(l.railTop ?? l.y + STAIR.guard) - l.y}
          kind="tube"
          joinEnd={l.railJoinEnd}
        />
      </group>
    ))}
  </group>
);

const WELL_HOLES = [LIGHT_WELL_POLY];

// Wing roof edge (4/G160 NE axon, Collin 2026-11-25): a 6" brick parapet 2' to
// 2'-7" above the roof deck, and behind it (roof side) a black horizontal slat
// guard from the deck up; the brick shows between the slats. Runs on every
// edge except the one against the main building (WING_POLY's closing edge),
// and opens at the north stair's roof access landing.
const [p0, p1, p2, ...pRest] = WING_POLY;
const WING_GUARD_RUNS: XZ[][] = [
  [p0, p1, [GX.g13, NORTH_STAIR_GAP.z0]],
  // its guard starts at the post it shares with the north stair's roof
  // landing guard, STEEL_STAIR.guardCL inside the opening (Collin 2026-11-29)
  [[GX.g13, NORTH_STAIR_GAP.z1 - STEEL_STAIR.guardCL], p2, ...pRest],
];
// shift an open path toward the wing's inside by d (mitered corners)
const insetRun = (path: XZ[], d: number): XZ[] => {
  const n = path.slice(0, -1).map((a, i) => {
    const b = path[i + 1];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (nx * (WING_C[0] - mx) + nz * (WING_C[1] - mz) < 0) { nx = -nx; nz = -nz; }
    return [nx, nz] as XZ;
  });
  return path.map((p, i) => {
    const a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i)];
    const bx = a[0] + b[0], bz = a[1] + b[1];
    const k = d / (1 + a[0] * b[0] + a[1] * b[1]); // miter: bisector scaled
    return [p[0] + bx * k, p[1] + bz * k] as XZ;
  });
};
const WingRoofGuard: React.FC = () => (
  <group>
    {WING_GUARD_RUNS.map((run, i) => {
      // the brick parapet is 3D on every wall now (WingWallBrick, BrickFacades.tsx)
      return (
        <group key={i}>
          {/* slat guard behind (inside) the parapet, roof deck to the guard top */}
          <Railing
            path={insetRun(run, WING_ROOF.guardIn)}
            y={WING_ROOF.y}
            h={WING_ROOF.guardTop - WING_ROOF.y}
            kind="tube" // the tube slat guard here too (Collin 2026-11-29)
            // the second run starts on the post it shares with the north
            // stair's roof landing guard: miter into it
            joinStart={i === 1 ? [GX.g13 - WING_ROOF.guardIn + 1, NORTH_STAIR_GAP.z1 - STEEL_STAIR.guardCL] : undefined}
          />
        </group>
      );
    })}
  </group>
);
const WING_C: XZ = [
  WING_POLY.reduce((s, p) => s + p[0], 0) / WING_POLY.length,
  WING_POLY.reduce((s, p) => s + p[1], 0) / WING_POLY.length,
];

// "The Speakeasy" (A102 L3 plan, 1/G160 NW axon): lap-siding screen walls, a
// storefront under a sloped glass roof, and a 22" access door. All dimensions
// are SPEAKEASY in plan.ts; wall tops and the roof follow speakeasyTop(x).
let sidingTexture: THREE.CanvasTexture | null = null;
const getSidingTexture = () => {
  if (sidingTexture) return sidingTexture;
  const cv = document.createElement("canvas");
  cv.width = 8;
  cv.height = 32;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 8, 32);
  g.fillStyle = "#c9c9c9"; // board shadow toward the lap
  g.fillRect(0, 22, 8, 7);
  g.fillStyle = "#5a5a5a"; // lap line
  g.fillRect(0, 29, 8, 3);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(0.25, 1 / SPEAKEASY.lap); // extrude UVs are in feet: one lap per course
  sidingTexture = t;
  return t;
};

// One siding wall, extruded through its thickness from its OUTER face.
// axis "x": runs along x from a to b, outer face at z = face, thickness toward
// z = face + inward * t; its top follows the sloped plane. axis "z": runs along
// z from a to b, outer face at x = face, thickness toward -x; flat top.
const SidingWall: React.FC<{
  axis: "x" | "z";
  a: number;
  b: number;
  face: number;
  inward?: 1 | -1;
  bottom?: number;
  top?: number; // flat top instead of the sloped plane
}> = ({ axis, a, b, face, inward = 1, bottom, top }) => {
  const s = SPEAKEASY;
  const y0 = bottom ?? s.y0;
  const geo = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(a, y0);
    sh.lineTo(b, y0);
    const yt = (u: number) => top ?? (axis === "x" ? speakeasyTop(u) : speakeasyTop(face));
    sh.lineTo(b, yt(b));
    sh.lineTo(a, yt(a));
    sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth: s.wallT, bevelEnabled: false });
  }, [axis, a, b, face, y0, top, s.wallT]);
  const pos: [number, number, number] =
    axis === "x" ? [0, 0, inward === 1 ? face : face - s.wallT] : [face, 0, 0];
  const rot: [number, number, number] = axis === "x" ? [0, 0, 0] : [0, -Math.PI / 2, 0];
  return (
    <group position={pos} rotation={rot}>
      <mesh geometry={geo}>
        <meshLambertMaterial color={s.sidingColor} map={getSidingTexture()} />
      </mesh>
      <Outline geometry={geo} />
    </group>
  );
};

const RoofVestibule: React.FC = () => {
  const s = SPEAKEASY;
  const x0 = GX.g9;
  const sf = s.storefront;
  const post = 0.3;
  const pitch = Math.atan2(s.roofHigh - s.wallLow, s.outerX - x0);
  // glass roof: building wall -> the short north leg, west wall -> storefront
  const rz0 = s.westZ + s.wallT;
  const rz1 = sf.z;
  const rx1 = s.innerX;
  const roofLen = (rx1 - x0) / Math.cos(pitch);
  const roofMid: [number, number, number] = [
    (x0 + rx1) / 2,
    (speakeasyTop(x0) + speakeasyTop(rx1)) / 2 + 0.1,
    (rz0 + rz1) / 2,
  ];
  const zw = rz1 - rz0;
  // storefront glass along z = sf.z (sloped head) as a shape in x-y
  const eastGlass = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(x0 + PIER.proud, s.y0);
    sh.lineTo(sf.x, s.y0);
    sh.lineTo(sf.x, speakeasyTop(sf.x));
    sh.lineTo(x0 + PIER.proud, speakeasyTop(x0));
    sh.closePath();
    return new THREE.ShapeGeometry(sh);
  }, [x0, sf.x, s.y0]);
  // corner post footprints, flush with both wall faces when post = wallT
  const P = s.post, e = (P - s.wallT) / 2;
  const pW: [number, number] = [s.innerX + e - P, s.innerX + e]; // west wall / north leg
  const pWz: [number, number] = [s.westZ - e, s.westZ - e + P];
  const pNE: [number, number] = [s.outerX + e - P, s.outerX + e]; // on the outer north wall line
  const pDz: [number, number] = [s.doorZ[0] - e, s.doorZ[0] - e + P]; // door wall / outer north
  const pNEz: [number, number] = [s.eastZ + e - P, s.eastZ + e]; // outer north / east
  const thirds = (a: number, b: number) => [0, 1, 2, 3].map((k) => a + ((b - a) * k) / 3);
  return (
    <group>
      {/* siding screen walls, ending at the corner posts */}
      <SidingWall axis="x" a={x0 + PIER.proud} b={pW[0]} face={s.westZ} inward={1} />
      <SidingWall axis="z" a={pWz[1]} b={sf.zN} face={s.innerX} />
      <SidingWall axis="z" a={pDz[1]} b={pNEz[0]} face={s.outerX} />
      <SidingWall axis="x" a={x0} b={pNE[0]} face={s.eastZ} inward={-1} top={s.eastTop} />
      {/* perpendicular door wall: 22" access door, siding above */}
      <BoxXYZ x={[s.innerX, pNE[0]]} y={[s.y0, s.y0 + s.door.h]} z={s.doorZ} color={C.rail} />
      <SidingWall axis="x" a={s.innerX} b={pNE[0]} face={s.doorZ[0]} inward={1} bottom={s.y0 + s.door.h} />
      {/* corner posts */}
      <BoxXYZ x={pW} y={[s.y0, speakeasyTop(pW[1])]} z={pWz} color={s.sidingColor} />
      <BoxXYZ x={pNE} y={[s.y0, speakeasyTop(pNE[1])]} z={pDz} color={s.sidingColor} />
      <BoxXYZ x={pNE} y={[s.y0, speakeasyTop(pNE[1])]} z={pNEz} color={s.sidingColor} />
      {/* storefront, north run (x = sf.x) */}
      <BoxXYZ
        x={[sf.x - 0.05, sf.x + 0.05]}
        y={[s.y0, speakeasyTop(sf.x)]}
        z={[sf.zN, sf.z]}
        color={C.glass}
        lineColor={C.rail}
        opacity={0.75}
      />
      {thirds(sf.zN, sf.z).map((z) => (
        <BoxXYZ
          key={"n" + z}
          x={[sf.x - post / 2, sf.x + post / 2]}
          y={[s.y0, speakeasyTop(sf.x)]}
          z={[z - post / 2, z + post / 2]}
          color={C.rail}
        />
      ))}
      {/* storefront, east run (z = sf.z), back to the building */}
      <mesh geometry={eastGlass} position={[0, 0, sf.z]}>
        <meshBasicMaterial color={C.glass} transparent opacity={0.75} side={THREE.DoubleSide} />
      </mesh>
      {thirds(x0 + PIER.proud + post / 2, sf.x).map((x) => (
        <BoxXYZ
          key={"e" + x}
          x={[x - post / 2, x + post / 2]}
          y={[s.y0, speakeasyTop(x)]}
          z={[sf.z - post / 2, sf.z + post / 2]}
          color={C.rail}
        />
      ))}
      {[s.y0 + 0.15, s.y0 + 3].map((y) => (
        <BoxXYZ key={"sill" + y} x={[x0 + PIER.proud, sf.x]} y={[y - 0.15, y + 0.15]} z={[sf.z - post / 2, sf.z + post / 2]} color={C.rail} />
      ))}
      {[s.y0 + 0.15, s.y0 + 3].map((y) => (
        <BoxXYZ key={"nsill" + y} x={[sf.x - post / 2, sf.x + post / 2]} y={[y - 0.15, y + 0.15]} z={[sf.zN, sf.z]} color={C.rail} />
      ))}
      {/* glass roof + rafters, sloping up to the building */}
      <group position={roofMid} rotation={[0, 0, -pitch]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[roofLen, zw]} />
          <meshBasicMaterial color="#cfe0e6" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        {Array.from({ length: s.bays + 1 }, (_, k) => (
          <mesh key={k} position={[0, 0.15, -zw / 2 + (zw * k) / s.bays]}>
            <boxGeometry args={[roofLen + 0.3, 0.4, 0.3]} />
            <meshLambertMaterial color={C.rail} />
          </mesh>
        ))}
        {/* edge beam over the north leg / storefront */}
        <mesh position={[roofLen / 2, 0.15, 0]}>
          <boxGeometry args={[0.4, 0.5, zw]} />
          <meshLambertMaterial color={C.rail} />
        </mesh>
      </group>
    </group>
  );
};

// Light well under the roof grate: open to the sky through the tree opening.
// Metal bar grate (dark, see-through) over the trapezoid, floor at grade.
let grateTexture: THREE.CanvasTexture | null = null;
const getGrateTexture = () => {
  if (grateTexture) return grateTexture;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 64;
  const g = cv.getContext("2d")!;
  g.clearRect(0, 0, 64, 64);
  g.fillStyle = "#000";
  for (let i = 0; i < 64; i += 8) g.fillRect(i, 0, 4, 64); // bearing bars, ~1 1/2" apart
  for (let i = 0; i < 64; i += 16) g.fillRect(0, i, 64, 4); // cross bars
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  grateTexture = t;
  return t;
};
const LightWell: React.FC = () => {
  const geo = useMemo(() => {
    const s = new THREE.Shape(LIGHT_WELL_POLY.map(([x, z]) => new THREE.Vector2(x, -z)));
    const { x, z, r } = LIGHT_WELL.hole;
    s.holes.push(new THREE.Path().absarc(x, -z, r, 0, Math.PI * 2, false));
    return new THREE.ShapeGeometry(s, 48); // UVs in feet: one texture tile per foot
  }, []);
  const tex = useMemo(() => getGrateTexture().clone(), []);
  const { x, z, r } = LIGHT_WELL.hole;
  return (
    <group>
      {/* grate, flush with the roof */}
      <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, WING_ROOF.y + 0.05, 0]}>
        <meshBasicMaterial map={tex} color={C.rail} transparent alphaTest={0.4} side={THREE.DoubleSide} />
      </mesh>
      {/* steel ring around the tree opening */}
      <mesh position={[x, WING_ROOF.y + 0.1, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[r, r + 0.3, 48]} />
        <meshBasicMaterial color={C.rail} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};
