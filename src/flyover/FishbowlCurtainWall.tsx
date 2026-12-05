// The Fish-Bowl's curtain walls (FISHBOWL_CW in plan.ts; Collin 2026-12-05):
// three OBE Reliance frames (OBE_RELIANCE, after the 3D asset library's
// Reliance Curtainwall - 5.2) on the open level's south, east and north
// sides, two lites each, meeting at the outside corners per Reliance V7515.
// The frames themselves come from the shared Reliance builder (reliance.ts).
import { useMemo } from "react";
import * as THREE from "three";
import { relianceFrame } from "./reliance";
import { Box, boxesGeometry } from "./TanBrick";
import { FISHBOWL_CW as FB, OBE_3000XT as XT, OBE_RELIANCE as R, TOWER, TOWER_OPEN, TOWER_WALL, WINDOW_COLORS as COL } from "./plan";

type Range = [number, number];
const IN = 1 / 12;
const { x0, x1, z0, z1 } = TOWER;

// the frames' cover-face planes
const fc = FB.face * IN;
const xs = x0 + fc; // south
const ze = z1 - fc; // east
const xn = x1 - fc; // north

type Face = "S" | "E" | "N";
// a box on a face: a along the face (world x on the east, world z on the
// sides), d depth in from the cover face, y up
const onFace = (f: Face, a: Range, y: Range, d: Range): { x: Range; y: Range; z: Range } => {
  if (f === "E") return { x: a, y, z: [ze - d[1], ze - d[0]] };
  if (f === "S") return { x: [xs + d[0], xs + d[1]], y, z: a };
  return { x: [xn - d[1], xn - d[0]], y, z: a };
};

const D = R.depth * IN;
const j = R.joint * IN;
const corner = (FB.corner.closure + R.joint) * IN; // the other frame's face to this frame's end

// the frames' heights: on the coping, under the soffit
const fy: Range = [TOWER_OPEN.y0 + TOWER_WALL.cap.t * IN + j, TOWER_OPEN.y1 - TOWER_WALL.soffitT * IN - j];

// each frame's span along its face
const SPANS: Record<Face, Range> = {
  E: [xs + corner, xn - corner],
  S: [z0 + j, ze - corner],
  N: [z0 + j, ze - corner],
};

const build = () => {
  const frame = new THREE.Color(COL.frame);
  const seal = new THREE.Color(XT.colors.sealant);
  const boxes: Box[] = [];
  const panes: Box[] = [];
  const closures: Box[] = [];
  const box = (f: Face, a: Range, y: Range, d: Range, color: THREE.Color, to = boxes) => to.push({ ...onFace(f, a, y, d), color });

  for (const f of ["S", "E", "N"] as Face[]) {
    const [a0, a1] = SPANS[f];
    const [y0, y1] = fy;
    // the frame (reliance.ts): intermediate verticals making equal lites
    const s = R.sight * IN;
    const n = FB.lites;
    const pw = (a1 - a0 - (n + 1) * s) / n;
    const verts: Range[] = [];
    for (let i = 1; i < n; i++) verts.push([a0 + s + i * pw + (i - 1) * s, a0 + s + i * (pw + s)]);
    relianceFrame({ box: (a, y, d, color) => box(f, a, y, d, color), pane: (a, y, d) => box(f, a, y, d, frame, panes) }, [a0, a1], [y0, y1], verts, []);
    // perimeter joints: backer rod and sealant at both faces, head and sill;
    // at the west ends (the building's brick) too
    const yj: Range = [y0 - j, y1 + j];
    for (const d of [[IN / 16, IN / 2], [D - IN / 2, D - IN / 16]] as Range[]) {
      box(f, [a0, a1], [y0 - j, y0], d, seal);
      box(f, [a0, a1], [y1, y1 + j], d, seal);
      if (f !== "E") box(f, [a0 - j, a0], yj, d, seal);
    }
  }

  // the outside corners (V7515): the formed closure wrapping the corner box,
  // its legs turned in along the joints, and the sealant joints to the caps
  const k = FB.corner.closure * IN;
  const t = FB.corner.t * IN;
  const ret = FB.corner.ret * IN;
  const yc: Range = [fy[0] - j, fy[1] + j];
  for (const north of [false, true]) {
    const xc = north ? xn : xs; // the side frame's face
    const sx = north ? -1 : 1; // inward from it
    const xr = (p: number, q: number): Range => (sx > 0 ? [xc + p, xc + q] : [xc - q, xc - p]);
    // leg on the east face, and its turn-in
    closures.push({ x: xr(0, k), y: yc, z: [ze - t, ze], color: frame });
    closures.push({ x: xr(k - t, k), y: yc, z: [ze - ret, ze - t], color: frame });
    // leg on the side face, and its turn-in
    closures.push({ x: xr(0, t), y: yc, z: [ze - k, ze], color: frame });
    closures.push({ x: xr(t, ret), y: yc, z: [ze - k, ze - k + t], color: frame });
    // sealant in the 1/2" joints, on backer rod, just behind the faces
    closures.push({ x: xr(k, k + j), y: yc, z: [ze - IN / 2, ze - IN / 16], color: seal });
    closures.push({ x: xr(IN / 16, IN / 2), y: yc, z: [ze - k - j, ze - k], color: seal });
  }
  return {
    boxes: boxesGeometry([...boxes, ...closures]),
    panes: boxesGeometry(panes),
  };
};

export const FishbowlCurtainWall: React.FC = () => {
  const g = useMemo(build, []);
  return (
    <group name="Fishbowl curtain wall">
      <mesh geometry={g.boxes}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={g.panes}>
        <meshBasicMaterial color={COL.glass} transparent opacity={XT.paneOpacity} depthWrite={false} />
      </mesh>
    </group>
  );
};
