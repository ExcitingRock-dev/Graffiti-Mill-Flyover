import { useMemo } from "react";
import * as THREE from "three";
import { MAIN, MAIN_BUILT_TO, PIERS, TAN_BRICK, MAIN_EXPOSED_BRICK as X } from "./plan";
import { boxesGeometry, rngFrom, tanBrickShade, tanBrickWallBoxes, type Box } from "./TanBrick";
import { mainCoreOpenings } from "./Massing";
import type { Box3 } from "./boxes";
import { PM_PIER_SKINS, RECESS_POCKETS, THROUGH_KEEP, THROUGH_POCKETS } from "./windowGeometry";

// The main building's outside walls inside, as exposed brick (Collin
// 2026-12-08: "complete the interior side of the exterior walls"; asked brick
// or the drawings' plaster, chose "Exposed brick": the old multi-wythe brick
// (A601 type EXB) cleaned and left bare; first Level 1, then "Do the rest of
// the buildings interiors", so every level up to the Auger roof slab). The old
// core stays as the walls' lining (Massing.tsx); every face of it that the
// rooms or its window pockets look onto gets 3D tan brick, in one bond from
// the Level 1 floor up (the slabs hide where they meet it): the inside faces, the openings' jambs
// (the brick returns, cut units at the edges, never a mortar joint), a
// rowlock on each raised sill and a steel lintel plate under each head.

type Range = [number, number];
const Y: Range = [0, MAIN_BUILT_TO]; // Level 1's floor up to the Auger roof slab
// the concrete columns (PIERS) are solid: no brick on the core faces inside
// them, whose ends showed past a column's side where a PM bay cut the wall
// back (Collin 2026-12-09: "This is a solid pier")
const PIER_BOXES: Box3[] = PIERS.map((p) => ({
  x: [Math.min(...p.poly.map((q) => q[0])), Math.max(...p.poly.map((q) => q[0]))],
  y: [p.y0, p.top],
  z: [Math.min(...p.poly.map((q) => q[1])), Math.max(...p.poly.map((q) => q[1]))],
}));
const EPS = 0.01;
type Face = { plane: "x" | "z"; at: number; out: 1 | -1; u: Range; y: Range };
type Rect = { u: Range; y: Range };

const ix = (a: Range, b: Range): Range | null => {
  const r: Range = [Math.max(a[0], b[0]), Math.min(a[1], b[1])];
  return r[1] - r[0] > 0.02 ? r : null;
};
const cutRect = (r: Rect, h: Rect): Rect[] => {
  const u = ix(r.u, h.u), y = ix(r.y, h.y);
  if (!u || !y) return [r];
  const o: Rect[] = [];
  if (r.u[0] < u[0]) o.push({ u: [r.u[0], u[0]], y: r.y });
  if (u[1] < r.u[1]) o.push({ u: [u[1], r.u[1]], y: r.y });
  if (r.y[0] < y[0]) o.push({ u, y: [r.y[0], y[0]] });
  if (y[1] < r.y[1]) o.push({ u, y: [y[1], r.y[1]] });
  return o;
};
const cutAll = (rs: Rect[], hs: Rect[]) => hs.reduce((acc, h) => acc.flatMap((r) => cutRect(r, h)), rs);

// a box's footprint on a face plane, if it reaches just past it on the face's outward side
const onFace = (b: Box3, f: { plane: "x" | "z"; at: number; out: 1 | -1 }): Rect | null => {
  const n = f.plane === "x" ? b.x : b.z;
  const p = f.at + f.out * EPS;
  if (!(n[0] < p && p < n[1])) return null;
  const u = ix(f.plane === "x" ? b.z : b.x, [-1e9, 1e9]);
  return u ? { u, y: b.y } : null;
};

// a window pocket cut back to the part inside its frame: the pocket runs
// X.behindFrame past the frame's back (windowGeometry.ts windowPocket), the
// rest is the frame and the outside brick's reveal, sill and head. Brick laid
// there ran out through the window to the outside face (Collin 2026-12-08:
// the rowlock's ends showed along the outside sill)
const insideFrame = (p: Box3): Box3 => {
  if (RECESS_POCKETS.has(p)) return p; // a PM bay's recess: its face is the wall's

  const mz = (p.z[0] + p.z[1]) / 2;
  const mx = (p.x[0] + p.x[1]) / 2;
  // which wall it is in: the nearer of the outside walls
  const toZ = Math.min(Math.abs(mz - MAIN.z0), Math.abs(mz - MAIN.z1));
  const toX = Math.min(Math.abs(mx - MAIN.x0), Math.abs(mx - MAIN.x1));
  // (an overhead door's pocket runs right through: only the inside face opens)
  const keep = THROUGH_POCKETS.has(p) ? THROUGH_KEEP : X.behindFrame - X.frameClear;
  if (toZ <= toX) {
    const z: Range = mz < (MAIN.z0 + MAIN.z1) / 2 ? [p.z[1] - keep, p.z[1]] : [p.z[0], p.z[0] + keep];
    return { ...p, z };
  }
  const x: Range = mx < (MAIN.x0 + MAIN.x1) / 2 ? [p.x[1] - keep, p.x[1]] : [p.x[0], p.x[0] + keep];
  return { ...p, x };
};

// the core's faces the levels look onto: vertical faces, and the sills and heads
const exposedFaces = () => {
  const { core, hollow, pockets, filled } = mainCoreOpenings();
  const open = [...hollow, ...pockets.map(insideFrame)];
  const faces: Face[] = [];
  const sills: { x: Range; z: Range; y: number }[] = [];
  const heads: { x: Range; z: Range; y: number }[] = [];
  for (const b of core) {
    const by = ix(b.y, Y);
    if (!by) continue;
    const cands: Face[] = [
      { plane: "x", at: b.x[0], out: -1, u: b.z, y: by },
      { plane: "x", at: b.x[1], out: 1, u: b.z, y: by },
      { plane: "z", at: b.z[0], out: -1, u: b.x, y: by },
      { plane: "z", at: b.z[1], out: 1, u: b.x, y: by },
    ];
    for (const c of cands) {
      const self: Rect = { u: c.u, y: c.y };
      const seen = open.map((o) => onFace(o, c)).filter((r): r is Rect => !!r);
      let parts = seen.flatMap((r) => {
        const u = ix(self.u, r.u), y = ix(self.y, r.y);
        return u && y ? [{ u, y }] : [];
      });
      const shut = [...core, ...filled, ...PM_PIER_SKINS, ...PIER_BOXES].map((o) => onFace(o, c)).filter((r): r is Rect => !!r);
      parts = cutAll(parts, shut);
      // overlapping open boxes: keep each bit once
      const kept: Rect[] = [];
      for (const p of parts) kept.push(...cutAll([p], kept));
      for (const p of kept) if (p.u[1] - p.u[0] > 0.05 && p.y[1] - p.y[0] > 0.05) faces.push({ ...c, ...p });
    }
    // a sill: the box's top, open above, inside the building
    const up = { x: b.x, z: b.z };
    for (const o of open) {
      const x = ix(up.x, o.x), z = ix(up.z, o.z);
      if (!x || !z) continue;
      // (no sill along a PM bay's recess: it starts at the floor)
      if (!RECESS_POCKETS.has(o) && b.y[1] > Y[0] + 0.1 && b.y[1] < Y[1] - 0.1 && o.y[0] <= b.y[1] + EPS && o.y[1] > b.y[1] + 0.1) sills.push({ x, z, y: b.y[1] });
      if (b.y[0] > Y[0] + 0.1 && b.y[0] < Y[1] - 0.1 && o.y[1] >= b.y[0] - EPS && o.y[0] < b.y[0] - 0.1) heads.push({ x, z, y: b.y[0] });
    }
  }
  return { faces, sills, heads };
};

// one plane's faces as one brick wall: its outline, the gaps as holes; each
// face reaches X.proud past its own edges so a return's bricks meet it
const planeWalls = (faces: Face[]) => {
  const groups = new Map<string, Face[]>();
  for (const f of faces) {
    const k = `${f.plane}${f.out}${f.at.toFixed(3)}`;
    groups.set(k, [...(groups.get(k) ?? []), f]);
  }
  const boxes: Box[] = [];
  let seed = X.seed;
  for (const fs of groups.values()) {
    const f0 = fs[0];
    const grown = fs.map((f) => ({ u: [f.u[0] - X.proud, f.u[1] + X.proud] as Range, y: f.y }));
    const u: Range = [Math.min(...grown.map((g) => g.u[0])), Math.max(...grown.map((g) => g.u[1]))];
    const y: Range = [Math.min(...grown.map((g) => g.y[0])), Math.max(...grown.map((g) => g.y[1]))];
    const holes = cutAll([{ u, y }], grown);
    boxes.push(
      ...tanBrickWallBoxes({
        plane: f0.plane,
        face: f0.at + f0.out * X.proud,
        out: f0.out,
        u,
        y,
        holes,
        seed: seed++,
        // one bond for the whole building: courses from the Level 1 floor, head joints on a common grid
        origin: { u: 0, y: 0 },
        bedDepth: X.proud + 0.05,
      }),
    );
  }
  return boxes;
};

// the sill's rowlock: bricks on edge, ends to the room, a course across the sill
const rowlocks = (sills: { x: Range; z: Range; y: number }[]) => {
  const B = TAN_BRICK;
  const rand = rngFrom(X.seed + 500);
  const boxes: Box[] = [];
  const mortar = new THREE.Color(B.mortar);
  for (const s of sills) {
    const alongX = s.x[1] - s.x[0] >= s.z[1] - s.z[0];
    const u = alongX ? s.x : s.z;
    const d = alongX ? s.z : s.x;
    const y: Range = [s.y - X.rowlock, s.y + X.proud];
    const put = (uu: Range, yy: Range, dd: Range, c: THREE.Color): Box =>
      alongX ? { x: uu, y: yy, z: dd, color: c } : { x: dd, y: yy, z: uu, color: c };
    const dd: Range = [d[0] - X.proud - X.sillOver, d[1] + X.proud + X.sillOver];
    boxes.push(put([u[0] - X.proud, u[1] + X.proud], [y[0], y[1] - B.mortarSet], [dd[0] + B.mortarSet, dd[1] - B.mortarSet], mortar));
    for (let a = u[0] - X.proud; a < u[1] + X.proud - 0.05; a += B.h) {
      const b = Math.min(a + B.h, u[1] + X.proud);
      boxes.push(put([a + B.joint / 2, b - B.joint / 2], y, dd, tanBrickShade(rand)));
    }
  }
  return boxes;
};

// a steel plate under each head, past the jambs' brick
const lintels = (heads: { x: Range; z: Range; y: number }[]) => {
  const c = new THREE.Color(X.lintel.color);
  const g = X.proud + 0.01;
  return heads.map<Box>((h) => ({ x: [h.x[0] - g, h.x[1] + g], y: [h.y - X.lintel.t, h.y + 0.01], z: [h.z[0] - g, h.z[1] + g], color: c }));
};

export const MainExposedBrick: React.FC = () => {
  const geo = useMemo(() => {
    const { faces, sills, heads } = exposedFaces();
    return boxesGeometry([...planeWalls(faces), ...rowlocks(sills), ...lintels(heads)]);
  }, []);
  return (
    <mesh geometry={geo} name="MainExposedBrick">
      <meshLambertMaterial vertexColors />
    </mesh>
  );
};
