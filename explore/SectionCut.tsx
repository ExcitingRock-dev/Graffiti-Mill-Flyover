import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";
import { BUILDING_LIFT, H, MAIN, MAIN_L1, MAIN_ROOF_SLAB, SOUTH_DECK } from "../src/flyover/plan";

// Floor-plan view: one horizontal clipping plane through the whole scene hides
// everything above the cut, like an architect's plan cut (Collin 2026-12-05).
// The cut sits just under the ceiling (the underside of the slab above), so
// every wall and opening shows full height and only the slab above is hidden
// (Collin 2026-12-05). L5 runs up to the E6 slab: its double-height room is
// open through L5.5; its ceiling there is the South Deck slab, deeper than the
// interior slabs, so L5 and L5.5 cut under that. E6's ceiling is the underside of the Auger roof slab.
const CUT_UNDER_CEILING = 0.1;
const slab = MAIN_L1.slab;

// heights above Level 1 (100'-0"); the Lower Level isn't modeled inside
export const LEVELS: { name: string; floor: number; ceiling: number }[] = [
  { name: "L1", floor: 0, ceiling: H.l2 - slab },
  { name: "L2", floor: H.l2, ceiling: H.l3 - slab },
  { name: "L3", floor: H.l3, ceiling: H.l4 - slab },
  { name: "L4", floor: H.l4, ceiling: H.l5 - slab },
  { name: "L5", floor: H.l5, ceiling: H.e6 - SOUTH_DECK.slab },
  { name: "L5.5", floor: H.l55, ceiling: H.e6 - SOUTH_DECK.slab },
  { name: "E6", floor: H.e6, ceiling: H.auger - MAIN_ROOF_SLAB },
];
type Level = (typeof LEVELS)[number];

// world y of the cut for a level
export const cutHeight = (l: Level) => BUILDING_LIFT + l.ceiling - CUT_UNDER_CEILING;

// camera for a level: straight down over the main block, its long side across
// the screen (north, +x, to the right; west up), backed off far enough that
// the whole block plus PLAN_MARGIN fits the window
const PLAN_MARGIN = 8;
const PLAN_FOV = 50; // matches the explorer camera
export const planView = (l: Level, aspect: number) => {
  const cx = (MAIN.x0 + MAIN.x1) / 2;
  const cz = (MAIN.z0 + MAIN.z1) / 2;
  const halfAcross = (MAIN.x1 - MAIN.x0) / 2 + PLAN_MARGIN;
  const halfUp = (MAIN.z1 - MAIN.z0) / 2 + PLAN_MARGIN;
  const t = Math.tan(THREE.MathUtils.degToRad(PLAN_FOV / 2));
  const dist = Math.max(halfUp / t, halfAcross / (t * aspect));
  const y = BUILDING_LIFT + l.floor;
  return {
    pos: [cx, y + dist, cz + 0.01] as [number, number, number],
    look: [cx, y, cz] as [number, number, number],
  };
};

// Sets (or clears) the renderer-wide clipping plane. cutY null = whole building.
export const SectionCut: React.FC<{ cutY: number | null }> = ({ cutY }) => {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    // keeps points where -y + cutY >= 0, i.e. below the cut
    gl.clippingPlanes = cutY === null ? [] : [new THREE.Plane(new THREE.Vector3(0, -1, 0), cutY)];
    invalidate();
    return () => {
      gl.clippingPlanes = [];
    };
  }, [gl, cutY, invalidate]);
  return null;
};
