// The Stair 1 tower's exterior walls in 3D, layer by layer (A632 1/ & 2/;
// Collin 2026-12-05). TOWER_WALL in plan.ts holds the layers. Each layer
// wraps the south, east and north faces as one continuous band (the east
// face's piece runs through both corners, the side faces stop against it),
// below the open level (grade to the deck) and above it (Level 4 to the
// eave). Window and door openings are cut through every layer.
import { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { subtractAll, type Box3 } from "./boxes";
import { TOWER_POCKETS } from "./windowGeometry";
import { FINISH_GRADE, STAIR1_NORTH_DOOR, TOWER, TOWER_OPEN, TOWER_WALL } from "./plan";

type Range = [number, number];
const IN = 1 / 12;
const W = TOWER_WALL;
const { x0, x1, z0, z1 } = TOWER;

// depth ranges (feet, from the outside face in)
const layers = (() => {
  let at = 0;
  const next = (t: number): Range => {
    const r: Range = [at, at + t * IN];
    at = r[1];
    return r;
  };
  return {
    panel: next(W.panel),
    cavity: next(W.cavity),
    ci: next(W.ci),
    awb: next(W.awb),
    sheathing: next(W.sheathing),
    stud: next(W.stud),
    gyp: next(W.gyp),
    total: at,
  };
})();
export const TOWER_WALL_DEPTH = layers.total;

// the wall's height bands: Level 1 (the base) up to the open level's floor,
// and Level 4 up. The outer layers (panel, rails, Ci, the air barrier) run
// down past the foundation's top to the base flashing (A632 1/)
const BASE = TOWER_WALL.base;
const bandsFor = (outer: boolean): Range[] => [
  [(BASE.slab + (outer ? BASE.panelStop : BASE.concreteTop)) * IN, TOWER_OPEN.y0],
  [TOWER_OPEN.y1, TOWER.eave],
];
const BANDS = bandsFor(true);

type Face = "S" | "E" | "N";
const FACES: Face[] = ["S", "E", "N"];
// along-face extent of a layer at depth [a, b] on each face
const faceSpan = (f: Face, [a, b]: Range): Range => (f === "E" ? [x0 + a, x1 - a] : [z0, z1 - b]);
// a box on a face: t along the face, n depth from the outside, y up
const faceBox = (f: Face, t: Range, n: Range, y: Range): Box3 => {
  if (f === "E") return { x: t, y, z: [z1 - n[1], z1 - n[0]] };
  if (f === "S") return { x: [x0 + n[0], x0 + n[1]], y, z: t };
  return { x: [x1 - n[1], x1 - n[0]], y, z: t };
};

// openings: the windows' pockets, and the Level 1 north door through the
// whole wall (its own pocket only clears the frame's depth)
const HOLES: Box3[] = [
  ...TOWER_POCKETS,
  {
    x: [x1 - layers.awb[1] - TOWER_WALL.base.foundation * IN - 0.05, x1 + 1],
    y: [STAIR1_NORTH_DOOR.y[0] - 0.05, STAIR1_NORTH_DOOR.y[1] + 0.02],
    z: [Math.min(...STAIR1_NORTH_DOOR.z), Math.max(...STAIR1_NORTH_DOOR.z)],
  },
];

const toGeo = (b: Box3) =>
  new THREE.BoxGeometry(b.x[1] - b.x[0], b.y[1] - b.y[0], b.z[1] - b.z[0]).translate(
    (b.x[0] + b.x[1]) / 2,
    (b.y[0] + b.y[1]) / 2,
    (b.z[0] + b.z[1]) / 2,
  );
const merge = (boxes: Box3[]) => {
  const cut = subtractAll(boxes, HOLES).filter(
    (b) => b.x[1] - b.x[0] > 1e-4 && b.y[1] - b.y[0] > 1e-4 && b.z[1] - b.z[0] > 1e-4,
  );
  if (!cut.length) return null;
  const geos = cut.map((b) => toGeo(b).toNonIndexed());
  return mergeGeometries(geos);
};

// a plain layer: one box per face per band
const sheet = (n: Range, outer = true) =>
  bandsFor(outer).flatMap((y) => FACES.map((f) => faceBox(f, faceSpan(f, n), n, y)));

// cold-formed C studs at 16" o.c. (web + two flanges), batts between
const studsAndBatts = () => {
  const n = layers.stud;
  const T = W.studT * IN;
  const F = W.studFlange * IN;
  const studs: Box3[] = [];
  const batts: Box3[] = [];
  for (const y of bandsFor(false))
    for (const f of FACES) {
      const [u0, u1] = faceSpan(f, n);
      const at: number[] = [];
      for (let u = u0; u < u1 - F; u += W.studOC * IN) at.push(u);
      at.push(u1 - F); // the last stud against the end
      // the far-end stud opens the other way (flanges into the bay)
      at.forEach((u, i) => {
        const last = i === at.length - 1;
        const web: Range = last ? [u + F - T, u + F] : [u, u + T];
        studs.push(faceBox(f, web, n, y));
        studs.push(faceBox(f, [u, u + F], [n[0], n[0] + T], y));
        studs.push(faceBox(f, [u, u + F], [n[1] - T, n[1]], y));
        if (!last) {
          const nextWeb = i + 1 === at.length - 1 ? at[i + 1] + F - T : at[i + 1];
          batts.push(faceBox(f, [u + T, nextWeb], [n[0] + T, n[1] - T], y));
        }
      });
    }
  return { studs, batts };
};

// hat rails across the cavity, 3" tall at 24" o.c.
const rails = () => {
  const n = layers.cavity;
  const out: Box3[] = [];
  for (const [ya, yb] of BANDS)
    for (let y = ya + 0.5; y + W.rail.h * IN < yb; y += W.rail.oc * IN)
      for (const f of FACES) out.push(faceBox(f, faceSpan(f, n), n, [y, y + W.rail.h * IN]));
  return out;
};

// ---- the corrugated panel ------------------------------------------------
// The panel layer's pieces (the face per band, minus the openings) each
// become a corrugated sheet: a sine wave across the face (crests on the
// outside face, troughs 7/8" in), straight up the face. The wave's phase is
// taken from the absolute position along the face, so pieces line up.
const faceU = (f: Face, b: Box3): Range => (f === "E" ? b.x : b.z);
const corrugatedPanel = () => {
  const K = W.corrugation;
  const A = K.depth * IN;
  const p = K.pitch * IN;
  const depth = (u: number) => (A / 2) * (1 - Math.cos((2 * Math.PI * u) / p));
  const slope = (u: number) => ((A / 2) * 2 * Math.PI * Math.sin((2 * Math.PI * u) / p)) / p;
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const put = (f: Face, u: number, y: number) => {
    const n = depth(u);
    // outward normal: across the face against the slope, out of the face
    const s = slope(u);
    const len = Math.hypot(1, s);
    const [nu, nn] = [s / len, -1 / len]; // (along u, along depth n)
    if (f === "E") {
      pos.push(u, y, z1 - n);
      nor.push(nu, 0, -nn);
    } else if (f === "S") {
      pos.push(x0 + n, y, u);
      nor.push(nn, 0, nu);
    } else {
      pos.push(x1 - n, y, u);
      nor.push(-nn, 0, nu);
    }
  };
  for (const y of BANDS)
    for (const f of FACES) {
      const n = layers.panel;
      const pieces = subtractAll([faceBox(f, faceSpan(f, n), n, y)], HOLES);
      for (const b of pieces) {
        const [u0, u1] = faceU(f, b);
        if (u1 - u0 < 1e-4 || b.y[1] - b.y[0] < 1e-4) continue;
        const us = [u0];
        const step = p / K.steps;
        for (let u = Math.ceil(u0 / step + 1e-6) * step; u < u1 - 1e-6; u += step) us.push(u);
        us.push(u1);
        const base = pos.length / 3;
        for (const u of us) {
          put(f, u, b.y[0]);
          put(f, u, b.y[1]);
        }
        for (let i = 0; i < us.length - 1; i++) {
          const a = base + 2 * i;
          idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
};

// flat trim round each opening and on the two outside corners, over the
// panel's cut edges
const panelTrim = () => {
  const R = W.trim;
  const w = R.w * IN;
  const n: Range = [-R.proud * IN, layers.panel[1]];
  const boxes: Box3[] = [];
  const clip = (a: Range, b: Range): Range => [Math.max(a[0], b[0]), Math.min(a[1], b[1])];
  for (const y of BANDS)
    for (const f of FACES) {
      const face = faceBox(f, faceSpan(f, layers.panel), layers.panel, y);
      for (const h of HOLES) {
        const ix = clip(face.x, h.x);
        const iy = clip(face.y, h.y);
        const iz = clip(face.z, h.z);
        if (ix[0] >= ix[1] || iy[0] >= iy[1] || iz[0] >= iz[1]) continue;
        const [a, b] = f === "E" ? ix : iz;
        const [c, d] = iy;
        const span = faceSpan(f, layers.panel);
        const add = (u: Range, yy: Range) => {
          const uu = clip(u, span);
          const yc = clip(yy, y);
          if (uu[0] < uu[1] && yc[0] < yc[1]) boxes.push(faceBox(f, uu, n, yc));
        };
        add([a - w, a], [c - w, d + w]);
        add([b, b + w], [c - w, d + w]);
        add([a, b], [d, d + w]);
        add([a, b], [c - w, c]);
      }
    }
  // outside corners, south-east and north-east: a leg on each face
  const k = R.corner * IN;
  const pr = R.proud * IN;
  for (const y of BANDS) {
    boxes.push({ x: [x0 - pr, x0 + k], y, z: [z1 - layers.panel[1], z1 + pr] });
    boxes.push({ x: [x0 - pr, x0 + layers.panel[1]], y, z: [z1 - k, z1 - layers.panel[1]] });
    boxes.push({ x: [x1 - k, x1 + pr], y, z: [z1 - layers.panel[1], z1 + pr] });
    boxes.push({ x: [x1 - layers.panel[1], x1 + pr], y, z: [z1 - k, z1 - layers.panel[1]] });
  }
  return boxes.length ? mergeGeometries(boxes.map((b) => toGeo(b).toNonIndexed())) : null;
};

export const TowerWall: React.FC = () => {
  const parts = useMemo(() => {
    const L = layers;
    const c = W.colors;
    const { studs, batts } = studsAndBatts();
    const y1 = TOWER_OPEN.y1;
    const soffit: Box3[] = FACES.map((f) =>
      faceBox(f, faceSpan(f, [0, L.total]), [0, L.total], [y1 - W.soffitT * IN, y1]),
    );
    // ---- base (A632 1/)
    const y0 = TOWER_OPEN.y0;
    const stop = (BASE.slab + BASE.panelStop) * IN;
    const shFace = L.awb[1]; // sheathing's outer face = the foundation's face
    const all = (n: Range, y: Range) => FACES.map((f) => faceBox(f, faceSpan(f, n), n, y));
    const foundation = all([shFace, shFace + BASE.foundation * IN], [FINISH_GRADE - 1, (BASE.slab + BASE.concreteTop) * IN]);
    const ci12 = all([shFace - BASE.ci12 * IN, shFace], [FINISH_GRADE - 0.5, stop - BASE.flashT * IN]);
    const out = -BASE.over * IN;
    const flashing = [
      ...all([out, L.awb[0]], [stop - BASE.flashT * IN, stop]),
      ...all([out, out + BASE.flashT * IN], [stop - BASE.drip * IN, stop - BASE.flashT * IN]),
    ];
    // ---- coping on the lower walls' top, at the open level's floor
    const C = W.cap;
    const cap = [
      ...all([-C.over * IN, L.total], [y0, y0 + C.t * IN]),
      ...all([-C.over * IN, -C.over * IN + C.t * IN], [y0 - C.leg * IN, y0]),
    ];
    return [
      { geo: merge(rails()), color: c.rail },
      { geo: merge(sheet(L.ci)), color: c.ci },
      { geo: merge(sheet(L.awb)), color: c.awb },
      { geo: merge(sheet(L.sheathing, false)), color: c.sheathing },
      { geo: merge(studs), color: c.stud },
      { geo: merge(batts), color: c.batt },
      { geo: merge(sheet(L.gyp, false)), color: c.gyp },
      { geo: merge([...soffit, ...flashing, ...cap]), color: c.trim },
      { geo: merge(foundation), color: c.foundation },
      { geo: merge(ci12), color: c.protection },
    ];
  }, []);
  const panel = useMemo(() => corrugatedPanel(), []);
  const trim = useMemo(() => panelTrim(), []);
  return (
    <group>
      <mesh geometry={panel}>
        <meshLambertMaterial color={W.colors.panel} side={THREE.DoubleSide} />
      </mesh>
      {trim && (
        <mesh geometry={trim}>
          <meshLambertMaterial color={W.colors.panel} />
        </mesh>
      )}
      {parts.map(
        (p, i) =>
          p.geo && (
            <mesh key={i} geometry={p.geo}>
              <meshLambertMaterial color={p.color} />
            </mesh>
          ),
      )}
    </group>
  );
};

// ---- floors: a concrete slab on a trapezoidal steel deck pan -------------
// top: the slab's top; x / z: its plan extent. Ribs run along x.
export const slabOnPan = (top: number, x: Range, z: Range, slabIn: number, rib: { depth: number; pitch: number; low: number; high: number }, panT: number) => {
  const bottom = top - slabIn * IN;
  const hi = bottom + rib.depth * IN; // the concrete's underside over the ribs
  // the pan's profile across z, in local shape coords (x = -z world, y)
  const pts: [number, number][] = [];
  const slope = (rib.pitch - rib.low - rib.high) / 2;
  for (let s = z[0]; s < z[1] - 1e-6; s += rib.pitch * IN) {
    const seg: [number, number][] = [
      [s, bottom],
      [s + rib.low * IN, bottom],
      [s + (rib.low + slope) * IN, hi],
      [s + (rib.low + slope + rib.high) * IN, hi],
    ];
    for (const p of seg) if (p[0] < z[1]) pts.push(p);
  }
  pts.push([z[1], pts[pts.length - 1][1]]);
  const t = panT * IN;
  const sh = new THREE.Shape();
  pts.forEach(([zz, y], i) => (i ? sh.lineTo(-zz, y) : sh.moveTo(-zz, y)));
  for (let i = pts.length - 1; i >= 0; i--) sh.lineTo(-pts[i][0], pts[i][1] + t);
  sh.closePath();
  const pan = new THREE.ExtrudeGeometry(sh, { depth: x[1] - x[0], bevelEnabled: false })
    .rotateY(Math.PI / 2)
    .translate(x[0], 0, 0);
  const concrete = toGeo({ x, y: [hi + t, top], z });
  return { pan, concrete };
};
