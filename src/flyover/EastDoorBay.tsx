import { useMemo } from "react";
import * as THREE from "three";
import { EAST_DOOR_BAY as D, DoorBayOpening, MAIN_EXPOSED_BRICK, MAIN, MAIN_L1, OHD_DETAIL, TAN_BRICK } from "./plan";
import { OHD_COL, ohdBoxes, ohdDoorD, ohdRough } from "./overheadDoor";
import { Box, boxesGeometry, TanBrickWall, TanBrickWallSpec } from "./TanBrick";

// The east overhead-door bay, grid 3-4 (EAST_DOOR_BAY in plan.ts; 2, 3, 4/A640).
// Exterior is +z. From the outside in: brick face at D.face, 12" of brick and
// the exposed brick inside it, the HSS jamb/head tube on that inside face, the
// door track, then the glazed sectional door (4/A640; overheadDoor.ts).

type Range = [number, number];
const F = D.face;
// above grade the sill slab sits this far under the level's floor, which laps
// over it inside the door: at 0.003 the two tops still flickered (Collin
// 2026-12-09: "search for and repair coplanar issues")
const SILL_DROP = 0.02;
const COL = {
  steel: OHD_COL.steel,
  guard: "#2f3134", // guardrail posts and rails: dark, against the grey casing
  cable: "#a7aaad", // stainless strand
  concrete: "#bebdb8",
};
const c = (hex: string) => new THREE.Color(hex);
const box = (x: Range, y: Range, z: Range, color: string): Box => ({ x, y, z, color: c(color) });
// the built levels' glass is clear (MainInterior.tsx; Collin 2026-12-03)
const CLEAR_GLASS = new WeakSet<Box>();
const CLEAR_OPACITY = 0.22; // as the windows' (Windows.tsx)

// rough opening: clear opening plus the casing plate each side and at the head
const rough = (o: DoorBayOpening) => {
  const r = ohdRough(o.x, o.y);
  return { x: r.a, y: r.y };
};

export const EAST_DOOR_BRICK: TanBrickWallSpec = {
  plane: "z",
  face: F,
  out: 1,
  u: D.x,
  y: D.y,
  seed: D.brickSeed,
  holes: D.openings.map((o) => {
    const r = rough(o);
    return { u: r.x, y: r.y };
  }),
};

// the wall's inside face: exposed brick like the rest of the wall inside
// (Collin 2026-12-08: the bay's inside was left as the back of the face
// brick's mortar bed; then "Match the wall ... It's the same type of wall"):
// in the plane of Level 1's exposed brick (MainExposedBrick.tsx) and on its
// bond, its bed running back to meet the face brick's. It stops short of the
// lining's brick each side by that brick's reach past the lining's end, and
// opens at each door's rough opening: the door's steel jamb and head stand on
// this face (4/A640, Collin 2026-12-08), the casing lining the opening to it.
export const EAST_DOOR_INNER_FACE = MAIN.z1 - MAIN_L1.lining - MAIN_EXPOSED_BRICK.proud;
// the door leaf's depth (world z)
const DOOR_Z = ohdDoorD(EAST_DOOR_INNER_FACE - F).map((d) => F + d) as Range;
export const EAST_DOOR_INNER_BRICK: TanBrickWallSpec = {
  plane: "z",
  face: EAST_DOOR_INNER_FACE,
  out: -1,
  u: [D.x[0] + MAIN_EXPOSED_BRICK.proud, D.x[1] - MAIN_EXPOSED_BRICK.proud],
  y: D.y,
  seed: D.brickSeed + 1,
  origin: { u: 0, y: 0 },
  holes: D.openings.map((o) => {
    const r = rough(o);
    return { u: r.x, y: r.y };
  }),
  bedDepth: F - (TAN_BRICK.depth + 0.1) - EAST_DOOR_INNER_FACE,
};
export const EAST_DOOR_BAY_CUT = {
  x: D.x,
  y: D.y,
  z: [DOOR_Z[0] - 0.2, F + 0.5] as Range,
};

const openingBoxes = (o: DoorBayOpening): Box[] => {
  const out: Box[] = [];
  const { leg } = OHD_DETAIL.casing;
  const r = rough(o);
  const [x0, x1] = o.x;
  const [y0] = o.y;

  // concrete floor slab at the sill, from the door out to the back of the
  // face brick (the brick course under the opening is the sill's outer edge)
  // At grade there is no brick under the opening: the slab runs out to the
  // face to meet the sidewalk
  const atGrade = y0 <= D.y[0];
  out.push(
    box(r.x, [y0 - D.sill, atGrade ? y0 : y0 - SILL_DROP], [EAST_DOOR_BAY_CUT.z[0], atGrade ? F : F - TAN_BRICK.depth - 0.01], COL.concrete),
  );

  // casing, steel jamb and head, track and door (4/A640), in local d =
  // z - F; the jamb on the exposed brick's inside face
  const det = ohdBoxes({ a: o.x, y: o.y, face: 0, inner: EAST_DOOR_INNER_FACE - F, cols: o.infill === "ohd" ? (o.cols ?? 4) : 1, rows: o.infill === "ohd" ? undefined : 1, header: o.header });
  const shift = (bx: Box): Box => ({ ...bx, z: [bx.z[0] + F, bx.z[1] + F] });
  out.push(...det.boxes.map(shift));
  for (const g of det.glass.map(shift)) {
    CLEAR_GLASS.add(g);
    out.push(g);
  }

  // steel channel header on the face: web against the brick, flanges (legs)
  // pointing out, bolted through the web at 16" o.c. (3/A640)
  if (o.header) {
    const h = D.header;
    const hx: Range = [r.x[0] - leg - h.past, r.x[1] + leg + h.past];
    const hy: Range = [r.y[1], r.y[1] + h.h];
    out.push(box(hx, hy, [F, F + h.plate], COL.steel)); // web
    out.push(box(hx, [hy[0], hy[0] + h.plate], [F, F + h.proud], COL.steel)); // flanges
    out.push(box(hx, [hy[1] - h.plate, hy[1]], [F, F + h.proud], COL.steel));
    const len = hx[1] - hx[0];
    const n = Math.floor(len / h.boltPitch);
    const start = hx[0] + (len - (n - 1) * h.boltPitch) / 2;
    const by = (hy[0] + hy[1]) / 2;
    for (let i = 0; i < n; i++) {
      const bx = start + i * h.boltPitch;
      out.push(box([bx - 0.04, bx + 0.04], [by - 0.04, by + 0.04], [F + h.plate, F + h.plate + 0.05], COL.steel)); // bolt head
    }
  }

  if (o.guard === false) return out;
  // 42" cable guardrail standing in the opening, just behind the face
  const g = D.guard;
  const gz: Range = [F - g.set - g.tube / 2, F - g.set + g.tube / 2];
  const gx: Range = [x0, x1];
  const width = gx[1] - gx[0];
  const bays = Math.max(1, Math.ceil(width / g.postMax - 1e-6));
  for (let i = 0; i <= bays; i++) {
    const u = gx[0] + g.tube / 2 + ((width - g.tube) * i) / bays;
    out.push(box([u - g.tube / 2, u + g.tube / 2], [y0, y0 + g.h - g.tube], gz, COL.guard));
    out.push(box([u - 0.2, u + 0.2], [y0, y0 + 0.03], [gz[0] - 0.12, gz[1] + 0.05], COL.guard)); // base plate
  }
  out.push(box(gx, [y0 + g.h - g.tube, y0 + g.h], gz, COL.guard)); // top rail
  const btm: Range = [y0 + g.bottomRail, y0 + g.bottomRail + g.tube];
  out.push(box(gx, btm, gz, COL.guard)); // bottom rail
  const zc = (gz[0] + gz[1]) / 2;
  for (let v = btm[1] + g.cablePitch; v < y0 + g.h - g.tube - 0.05; v += g.cablePitch) {
    out.push(box(gx, [v - g.cable / 2, v + g.cable / 2], [zc - g.cable / 2, zc + g.cable / 2], COL.cable));
  }
  return out;
};

export const EastDoorBay: React.FC = () => {
  const { geo, clear } = useMemo(() => {
    const all = D.openings.flatMap(openingBoxes);
    return { geo: boxesGeometry(all.filter((b) => !CLEAR_GLASS.has(b))), clear: all.filter((b) => CLEAR_GLASS.has(b)) };
  }, []);
  return (
    <group name="EastDoorBay">
      <TanBrickWall spec={EAST_DOOR_BRICK} />
      <TanBrickWall spec={EAST_DOOR_INNER_BRICK} />
      <mesh geometry={geo}>
        <meshLambertMaterial vertexColors />
      </mesh>
      {clear.map((b, i) => (
        <mesh key={i} position={[(b.x[0] + b.x[1]) / 2, (b.y[0] + b.y[1]) / 2, (b.z[0] + b.z[1]) / 2]}>
          <boxGeometry args={[b.x[1] - b.x[0], b.y[1] - b.y[0], b.z[1] - b.z[0]]} />
          <meshBasicMaterial color={b.color} transparent opacity={CLEAR_OPACITY} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};
