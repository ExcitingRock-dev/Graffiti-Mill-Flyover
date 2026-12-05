// The Fish-Bowl's curtain walls (FISHBOWL_CW in plan.ts; Collin 2026-12-05):
// three OBE Reliance frames (OBE_RELIANCE, after the 3D asset library's
// Reliance Curtainwall - 5.2) on the open level's south, east and north
// sides, two lites each, meeting at the outside corners per Reliance V7515.
// Every member is built from its section: snap cover, nose, tube; the glass
// is two panes on a spacer between gasket bands.
import { useMemo } from "react";
import * as THREE from "three";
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

const s = R.sight * IN;
const D = R.depth * IN;
const cd = R.cover * IN;
const ge = R.gasket * IN;
const tg = R.pane * IN;
const air = R.air * IN;
const u0 = cd + ge; // glass front face
const u1 = u0 + 2 * tg + air; // glass back face
const ut = u1 + ge; // tube face
const wn = R.nose * IN;
const pk = (s - wn) / 2; // a member's edge to its nose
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
  const gasket = new THREE.Color(XT.colors.gasket);
  const spacer = new THREE.Color(XT.colors.spacer);
  const seal = new THREE.Color(XT.colors.sealant);
  const boxes: Box[] = [];
  const panes: Box[] = [];
  const closures: Box[] = [];
  const box = (f: Face, a: Range, y: Range, d: Range, color: THREE.Color, to = boxes) => to.push({ ...onFace(f, a, y, d), color });

  for (const f of ["S", "E", "N"] as Face[]) {
    const [a0, a1] = SPANS[f];
    const [y0, y1] = fy;
    const member = (a: Range, y: Range, ca: Range, cy: Range) => {
      box(f, a, y, [0, cd], frame);
      box(f, ca, cy, [cd, ut], frame);
      box(f, a, y, [ut, D], frame);
    };
    const ai: Range = [a0 + s, a1 - s];
    const yi: Range = [y0 + s, y1 - s];
    // jambs full height, head and sill between them
    member([a0, ai[0]], [y0, y1], [a0, ai[0] - pk], [y0, y1]);
    member([ai[1], a1], [y0, y1], [ai[1] + pk, a1], [y0, y1]);
    member(ai, [y1 - s, y1], ai, [y1 - s + pk, y1]);
    member(ai, [y0, y0 + s], ai, [y0, y0 + s - pk]);
    // intermediate verticals: equal lites
    const n = FB.lites;
    const pw = (ai[1] - ai[0] - (n - 1) * s) / n;
    const lites: Range[] = [];
    for (let i = 0; i < n; i++) {
      const l0 = ai[0] + i * (pw + s);
      lites.push([l0, l0 + pw]);
      if (i > 0) {
        const m: Range = [l0 - s, l0];
        member(m, yi, [m[0] + pk, m[1] - pk], yi);
      }
    }
    // glass: two panes on a spacer, gasket bands front and back
    const e = R.edge * IN;
    const ws = R.spacer * IN;
    const gw = R.gasketBand * IN;
    const gp = R.gasketLip * IN;
    const wh = R.weep.w * IN;
    for (const [l0, l1] of lites) {
      const pa: Range = [l0 - e, l1 + e];
      const py: Range = [yi[0] - e, yi[1] + e];
      box(f, pa, py, [u0, u0 + tg], frame, panes);
      box(f, pa, py, [u1 - tg, u1], frame, panes);
      const ad: Range = [u0 + tg, u1 - tg];
      box(f, [pa[0], pa[0] + ws], py, ad, spacer);
      box(f, [pa[1] - ws, pa[1]], py, ad, spacer);
      box(f, pa, [py[0], py[0] + ws], ad, spacer);
      box(f, pa, [py[1] - ws, py[1]], ad, spacer);
      for (const d of [[cd, u0], [u1, ut]] as Range[]) {
        box(f, [l0 - gw, l0 + gp], [yi[0] - gw, yi[1] + gw], d, gasket);
        box(f, [l1 - gp, l1 + gw], [yi[0] - gw, yi[1] + gw], d, gasket);
        box(f, [l0, l1], [yi[0] - gw, yi[0] + gp], d, gasket);
        box(f, [l0, l1], [yi[1] - gp, yi[1] + gw], d, gasket);
      }
      // zone glazing: two weep slots in the sill cover's face
      const wy: Range = [y0 + IN / 4 - R.weep.h * IN / 2, y0 + IN / 4 + R.weep.h * IN / 2];
      for (const wa of [l0 + R.weep.fromEnd * IN, l1 - R.weep.fromEnd * IN]) box(f, [wa - wh / 2, wa + wh / 2], wy, [-0.002, 0], gasket);
    }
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
