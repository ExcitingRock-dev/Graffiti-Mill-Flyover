import type { CorrugatedLook } from "./Sheds";

// 3D geometry of the East Building, from the GM Window Order Plan Set (10/9/2026):
// G160 axons, A100-A106 plans, A140 roof plan, 401-403 elevations.
// World units are FEET. y = 0 is Level 1 (100'-0"). x runs grid 1 -> 13
// (true south -> true north). z: grid A = 0, + is true east, grid K = -62.

export type XZ = [number, number];

export const GX = {
  g1: 0,
  g2: 16.07,
  g3: 37.1,
  g4: 57.1,
  g5: 76.4,
  g6: 87.4,
  g7: 97.4,
  g8: 107.4,
  g9: 118.44,
  g10: 139.7,
  g11: 160.7,
  g12: 181.7,
  g13: 202.67,
};
export const GZ = {
  A: 0,
  B: -6,
  C: -16,
  D: -21.6,
  E: -26,
  F: -34,
  G: -43,
  H: -44.9,
  J: -51.6,
  K: -62,
};

// Heights above Level 1 (ft)
export const H = {
  l2: 12, // 112'
  l3: 24, // 124'
  l4: 38, // 138'
  l5: 52, // 152' (A403 sills at grid 3-4)
  l55: 61, // 161' Level 5.5, the mezzanine (A106 section; Collin 2026-12-03)
  e6: 70.0, // Level E6 (170'-0"): the Level 6 South Deck (A402, 3/G160)
  auger: 77, // 177'-0"
  wingParapet: 27.5,
};

// ---- Main block (5 stories + E6) ------------------------------------------
export const MAIN = { x0: GX.g2, x1: GX.g9, z0: GZ.K, z1: GZ.B, top: H.auger };
// the Auger roof slab: rests on the columns and runs out flush with their outer
// faces on the south (x0) and west (z0) edges (Collin 2026-11-26)
export const MAIN_ROOF_SLAB = 0.5;

// ---- Roof over the north end (grid 7-9, above the Speakeasy) ---------------
// Collin 2026-11-26 from 4/G160 NE axon + 1/G160 NW axon, measured on A402
// north, A403 east, A401 west and the A140 roof plan:
// - the masonry stops at the first roofline, 170'-0" (A403 brick top, A402 band
//   bottom); two gabled metal sheds sit on it
// - the north face is capped by a slightly pitched stone (speckled precast)
//   band: flat bottom at 170'-0", 172'-9" at the ends, 175'-0" at the peak over
//   the middle column; it projects past the face and overhangs both ends
// - the precast tower (grid 7-9 x K to the shed wall) tops out at 154'-0"; the
//   massing above it does not exist (the elevation's background linework there
//   had been painted black)
export const NORTH_ROOFLINE = 70.0;
// underside of the 8" east roof edge: the east columns stop here
export const EAST_EDGE_UNDERSIDE = NORTH_ROOFLINE - 0.67;
export const NORTH_BAND = {
  z: [-5.3, -47.7] as [number, number], // overhangs the walls at z -6 and -46.3 (A402)
  bottom: NORTH_ROOFLINE,
  endTop: 72.7,
  peakTop: 75.0,
  peakZ: -25.85,
  proud: 0.9, // projection past the north face
  back: 0.3, // into the wall
};
// the 170' roofline on the east face: a precast edge standing proud of the
// wall, its face flush with the stone band's east butt end (Collin 2026-11-26).
// Runs from the stair tower under the band's end, out flush with the band's
// north face; the sheds sit on top of it. At the NE corner it widens into a cap
// over the corner column, so the column tops out under it (no shared planes).
export const EAST_ROOF_EDGE = {
  x: [87.7, GX.g9 + NORTH_BAND.proud] as [number, number], // TOWER.x1 to the band's face
  y: [EAST_EDGE_UNDERSIDE, NORTH_ROOFLINE] as [number, number], // 8" thick
  z: [GZ.B - 0.3, NORTH_BAND.z[0]] as [number, number], // into the wall, out to the band's end
  // over the 1.5 ft corner column: the edge's north face runs on to z[0], the
  // column's west face (x[1] is only the column's own face, PIER.proud 0.3)
  cornerCap: { x: [GX.g9 - 1.5, GX.g9 + 0.3] as [number, number], z: [GZ.B - 1.5, GZ.B + 0.3] as [number, number] },
};

export const PRECAST_TOWER = {
  x: [94.6, GX.g9] as [number, number], // A140: parapet to the elevator enclosure wall
  z: [GZ.K, -46.3] as [number, number], // to the west shed's wall
  top: 54.0, // 154'-0" parapet top (A402, A401)
  roof: 53.0,
  parapetT: 0.67,
};
// The New Precast Structure (Collin 2026-11-26): the precast tower plus the
// elevator shaft and stair beside it, grid 5 to grid 9. One concrete skin
// (concrete.ts) from grade to the roofs, no horizontal seams; its walls stand
// `skin` proud of the grid lines so the north and west faces meet in one clean
// 90-degree corner. Only the drawing's windows are laid over it.
export const NEW_PRECAST = {
  x: [75.6, GX.g9] as [number, number], // grid 5 to grid 9
  skin: 0.1,
  grade: -1.2,
};
// Openings in the two corrugated sheds (A402 north, A403 east)
export const NORTH_SHEDS = {
  // north gable of the west shed, the box with an X just above the stone band:
  // a louvered vent recessed 2" (Collin 2026-11-26)
  vent: { z: [-43.3, -40.3] as [number, number], y: [75.26, 77.11] as [number, number], recess: 2 / 12 },
  // east shed, east wall: new sectional overhead door replacing the blown-out one
  // (horizontal-panel box on A403, 10'-0" x 10'-8" on the roofline)
  door: { x: [105.8, 115.8] as [number, number], y: [70.3, 81.0] as [number, number], color: "#cfcdc6" },
  // no glazed enclosure at the east wall's south end, despite the A403 note: that
  // wall stays weathered corrugated steel (Collin 2026-11-26)
  roofThick: 0.25,
};
// the north block's west wall above the precast roof (A401 + 1/G160, Collin
// 2026-11-26): brick to 161'-6", a 6" tan stone sill, then the old window
// opening to 167'-0", filled with framing and new dark corrugated panel set 1"
// into the opening; a concrete head up to the roof edge. Two columns (NW corner,
// grid 7) stop under the roof edge; past grid 7 a narrow bay and the end jamb
// at the elevator enclosure.
export const NORTH_WEST_WALL = {
  z: PRECAST_TOWER.z[1], // wall face; outward is -z
  brickTop: 61.5,
  sill: { top: 62.0, proud: 2 / 12, color: "#d3c29a" }, // typical: 2" past the wall
  brickSeed: 23, // 3D tan brick below the sill, between the columns (Collin 2026-11-27)
  head: 67.0,
  infillRecess: 1 / 12,
  // the infill in real 3D corrugated steel (Collin 2026-12-05: "make this a
  // 3D corrugated steel texture"): the tower panel's profile, 7/8" deep at a
  // 3" pitch, ribs vertical, in the dark panel's color (the newDark look)
  corrugation: { depth: 7 / 8, pitch: 3, steps: 12 },
  infillColor: "#585754",
  columns: [
    { name: "north block west, NW corner", x: [GX.g9 - 1.4, GX.g9] as [number, number] },
    { name: "north block west, grid 7", x: [96.66, 98.5] as [number, number] },
  ],
  bays: [
    [98.5, GX.g9 - 1.4],
    [95.45, 96.66],
  ] as [number, number][],
  endJamb: [PRECAST_TOWER.x[0], 95.45] as [number, number],
};
// same 8" roof edge as the east side, along this west wall: from the elevator
// enclosure out flush with the band's north face, its west face flush with the
// band's west butt end (Collin 2026-11-26)
export const WEST_ROOF_EDGE = {
  x: [PRECAST_TOWER.x[0], GX.g9 + NORTH_BAND.proud] as [number, number],
  y: EAST_ROOF_EDGE.y,
  z: [NORTH_BAND.z[1], PRECAST_TOWER.z[1] + 0.3] as [number, number], // band's end, into the wall
  // as on the east side: over the NW corner column the edge widens east to the
  // column's east side, so the column tops out under it (Collin 2026-11-26)
  cornerCap: { x0: NORTH_WEST_WALL.columns[0].x[0], z1: -44.1 },
};

// Stair 1 tower with the round windows; gable roof, ridge along x
export const TOWER = {
  x0: 69.2,
  x1: 87.7,
  z0: -6.0,
  z1: 8.8,
  // single-slope roof (4/G160, A402): high on the west side (z0) at the
  // ridge, falling to the eave on the east face
  eave: 94.5,
  ridge: 99.2,
};

// Level 1 door into the Stair 1 tower on its north face (TOWER.x1, outside
// +x; Collin 2026-12-05, per the floor plans): a typical HM door (HM_DOOR,
// 3'-0" x 7'-0" leaf in its 2" frame), A910 type Flush (a solid flush leaf, no
// glass), right hand reverse (hinged on the right seen from outside, out-
// swinging). z: where Collin marked it on the model
export const STAIR1_NORTH_DOOR = {
  z: [-1.23, -1.23 - (3 + 4 / 12)] as [number, number], // frame outside to outside
  y: [0, 7 + 2 / 12] as [number, number],
  hinge: "right" as const,
};

// Open observation level in the tower, Level 3 -> Level 4 (403 true east,
// 402 true south, 3/G160). Open on the south, east and north sides; the back
// is the building's east wall with a door in. Mesh guard on the three open
// sides, steel corner columns, a beam band under the upper tower, X-bracing.
export const TOWER_OPEN = {
  y0: H.l3, // deck at 124'-0"
  y1: H.l4, // upper tower starts at 138'-0"
  slab: 1.2,
  // the "band" under the upper tower is a ring of I-beams framing into the
  // columns (Collin 2026-12-05), taken as W24x55 (~2' deep like the 403 band),
  // tops at Level 4
  beam: { d: 23.57 / 12, bf: 7.01 / 12, tf: 0.505 / 12, tw: 0.395 / 12 },
  // The "Fish-Bowl" (Collin 2026-12-05, from the floor plan): no guard; the
  // corner columns are wide flanges (taken as W10x49), flanges running along
  // z (east-west), web along x; the steel and its bracing set back from the
  // open faces (south, east, north) by `setback`; the back pair stands on
  // the building's brick face as before
  column: { d: 9.98 / 12, bf: 10.0 / 12, tf: 0.56 / 12, tw: 0.34 / 12 },
  // was 10" (Collin 2026-12-05); moved to 12" so the tower's stud walls
  // (TOWER_WALL, ~9.8" thick) pass outside the columns (Collin 2026-12-05:
  // "closer to 12" to 14"")
  setback: 12 / 12,
  // bracing (Collin 2026-12-05): 2" round steel tube, each end welded to the
  // face of the I-beam it meets; where two cross, one passes in front of the
  // other (the south-low -> north-high one in front, on the east face)
  brace: 2 / 12,
  // the opening from the building: ~4'-0" in the brick wall north of grid 5,
  // right under doors ST1-4 and ST1-5 (Collin 2026-12-05, per 4/A722 and
  // A102 Level 3; measured, not dimensioned). The plans draw no door leaf.
  door: { x: [81.3, 85.2] as [number, number], h: 7.5 },
};

// The Stair 1 tower's walls in 3D (Collin 2026-12-05), from A632 1/ & 2/
// ("Base of wall at tower", 3" = 1'-0", measured). Layers from the outside
// face in, inches: PM4 corrugated metal panel, a clip-and-rail cavity,
// continuous mineral-wool insulation (Ci), air & water barrier on glass-mat
// sheathing, 3-5/8" cold-formed steel studs with batts, gypsum board. The
// studs run outside the tower's steel columns. Colors are placeholders
// except the panel (new white corrugated, Collin 2026-11-26).
export const TOWER_WALL = {
  panel: 1,
  cavity: 7 / 8,
  ci: 3,
  awb: 1 / 16,
  sheathing: 5 / 8,
  stud: 3 + 5 / 8,
  gyp: 5 / 8,
  studFlange: 1 + 5 / 8,
  studT: 1 / 16, // drawn a little heavier than 18 ga so it reads
  studOC: 16,
  rail: { h: 3, oc: 24 }, // horizontal hat rails in the cavity (panels run vertical)
  // the PM4 panel in real 3D (Collin 2026-12-05: "give it depth"): a sine
  // corrugation, 7/8" deep at the 3" pitch the old texture drew, ribs
  // running vertical; flat trim 1-1/2" wide frames every opening and wraps
  // the two outside corners (3" each way), standing 1/8" proud of the crests
  corrugation: { depth: 7 / 8, pitch: 3, steps: 12 },
  trim: { w: 1.5, corner: 3, proud: 1 / 8 },
  // trim closing the wall's underside over the open level
  soffitT: 1 / 8,
  // the base, A632 1/ (Collin 2026-12-05: "start with the wall base"), inches
  // above the exterior slab, which here is the Level 1 walkway deck round the
  // tower (DECKS "L1 south + east deck", at Level 1): the studs, sheathing and
  // gypsum stand on the concrete foundation wall, its top 1'-0" above the
  // slab and its outer face on the sheathing's face; the panel, rails and Ci
  // carry on down past it and stop 2" above the slab on a base flashing / Ci
  // starter with a hemmed drip. Below the flashing, 2" rigid insulation
  // ('CI12') with protection board on the foundation, down past grade.
  // (2/A632, the concrete curb with a sloped cap, is the other base
  // condition; which face takes which is not keyed in the 040 set.)
  base: { slab: 0, concreteTop: 12, panelStop: 2, foundation: 12, ci12: 2, flashT: 1 / 16, drip: 1.5, over: 1 / 2 },
  // the lower walls rise to the open level's floor (Collin 2026-12-05) and
  // take a prefinished metal coping: top plate with a drip leg outside
  cap: { t: 1 / 8, leg: 2, over: 1 / 2 },
  colors: {
    ci: "#c8b68a",
    awb: "#3f5b7a",
    sheathing: "#d6b04e",
    stud: "#a7abae",
    batt: "#e9d79a",
    gyp: "#ecebe6",
    rail: "#8f9396",
    trim: "#e8e7e2",
    panel: "#f2f2ee", // new white steel (the newWhite corrugated look)
    slab: "#bebdb8",
    foundation: "#bebdb8",
    protection: "#a5a29a",
    pan: "#a3a6a8",
  },
};
// The tower's floors (Collin 2026-12-05): 6" concrete slabs that stop at the
// walls' inside face, poured on a composite steel deck pan (TR60-like
// trapezoidal ribs, here 2" deep at 12" pitch, running north-south) carried
// by horizontal I-beams: a ring on the column lines plus one beam across the
// middle (taken as W12x26; under Level 4 the ring is the W24 beams).
export const TOWER_FLOOR = {
  slab: 6,
  rib: { depth: 2, pitch: 12, low: 4.5, high: 4.5 }, // low = flat on the beams
  panT: 1 / 16, // drawn a little heavier than the real gauge so it reads
  beam: { d: 12.22 / 12, bf: 6.49 / 12, tf: 0.38 / 12, tw: 0.23 / 12 },
};

// Stair 1's railings on Levels 1 and 2 (the tower stair up to Level 2 and
// its Level 2 apron, and the inside portion's flight up from Level 2): gray
// steel tube railings, TUBE_GUARD's tubes and slats in a mid steel gray
// (Collin 2026-12-09: "replace the railings in Stairwell 1 levels 1 & 2 with
// a gray steel railing")
export const STAIR1_RAIL = { color: "#8e9194", upTo: H.l2 };
// Stair 1 inside the tower (Collin 2026-12-05: "build as drawn", A721
// sections 1-4 and the A722 plans, measured at 36 px/ft and anchored on grids
// 5/6 and the tower's east face). It is a square stair around an open well:
// a run on each side and a landing in each corner, with 11" treads.
// Corners: SW / NW are on the building side (small z), at the south (small x)
// and north ends. A story lists its runs' riser counts in walking order from
// its start corner, going round the ring SW -> SE -> NE -> NW (dir 1) or the
// other way (dir -1). Every riser on a story is the same height (rise / count).
// The tower stair stops at Level 2. From there Stair 1 goes through the
// building (its "inside portion", MAIN_L2 / MAIN_L3) and comes back into the
// tower at Level 4 by door ST1-4. The Lower Level flight (5 + 8 + 5 risers,
// concrete) is left out, as is the rest of the Lower Level.
export const TOWER_STAIR = {
  // the stair's outer edges: between the corner columns' inner flanges (x),
  // the building-side runs' edge to the east runs' stringer (z)
  x: [71.29, 85.85] as [number, number],
  z: [-4.5, 7.13] as [number, number],
  // the open well in the middle
  well: { x: [75.34, 81.68] as [number, number], z: [-0.34, 3.16] as [number, number] },
  // landings that reach the building run to the 3D brick face
  zWall: TOWER.z0 + 0.15, // DRAWING_PROUD
  tread: 11 / 12,
  stories: [
    // L1 -> L2: 24 risers of 6"
    { y: [0, H.l2] as [number, number], start: "SW" as const, dir: 1, runs: [4, 8, 4, 8] },
    // L4 -> L5: 24 risers of 7", from door ST1-4
    { y: [H.l4, H.l5] as [number, number], start: "NW" as const, dir: -1, runs: [5, 8, 5, 6] },
    // L5 -> E6: 31 risers of 6.97"; no stop at Level 5.5
    { y: [H.l5, H.e6] as [number, number], start: "NW" as const, dir: -1, runs: [5, 8, 5, 8, 5] },
  ],
  // floors beyond the corner landings: the Level 2 landing's strip to the
  // wall; the Level 4 landing at door ST1-4 (the only floor at Level 4, 1/A722);
  // the Level 5 landing's strip to the wall (door ST1-5); and at E6 the walkway from the
  // top of the stair (NE) along the east and south sides to door ST1-6, as
  // drawn in sections 1 and 4 on A721 (the Level 6 plan leaves it out;
  // Collin 2026-12-05). The E6 walkway has about 7'-0" headroom over the
  // south-west landing below it.
  floors: [
    { y: H.l2, x: [71.29, 75.26] as [number, number], z: [TOWER.z0 + 0.15, -4.5] as [number, number] },
    { y: H.l4, x: [81.68, 85.85] as [number, number], z: [TOWER.z0 + 0.15, -0.34] as [number, number] },
    { y: H.l5, x: [79.92, 85.85] as [number, number], z: [TOWER.z0 + 0.15, -4.5] as [number, number] },
    { y: H.e6, x: [71.29, 75.34] as [number, number], z: [TOWER.z0 + 0.15, 3.16] as [number, number] },
    { y: H.e6, x: [71.29, 81.68] as [number, number], z: [3.16, 7.13] as [number, number] },
  ],
  // guards along floor edges with a drop (the runs' well sides get theirs
  // automatically): [x, z] from -> to, at height y
  guards: [
    { y: H.l2, from: [71.29, -0.34], to: [75.34, -0.34] }, // over the first run up from Level 1
    { y: H.l4, from: [81.68, TOWER.z0 + 0.15], to: [81.68, -0.34] }, // open down to the Fish-Bowl
    { y: H.e6, from: [75.34, TOWER.z0 + 0.15], to: [75.34, 3.16] },
    { y: H.e6, from: [75.34, 3.16], to: [81.68, 3.16] },
  ] as { y: number; from: [number, number]; to: [number, number] }[],
  depth: 10 / 12, // landing framing and stringers (C10 channels)
};

// Glazed entry vestibule at the tower's south side, grid 4 -> tower (A100
// level 1, 403, 3/G160). Storefront to ~9'-6", sloped metal canopy roof.
// x[0] / z[1]: the storefront's outer faces (south run, east run); the south
// run starts on the grid-4 column's face, the east run ends on the tower.
export const ENTRY_VESTIBULE = {
  x: [GX.g4, 69.2] as [number, number],
  z: [GZ.B, 0.7] as [number, number],
  roof: { x: [56.6, 69.2] as [number, number], zOut: 1.6, high: 12.3, low: 10.2, t: 0.5 },
};
// The vestibule's storefront (Collin 2026-11-27): OBE 3000 XT framing, 2"
// face by 4 1/2" deep, glass center-set. The corner is a 4 1/2" square post.
// East run: a lite, the door in the middle, a lite; the head runs under the
// roof's low edge. South run: one mullion in the middle; above the head line
// the framing follows the roof's slope up to the building (glazed triangle).
// Door: medium stile, 10" bottom rail, hinged on the right seen from outside,
// swinging out (RHR).
export const ENTRY_STOREFRONT = {
  face: 2 / 12,
  depth: 4.5 / 12,
  glass: 1 / 12, // 1" insulated glass
  door: {
    w: 3.0, // 3'-0" leaf
    h: 7.0, // 7'-0" leaf
    clear: 3 / 16 / 12, // hinge + latch clearance, each side of the leaf
    thick: 1.75 / 12,
    stile: 3.5 / 12, // medium stile
    topRail: 3.5 / 12,
    bottomRail: 10 / 12,
    hinges: [0.9, 3.6, 6.3], // butt hinge heights above the floor
    pull: { y: [3.0, 4.5] as [number, number], d: 1 / 12, standoff: 2.5 / 12 },
  },
  hardware: "#a7a5a0", // brushed stainless
};
// The vestibule roof (Collin 2026-11-27): dark bronze Pro-Rib panels, 3D,
// ribs running down the slope (3/4" ribs at 9" on center); a dark bronze
// fascia on the eave (vertical) and on the south rake, dark bronze soffit
// under the overhangs. The north end dies into the stair tower.
export const ENTRY_ROOF = {
  color: "#3a2e25", // dark bronze
  ribLine: "#5e4e40", // rib edges, a little lighter
  rib: { every: 9 / 12, h: 0.75 / 12, base: 2.5 / 12, top: 0.75 / 12 },
  fascia: { t: 1 / 12, above: 1 / 12, drip: 1 / 12 }, // past the rib tops; below the soffit
  soffit: 0.5 / 12,
};
// the vestibule roof slab's underside at z
export const entryRoofUnder = (z: number) => {
  const r = ENTRY_VESTIBULE.roof;
  const run = r.zOut - ENTRY_VESTIBULE.z[0];
  const drop = r.high - r.low;
  return r.high - ((z - ENTRY_VESTIBULE.z[0]) * drop) / run - r.t / 2 / Math.cos(Math.atan2(drop, run));
};
// the storefront's head (east run): tight under the roof at the frame's inner face
export const ENTRY_HEAD = entryRoofUnder(ENTRY_VESTIBULE.z[1] - ENTRY_STOREFRONT.depth);
// The inner storefront in the building's shell wall, right behind the
// vestibule (Collin 2026-11-27): the same 3000 XT framing from the grid-4
// column's face to the tower, a lite, the same door (behind the outer one), a
// lite; its head level with the outer head, 3D brick above to the roof.
// z: the frame's outer face, a little behind the brick face.
export const ENTRY_INNER = {
  z: GZ.B,
  x: [GX.g4 + 1.1, TOWER.x0] as [number, number],
  head: ENTRY_HEAD,
};
// the opening it fills, cut out of the main core
export const ENTRY_INNER_CUT = {
  x: ENTRY_INNER.x,
  y: [0, ENTRY_HEAD] as [number, number],
  z: [GZ.B - 1.5, GZ.B + 0.2] as [number, number],
};

// ---- North wing: bent / oblique east wall (A100, A140) ----------------------
// The wing's true-west wall is oblique too (040 set, 1/A100, measured on the
// sheet): its exterior face leaves grid K at grid 9 and is 4.5 ft inside K at
// grid 13, so the NW corner is NOT square.
export const WING_WEST = { z9: -62.0, z13: -57.47 };
// The wing's true-east wall is ONE straight oblique line (2/A102, 1/A100):
// from the grid 10 corner to grid 13, measured on the sheet.
export const WING_EAST = { z10: 13.8, z13: -6.85 };
export const wingEastZ = (x: number) =>
  WING_EAST.z10 + ((x - GX.g10) * (WING_EAST.z13 - WING_EAST.z10)) / (GX.g13 - GX.g10);
// Wing roof (Level 3, 124'): columns stop at 124', brick to the cap 126'-7"
// (A402 / A403). The brick is a 6" parapet (parapetT) standing above the roof
// deck; the black horizontal slat guard runs behind it, from the deck up to
// 128'-7" (4/G160 NE axon, Collin 2026-11-25). guardIn = guard centerline
// inside the facade plane (just behind the parapet).
export const WING_ROOF = { y: 24.1, cap: 26.7, parapetT: 0.5, guardTop: 28.6, guardIn: 0.65 };
// Roof deck access: the north stair lands on a small landing outside the north
// wall (z -30.2 to -26.25) and steps onto the roof through an opening in the
// brick band; the landing guard rises to meet the roof guard (A402 north).
export const NORTH_STAIR_GAP = { z0: -30.2, z1: -26.25 };
// Light well (the Tree Box): trapezoid open to the sky from Level 2 (112',
// the Tree Box basin on the Level 2 slab, TREE_BOX) to the roof, under a metal
// grate with a round opening for a tree (2/A102: 19'-1 5/8" wide, 11'-10" and
// 5'-7" deep to the wall). Level 1 runs on under it (A100). Opening size is
// "coordinate with L.A.": estimate.
export const LIGHT_WELL = {
  x: [161.5, 180.6] as [number, number],
  z0: GZ.B, // inside edge
  // tree opening: still undefined; Collin 2026-11-26 wants it smaller (~2 ft
  // across), same center
  hole: { x: 170.6, z: -1.4, r: 1.0 },
};
// The Tree Box (1/A638 Section @ Tree Feature, 2/A102; Collin 2026-11-29): a
// concrete basin on the Level 2 slab filled with soil, the storefront set on
// its walls. 12" C.I.P. walls 4'-6" tall (Level 2 at 112' to 116'-6"); on the
// well's three glazed sides centered under the storefront, on the open side
// against the shell wall. Soil finished 4"-6" below the walls' top. The
// storefront 4'-8" tall on the walls (A638 wins over the frame schedule's
// 67.5"). The 4" drain (A638) drops out of the basin through the slab, turns
// under it in insulation toward grid B and drops on to the Level 1 floor; past
// A638's break line the drawings never show where it goes (measured: its
// circle on 2/A102, the run and drop on A638). The tree: the library's paper
// birch, its trunk from the soil up through the grate's opening (birch below).
export const TREE_BOX = {
  // the storefront frame's bottom, 4'-6" over the Level 2 floor (Collin
  // 2026-11-29); the concrete stops 2" under it (3/A639: 1-1/2" PT blocking,
  // then the 1/2" sill receptor), so the walls are 4'-4"
  frameAt: 4.5,
  wallH: 4.5 - 2 / 12,
  wallT: 1,
  soilDown: 5 / 12,
  storefrontH: 56 / 12,
  soil: "#5b4936",
  drain: {
    x: 169.8,
    z: -0.5, // where it leaves the basin
    zDrop: -5.3, // where it turns down, near grid B
    y: H.l2 - 1.7, // the run's center under the slab
    r: 0.19, // 4" pipe
    insR: 0.36, // its insulation
    pipe: "#4b4a47",
    ins: "#e7e4dc",
  },
  // the tree: the 3D asset library's Paper Birch (Betula papyrifera; its
  // flora.py "paper-birch"), regrown in Blender to fit (Collin 2026-12-12:
  // "modify the canopy so that it does not interfere with the grating or the
  // handrail on the roof"): blender/treebox_plants.py, run by
  // tools/build-treebox-plants.mjs, writes public/trees/treebox-birch.*; feet
  birch: {
    seed: 11,
    height: 41, // over the soil
    spread: 24,
    bole: 10.4, // clear trunk: the crown starts about 2' over the grate
    trunkR: 0.45, // at its foot (the grate's opening is 1' in radius)
    plumb: 0.25, // the clear trunk's wander kept to this share, so it stays centered in the opening
    grateClear: 1.75, // no branch or leaf within this over the grate
    guardClear: 2, // nor within this of the roof guard's line, up to this far over its top
    leafPx: 256, // the baked leaf texture
    file: "trees/treebox-birch",
    bark: { white: "#ece8de", shade: "#d8d1c2", mark: "#2f2a26", young: "#6b4634", twig: "#4a2e24", youngGirth: [0.045, 0.022] as [number, number] },
    leafBack: [1.25, 1.22, 1.08] as [number, number, number], // the blade's paler underside
  },
  // under it (Collin 2026-12-12: "add some small fauna from the asset library.
  // Perhaps some grass as well"): the library's Creeping Juniper and Boxwood,
  // grown smaller by the same script (TreeBoxPlants.tsx), and tufts of grass
  // (the library has none: made here). Feet; x, z in the plan
  plants: {
    kinds: {
      juniper: { species: "creeping-juniper", seed: 79, height: 1.2, spread: 2.9, file: "trees/treebox-juniper", leafPx: 128, stem: "#6a4a38", needles: "#46664f" },
      boxwood: { species: "boxwood", seed: 41, height: 2.4, spread: 1.9, file: "trees/treebox-boxwood", leafPx: 128, stem: "#6a5a44" },
    },
    // each: which, where, its turn (degrees) and size
    at: [
      { kind: "juniper", x: 163.8, z: 1.6, turn: 0, scale: 1 },
      { kind: "juniper", x: 178.6, z: -3.8, turn: 140, scale: 0.9 },
      { kind: "boxwood", x: 163.3, z: -4.4, turn: 30, scale: 1 },
      { kind: "boxwood", x: 167.2, z: 1.2, turn: 200, scale: 0.85 },
      { kind: "boxwood", x: 175.6, z: -5.0, turn: 95, scale: 0.95 },
    ] as { kind: "juniper" | "boxwood"; x: number; z: number; turn: number; scale: number }[],
    // grass: tufts of fine blades over the rest of the soil, clear of the
    // plants, the trunk and the basin's edges
    grass: {
      spacing: 0.4, // between tufts (on average; scattered, in drifts)
      blades: [8, 24] as [number, number], // per tuft
      drift: 2.5, // the size of the fuller and thinner patches
      height: [0.45, 1.0] as [number, number], // a blade's length
      width: 0.022, // at its base
      clear: { plant: 0.3, trunk: 0.9, edge: 0.25 },
      colors: ["#5d7a34", "#6f8c3c", "#829c4a", "#4c6a2c", "#98a65a"],
      seed: 7,
    },
    // the soil: dark loam with bits of shredded bark and small stones
    soil: { tile: 3, base: "#4a3828", dark: "#2f2219", bark: ["#6b4a30", "#7d5a3a", "#5a3d27", "#8a6a48"], stone: ["#8d8578", "#a39b8d", "#6f685e"] },
  },
};
// The wing's inside, Levels 1 and 2 (A100 Level 1, A102 Level 2; Collin
// 2026-11-29: open floors seen through clear glass): old smoothed concrete
// floors (almost tan) on the existing flat slabs, the old round columns with
// their flared capitals (Level 1 also a square drop panel under the slab),
// the walls lined inside. Column centers measured on A100/A102: grids 10-12
// on rows G and E, and a pair at the Tree Box's back corners (grids 11, 12,
// just north of grid B), square at Level 2 (2/A102). Level 1's rooms between
// grids 9 and 10 (Future Fire Command, Elec 105) stand walled off.
export const WING_INTERIOR = {
  slab: 10 / 12, // Level 2 and 3 slabs (A638)
  floor: 8 / 12, // the Level 1 slab
  lining: 1.2, // the walls' inside face, in from the wall line
  wall: "#d8c49a", // the walls inside (the old core's color)
  column: "#cbc5b8",
  rows: [-43, -25],
  colsX: [GX.g10, GX.g11, GX.g12],
  l1: { r: 0.92, capR: 2.55, capH: 2.5, drop: 7.4, dropT: 0.5 },
  l2: { r: 0.6, capR: 1.45, capH: 1.4 },
  corner: 1.6, // the Tree Box corner columns: square, inner corner on the well's
  rooms: { x: [GX.g9, GX.g10] as [number, number], z: [-34.4, GZ.B] as [number, number] },
};
export const WING_POLY: XZ[] = [
  [GX.g9, WING_WEST.z9],
  [GX.g13, WING_WEST.z13],
  [GX.g13, WING_EAST.z13],
  [GX.g10, WING_EAST.z10],
  [GX.g10, GZ.B],
  [GX.g9, GZ.B],
];

// ---- Main building interior, Level 1 (grids 2-9) ---------------------------
// Collin 2026-12-03: build the main building's inside from the 040 floor
// plans, Level 1 first (1/A100), full fit-out, its windows clear when done.
// Measured on 1/A100 at 1/8" = 1'-0" (9 pt per ft on the 040 PDF, page 19):
// x = 118.44 + (pt.x - 1400.2) / 9, z = -62 + (pt.y - 251.7) / 9 (the grid
// bubbles' text sits ~0.3 ft / 0.7 ft off their lines; these offsets put the
// plan's grid lines and walls on the model's). Gray-filled walls on the plan
// are existing masonry, outlined ones new partitions.
type R2 = [number, number];
// cmu: 3D block in running bond on both faces (CMU_BLOCK)
export type MainWall = { x: R2; z: R2; kind: "masonry" | "stud" | "concrete" | "cmu" };
// a door in a wall: `plane` is the wall's centerline (x for a wall running
// along z, z for one along x), `span` the opening along the wall, `t` the wall
// thickness; the leaf is shown closed, a header fills over it to the ceiling
// sill: the door's bottom above the floor (a door off a raised platform)
export type MainDoor = { tag: string; along: "x" | "z"; plane: number; span: R2; t: number; header?: boolean; kind?: MainWall["kind"]; sill?: number };
// a plumbing fixture against a wall: `at` on the wall's face, `back` toward the wall
export type MainFixture = { at: XZ; back: XZ };
// a straight flight; `rail` puts a guard on side[0] or side[1] (between switchbacks)
// the ST1-3 stair's turn (its landing's west edge) and its top at Level 2
// (Collin 2026-12-08, measured on 1/A101 and 1/A102)
export const ST13 = { turn: 114.0, top: 108.3 };
// Stairwell 3's railing (the ST1-3 stair, Level 1 to 2, and the Level 2
// platform's guard round its opening; Collin 2026-12-10: "the same gray rail
// ... surface mounted to the concrete stairs and landings and connect as it
// turns corners"): Stair 1's gray tube guard (STAIR1_RAIL, TUBE_GUARD), one
// continuous run up the inside edge of the first flight, round the turn on
// the landing, up the second flight and 12" on at the top (Stair3Rail.tsx).
// Each post stands on a tread or the landing on a welded base plate held by
// four anchor bolts; a wall handrail on brackets runs up the masonry beside
// the second flight.
export const STAIR3_RAIL = {
  color: STAIR1_RAIL.color,
  inset: 3 / 12, // post centers in from the flight's or platform's edge
  // the treads (counted from each flight's foot) a post stands on, mid-tread
  postTreads: { up: [0, 4, 8], back: [2, 6] },
  topExt: 1.0, // level on past the top riser (12")
  plate: { w: 5 / 12, t: 0.5 / 12 }, // square base plate
  // four anchors on a 3-1/2" square: 1/2" rods, 3/4" hex nuts on 1" washers
  bolt: { d: 0.5 / 12, at: 1.75 / 12, nut: 0.75 / 12, nutH: 0.375 / 12, washer: 1.0 / 12, washerT: 0.125 / 12, stick: 0.3 / 12 },
  weld: 0.2 / 12, // the fillet bead round each post's foot
  // the wall handrail: 1-1/2" round, 35" over the nosings, 1-1/2" off the
  // wall, returned into it at both ends; brackets at 4'-0" at most, each on a
  // round wall flange with three screws
  wall: { d: 1.5 / 12, h: 35 / 12, clear: 1.5 / 12, bracketEvery: 4, flange: 2.75 / 12, flangeT: 0.25 / 12, arm: 0.5 / 12, drop: 2.5 / 12 },
};
// (railColor: the rail is a TubeGuard tube railing in that color instead)
export type MainFlight = { along: "x" | "z"; from: number; to: number; side: R2; y: R2; rail?: 0 | 1; railColor?: string };
export const MAIN_L1 = {
  // the outside walls' inside face, in from the wall line: the old core stays
  // as this lining (as WING_INTERIOR.lining), the rest of Level 1 is hollow
  lining: 1.2,
  floor: 8 / 12, // the Level 1 slab
  slab: 10 / 12, // the Level 2 slab
  colors: {
    masonry: "#d6cfc2", // existing walls, painted
    cmu: "#d6cebc", // a CMU wall's plain faces (door headers): CMU_BLOCK's middle shade
    stud: "#efece3", // new partitions: the asset library Stud Wall's eggshell paint (Collin 2026-12-08)
    concrete: "#c4c1ba", // the new precast walls (elevators, Stair 4)
    column: "#cbc5b8",
    door: "#8c6c4a",
    frame: "#45423e",
    steel: "#b8bbbf", // elevator doors
    porcelain: "#f4f3ef",
    partition: "#9aa0a6", // urinal screens
    pit: "#7d7a74",
  },
  head: 7, // door height
  casedHead: 8, // the cased openings' head
  // the old concrete columns, chamfered squares (1/A100)
  columns: [
    { x: [36.0, 38.6], z: [-53.0, -50.75] }, // grid 3 / J
    { x: [55.9, 58.5], z: [-53.25, -50.5] }, // grid 4 / J
    { x: [36.1, 38.2], z: [-44.1, -41.9] }, // grid 3 / G
    { x: [55.9, 58.4], z: [-44.3, -41.8] }, // grid 4 / G
    { x: [64.9, 66.9], z: [-44.0, -42.0] }, // between 4 and 5 / G
    { x: [35.9, 38.3], z: [-26.1, -23.8] }, // grid 3 / D
    { x: [55.9, 58.3], z: [-26.25, -23.75] }, // grid 4 / D
    { x: [64.8, 66.8], z: [-26.0, -24.0] }, // between 4 and 5 / D
    { x: [74.6, 77.3], z: [-52.9, -51.1] }, // grid 5 / J
    { x: [74.3, 77.45], z: [-44.0, -42.25] }, // grid 5 / G
    { x: [74.3, 76.0], z: [-35.0, -33.25] }, // grid 5, pilaster
    { x: [74.3, 76.0], z: [-26.06, -24.2] }, // grid 5 / D, pilaster
    { x: [96.5, 98.6], z: [-46.0, -44.25] }, // grid 7 / H
    { x: [96.5, 98.6], z: [-27.0, -25.0] }, // grid 7 / D
  ] as { x: R2; z: R2 }[],
  walls: [
    // grid 5: existing masonry, cased openings 106A, 106B and 104 through it
    { x: [76.0, 77.16], z: [-46.1, -42.25], kind: "masonry" },
    { x: [76.0, 77.16], z: [-38.5, -19.94], kind: "masonry" },
    { x: [76.0, 77.16], z: [-17.75, -7.28], kind: "masonry" },
    // the room off the bathroom with the stair up (door ST1-3): existing masonry
    { x: [97.47, 103.6], z: [-14.4, -13.6], kind: "masonry" }, // interiorWindow between
    { x: [106.4, 117.3], z: [-14.4, -13.6], kind: "masonry" },
    { x: [97.47, 98.25], z: [-14.4, -13.4], kind: "masonry" },
    { x: [97.47, 98.25], z: [-10.25, -7.28], kind: "masonry" },
    // Stair 4's enclosure (new precast): its west wall, on past the stair as
    // the precast tower's wall with a cased opening into Lobby 103, then a pier
    { x: [94.5, 95.44], z: [-61.0, -51.3], kind: "concrete" },
    { x: [94.5, 95.44], z: [-46.9, -45.66], kind: "concrete" },
    { x: [95.44, 117.3], z: [-52.2, -51.3], kind: "concrete" },
    // Bathroom 104, east group: 104E, 104F, 104G, 104H, 104I and the urinals
    { x: [94.44, 112.3], z: [-44.25, -43.0], kind: "stud" }, // plumbing wall
    { x: [94.44, 95.06], z: [-43.0, -35.1], kind: "stud" },
    { x: [103.3, 103.8], z: [-43.0, -35.1], kind: "stud" },
    { x: [112.16, 112.78], z: [-44.25, -34.3], kind: "stud" },
    { x: [98.4, 103.3], z: [-35.6, -35.1], kind: "stud" },
    { x: [107.25, 112.16], z: [-35.6, -35.1], kind: "stud" },
    { x: [112.78, 117.3], z: [-42.75, -42.3], kind: "stud" }, // behind the drinking fountains
    { x: [111.9, 112.5], z: [-31.4, -29.75], kind: "stud" },
    { x: [102.2, 107.8], z: [-30.2, -29.75], kind: "stud" },
    { x: [111.1, 117.3], z: [-30.2, -29.75], kind: "stud" },
    { x: [98.5, 99.1], z: [-30.2, -21.5], kind: "stud" },
    { x: [107.3, 107.9], z: [-29.75, -21.97], kind: "stud" },
    { x: [98.5, 117.3], z: [-21.97, -21.5], kind: "stud" }, // the urinal wall
    { x: [102.56, 103.1], z: [-21.5, -17.75], kind: "stud" },
    { x: [98.56, 99.1], z: [-17.9, -14.4], kind: "stud" },
    // Bathroom 104, west group: 104A, 104B, 104C, 104D
    { x: [77.16, 89.97], z: [-38.56, -37.2], kind: "stud" }, // plumbing wall
    { x: [89.5, 90.06], z: [-37.2, -35.0], kind: "stud" },
    { x: [82.25, 82.9], z: [-37.2, -31.4], kind: "stud" },
    { x: [82.25, 90.06], z: [-32.0, -31.4], kind: "stud" },
    { x: [88.5, 89.0], z: [-31.4, -30.6], kind: "stud" },
    { x: [77.16, 89.0], z: [-27.47, -26.94], kind: "stud" },
    { x: [88.4, 89.03], z: [-23.7, -20.4], kind: "stud" },
    { x: [77.16, 85.06], z: [-22.1, -21.5], kind: "stud" },
    { x: [84.5, 85.06], z: [-21.5, -20.4], kind: "stud" },
    { x: [85.06, 88.4], z: [-21.03, -20.4], kind: "stud" },
    { x: [80.75, 85.4], z: [-16.03, -15.3], kind: "stud" },
    { x: [77.16, 77.8], z: [-16.03, -15.3], kind: "stud" },
    { x: [84.66, 85.4], z: [-15.3, -7.28], kind: "stud" },
    // the Stair 1 vestibule in the cafe (door ST1-1A)
    { x: [69.95, 71.0], z: [-13.7, -7.28], kind: "stud" },
    { x: [69.95, 71.3], z: [-14.2, -13.7], kind: "stud" },
    { x: [74.6, 76.0], z: [-14.2, -13.6], kind: "stud" },
  ] as MainWall[],
  doors: [
    { tag: "104A", along: "x", plane: -15.67, span: [77.8, 80.75], t: 0.73 },
    { tag: "104B", along: "z", plane: 88.72, span: [-26.94, -23.7], t: 0.63 },
    { tag: "104C", along: "z", plane: 88.75, span: [-30.6, -27.47], t: 0.5 },
    // Stair 4 to the wing, through the grid 9 precast wall (GRID9_PRECAST)
    { tag: "ST4-1B", along: "z", plane: GX.g9 - 0.55, span: [-60.1, -57.0], t: 1.3, header: false },
    { tag: "104D", along: "z", plane: 89.78, span: [-35.0, -32.0], t: 0.56 },
    { tag: "104E", along: "x", plane: -35.35, span: [95.06, 98.4], t: 0.5 },
    { tag: "104F", along: "x", plane: -35.35, span: [103.8, 107.25], t: 0.5 },
    { tag: "104G", along: "z", plane: 112.2, span: [-34.3, -31.4], t: 0.6 },
    { tag: "104H", along: "x", plane: -29.97, span: [107.9, 111.1], t: 0.45 },
    { tag: "104I", along: "x", plane: -29.97, span: [99.1, 102.2], t: 0.45 },
    { tag: "ST1-3", along: "z", plane: 97.86, span: [-13.4, -10.25], t: 0.78, kind: "masonry" },
    { tag: "ST1-1A", along: "x", plane: -13.95, span: [71.3, 74.6], t: 0.5 },
    // to the wing, on the lining's face
    { tag: "105A", along: "z", plane: GX.g9 - 1.2 - 0.08, span: [-17.9, -14.6], t: 0.15, header: false },
  ] as MainDoor[],
  // cased openings in the grid 5 wall (no door)
  cased: [
    { tag: "106A", along: "z", plane: 76.58, span: [-51.1, -46.1], t: 1.16, kind: "masonry" },
    { tag: "106B", along: "z", plane: 76.58, span: [-42.25, -38.5], t: 1.16, kind: "masonry" },
    { tag: "104", along: "z", plane: 76.58, span: [-19.94, -17.75], t: 1.16, kind: "masonry" },
    { tag: "103", along: "z", plane: 94.97, span: [-51.3, -46.9], t: 0.94, kind: "concrete" },
  ] as MainDoor[],
  // the interior window in the masonry wall beside the stair room
  interiorWindow: { x: [103.6, 106.4] as R2, z: [-14.4, -13.6] as R2, y: [3, 7] as R2 },
  // Elevators #1 and #2 (new precast): one solid block, the shafts' doors on it
  elevators: {
    x: [77.16, 94.5] as R2,
    z: [-61.0, -51.9] as R2,
    doors: [
      { tag: "ELEV #2", along: "z", plane: 77.16, span: [-58.5, -54.5], out: -1 },
      { tag: "ELEV #1", along: "x", plane: -51.9, span: [88.56, 92.47], out: 1 },
    ] as { tag: string; along: "x" | "z"; plane: number; span: R2; out: 1 | -1 }[],
  },
  // stairs: switchbacks to Level 2 (Stair 4, and the stair behind ST1-3), and
  // the cafe's stair down to the Lower Level
  riser: 0.6, // 7.2"
  stairs: [
    { along: "x", from: 109.3, to: 99.2, side: [-56.0, -52.2], y: [0, 6], rail: 0 }, // Stair 4, up west
    { along: "x", from: 99.2, to: 109.3, side: [-60.9, -56.9], y: [6, 12], rail: 1 }, // Stair 4, up east
    // the ST1-3 stair (Collin 2026-12-08, 1/A101 and 1/A102): up east to a
    // landing at x 114, back west to Level 2 at x 108.3; Level 2 builds over
    // the landing (the raised platform at door 202B, GRID9_L2)
    { along: "x", from: 107.2, to: ST13.turn, side: [-10.56, -7.28], y: [0, 6] }, // ST1-3 stair, up east (its railing: STAIR3_RAIL)
    { along: "x", from: ST13.turn, to: ST13.top, side: [-13.6, -10.56], y: [6, 12] }, // and back west
    { along: "x", from: 38.1, to: 52.0, side: [-57.25, -53.6], y: [0, -9.3] }, // cafe, down east
  ] as MainFlight[],
  landings: [
    { x: [95.44, 99.2] as R2, z: [-60.9, -52.2] as R2, y: 6 },
    { x: [ST13.turn, 117.24] as R2, z: [-13.6, -7.28] as R2, y: 6 },
  ],
  // floor openings for the stairs (the cafe's in the Level 1 slab, the
  // switchbacks' in the Level 2 slab)
  cafeStairHole: { x: [38.1, 52.0] as R2, z: [-57.25, -53.6] as R2, pit: -9.3, guard: 3.5, guardT: 0.33 },
  l2Holes: [
    { x: [95.44, 109.3] as R2, z: [-61.0, -52.2] as R2 },
    // the ST1-3 stair: open only over its flight back west (1/A102); Level 2
    // keeps its floor over the first flight and the landing
    { x: [ST13.top, ST13.turn] as R2, z: [-13.6, -10.56] as R2 },
    { x: [20.7, 27.6] as R2, z: [-41.5, -37.2] as R2 }, // the shaft, on up through Level 2
  ],
  // the double-walled shaft in the cafe (on Levels 1 and 2, not below)
  shaft: { x: [20.7, 27.6] as R2, z: [-41.5, -37.2] as R2, t: 0.33 },
  toilets: [
    { at: [101.8, -43.0], back: [0, -1] }, // 104E
    { at: [110.75, -43.0], back: [0, -1] }, // 104F
    { at: [105.75, -21.97], back: [0, 1] }, // 104I
    { at: [115.25, -21.97], back: [0, 1] }, // 104H
    { at: [84.3, -37.2], back: [0, -1] }, // 104D
    { at: [82.25, -35.75], back: [1, 0] }, // 104C
    { at: [79.5, -22.1], back: [0, 1] }, // 104B
    { at: [84.66, -8.8], back: [1, 0] }, // 104A
  ] as MainFixture[],
  lavs: [
    { at: [96.5, -43.0], back: [0, -1] },
    { at: [105.3, -43.0], back: [0, -1] },
    { at: [100.6, -21.97], back: [0, 1] },
    { at: [109.5, -21.97], back: [0, 1] },
    { at: [87.9, -37.2], back: [0, -1] },
    { at: [82.25, -32.9], back: [1, 0] },
    { at: [82.6, -22.1], back: [0, 1] },
    { at: [86.8, -21.03], back: [0, 1] },
    { at: [84.66, -13.8], back: [1, 0] },
    { at: [98.5, -23.3], back: [1, 0] },
    { at: [98.56, -16.1], back: [1, 0] },
  ] as MainFixture[],
  urinals: [104.66, 107.3, 110.1, 112.9, 115.9].map((x) => ({ at: [x, -21.5] as XZ, back: [0, -1] as XZ })),
  screens: [106.0, 108.7, 111.5, 114.4].map((x) => ({ x, z: [-21.5, -19.9] as R2 })),
  fountains: [
    { at: [114.3, -42.75] as XZ, back: [0, 1] as XZ, top: 2.75 }, // low
    { at: [115.7, -42.75] as XZ, back: [0, 1] as XZ, top: 3.4 }, // high
  ],
};

// The main building's interior doors per the A910 door schedule (Collin
// 2026-12-08: "Review the door schedule for the interior door numbers.
// Determine the door type. Choose the corresponding premade blender objects";
// then "Do the rest of the buildings interiors"). Every one is single, in a
// painted hollow metal frame. Type F (flush) is a painted wood leaf: the asset
// library's "WD Flush Door" (mill_pieces.py, _hm_a910_door(kind="F",
// wall="stud", leaf_kind="wd")); type NV (narrow vision, material HM) a painted
// hollow metal leaf with the narrow lite: its "HM Narrow Lite Door"
// (kind="NV"). Both rebuilt in WdFlushDoor.tsx. `w` is the schedule's nominal
// width (frame opening, rabbet to rabbet), `frame` F1 (2" head) or F2 (4"
// head), `rating` the fire rating in minutes where the schedule gives one. The
// leaf is centred on the measured opening (the level's doors span). Handing
// read from the swing arcs on 1/A100, A102, A104 and A106 (Collin 2026-12-08:
// "Do swings"): `hinge` the span end the hinges are at, `swing` the way the
// leaf opens (+1 toward +x or +z across its wall).
export const MAIN_DOOR_SCHEDULE: Record<string, { w: number; frame: "F1" | "F2"; hinge: 0 | 1; swing: 1 | -1; type?: "F" | "NV"; rating?: number }> = {
  // Level 1 (1/A100)
  "104A": { w: 3, frame: "F2", hinge: 0, swing: 1 },
  "104B": { w: 3, frame: "F2", hinge: 0, swing: -1 },
  "104C": { w: 3, frame: "F2", hinge: 1, swing: -1 },
  "104D": { w: 3, frame: "F2", hinge: 1, swing: -1 },
  "104E": { w: 3, frame: "F2", hinge: 0, swing: -1 },
  "104F": { w: 3, frame: "F2", hinge: 0, swing: -1 },
  "104G": { w: 3, frame: "F2", hinge: 1, swing: 1 },
  "104H": { w: 3, frame: "F2", hinge: 0, swing: 1 },
  "104I": { w: 3, frame: "F2", hinge: 0, swing: 1 },
  "105A": { w: 3, frame: "F2", hinge: 1, swing: -1 },
  "ST1-1A": { w: 3.5, frame: "F1", hinge: 0, swing: 1, rating: 90 },
  "ST1-3": { w: 3, frame: "F2", hinge: 0, swing: 1 },
  // Level 2 (1/A102)
  "202B": { w: 3, frame: "F2", hinge: 1, swing: 1, type: "NV" },
  "208": { w: 3, frame: "F2", hinge: 0, swing: 1, type: "NV" },
  "208A": { w: 3, frame: "F2", hinge: 0, swing: 1 },
  "208B": { w: 3, frame: "F2", hinge: 0, swing: -1 },
  "208C": { w: 3, frame: "F2", hinge: 1, swing: -1 },
  "208F": { w: 3, frame: "F2", hinge: 1, swing: 1 },
  "208G": { w: 3, frame: "F2", hinge: 0, swing: 1 },
  "208H": { w: 3, frame: "F2", hinge: 1, swing: 1 },
  "208J": { w: 3, frame: "F2", hinge: 1, swing: 1 },
  "208K": { w: 3, frame: "F2", hinge: 1, swing: 1 },
  "208L": { w: 3, frame: "F2", hinge: 1, swing: 1 },
  "251": { w: 3, frame: "F2", hinge: 1, swing: 1 },
  "252": { w: 3, frame: "F2", hinge: 1, swing: -1 },
  "ST1-2": { w: 3.5, frame: "F1", hinge: 1, swing: 1, type: "NV", rating: 90 },
  "ST4-2": { w: 3, frame: "F2", hinge: 1, swing: -1, rating: 90 },
  "ST4-1B": { w: 3, frame: "F2", hinge: 0, swing: 1 }, // swings into the wing
  // Level 3 (2/A102)
  "305B": { w: 3, frame: "F2", hinge: 0, swing: 1 },
  "310": { w: 3, frame: "F2", hinge: 0, swing: 1 },
  "315C": { w: 3, frame: "F2", hinge: 0, swing: -1 },
  "ST1-3A": { w: 3, frame: "F2", hinge: 1, swing: 1, type: "NV", rating: 90 },
  "ST1-3B": { w: 3, frame: "F2", hinge: 1, swing: 1, type: "NV", rating: 90 },
  "ST4-3A": { w: 3, frame: "F2", hinge: 1, swing: -1, type: "NV", rating: 90 },
  // Level 4 (1/A104)
  "ST1-4": { w: 3, frame: "F2", hinge: 1, swing: 1, type: "NV", rating: 90 },
  "ST1-4B": { w: 3, frame: "F2", hinge: 1, swing: 1, type: "NV", rating: 90 },
  "ST4-4": { w: 3, frame: "F2", hinge: 1, swing: -1, rating: 90 },
  "ST5-4": { w: 3, frame: "F2", hinge: 0, swing: 1, type: "NV", rating: 90 },
  // Level 5 (2/A104)
  "520": { w: 3, frame: "F2", hinge: 1, swing: 1 },
  "521": { w: 3, frame: "F2", hinge: 0, swing: 1 },
  "522": { w: 3, frame: "F2", hinge: 1, swing: 1 },
  "523": { w: 3, frame: "F2", hinge: 0, swing: -1 },
  "524": { w: 3, frame: "F2", hinge: 1, swing: -1 },
  "525": { w: 3, frame: "F2", hinge: 0, swing: -1 },
  "550": { w: 3.5, frame: "F1", hinge: 1, swing: -1, rating: 45 },
  "ST5-5": { w: 3, frame: "F2", hinge: 0, swing: -1, type: "NV", rating: 90 },
  // Level 5.5 (1/A106)
  "550-M": { w: 3, frame: "F2", hinge: 1, swing: -1 },
  "ST5-5.5": { w: 3, frame: "F2", hinge: 0, swing: -1, type: "NV", rating: 90 },
  // Level E6 (2/A106)
  "650": { w: 3.5, frame: "F1", hinge: 1, swing: -1, rating: 45 },
  "ST5-6": { w: 3, frame: "F2", hinge: 1, swing: -1, type: "NV", rating: 90 },
};
// the WD Flush Door's fixed parts (A910 1/A910 and the asset library), in feet
const INCH = 1 / 12;
const TAN_BRICK_PROUD = 0.04; // just past the mortar set (TAN_BRICK.mortarSet 0.03), so the joints show mortar
export const WD_FLUSH_DOOR = {
  height: 7, // floor to head rabbet (7'-0")
  face: 2 * INCH, // jamb face (F1 and F2)
  head: { F1: 2 * INCH, F2: 4 * INCH },
  wrap: 0.5 * INCH, // the frame's return past each face of a stud wall
  rabbet: 1.9375 * INCH, // the leaf's rabbet
  stop: 0.625 * INCH, // stop: across the depth, and into the opening
  leaf: 1.75 * INCH,
  gap: 0.125 * INCH, // leaf clearance at the jambs and head
  under: 0.75 * INCH, // leaf bottom above the floor
  hinge: { r: (9 / 32) * INCH, h: 4.5 * INCH, top: 5 * INCH, bottom: 10 * INCH },
  lever: { y: 38 * INCH, backset: 2.75 * INCH, length: 4.875 * INCH, proj: 2.9375 * INCH, t: (7 / 16) * INCH, h: 1.3 * INCH, ret: 1 * INCH },
  rose: { d: 3.4375 * INCH, t: 0.25 * INCH, collarR: 1.2 * INCH, collarT: 0.4 * INCH },
  colors: { frame: "#3b3e42", chrome: "#b9bcbf", woodLight: "#c2935f", woodDark: "#6e4526" },
};
// type NV's narrow lite (A910 NV; the asset library's HM Narrow Lite Door): 4 x
// 32" glass in a 7" wide steel vision kit 5" from the lock edge, the bottom of
// the glazing 43" up; the kit's bezel stands 3/16" proud on both faces and
// returns in to 1/4" glass centred in the leaf, cut 1/4" inside the kit
export const HM_NARROW_LITE = {
  glass: { w: 4 * INCH, h: 32 * INCH, t: 0.25 * INCH, color: "#bcd3d6", opacity: 0.35 },
  lockEdge: 5 * INCH,
  bottom: 43 * INCH,
  bezel: 1.5 * INCH,
  proud: (3 / 16) * INCH,
  inset: 0.25 * INCH,
};
// The main building's outside walls inside, every level: exposed brick
// (MainExposedBrick.tsx; Collin 2026-12-08: "Exposed brick", not the A601
// plaster)
export const MAIN_EXPOSED_BRICK = {
  proud: TAN_BRICK_PROUD, // the brick face stands this far off the old core's face
  seed: 811,
  rowlock: 0.3, // the sill rowlock's height (a brick's width, on edge)
  sillOver: 0.06, // the rowlock's lip past the wall face
  lintel: { t: 0.04, color: "#3b3e42" }, // a 1/2" steel plate under each head
  // the brick in a window opening stops at the frame's back: the pocket runs
  // this far behind it (windowGeometry.ts), less a clearance that keeps the
  // rowlock's lip and the brick's reach off the frame
  behindFrame: 0.6,
  frameClear: 0.12,
};
// The asset library's "Stud Wall" (mill_pieces.py _stud_partition; A602 type S):
// eggshell painted gypsum board, a 4" dark base 1/8" proud on each face.
// Thicknesses stay as measured on 1/A100 (they sit between the A602 S types:
// 0S4 4-7/8", 0S6 7-1/4", 2S6 8-1/2"; the plumbing walls are wider chases).
export const STUD_WALL = {
  paint: "#efece3",
  base: { h: 4 * INCH, proud: 0.125 * INCH, color: "#2b2c2e" },
};

// Level 2 (1/A102; Collin 2026-12-03): Gallery 205 west of grid 5 (open, the
// old columns and the shaft), Stair 1's inside portion behind door ST1-2 (its
// switchback up to Level 3 where the old stair was filled in), and east of
// grid 5 Elevators 250, Elev Equip 251, Jan 252 and Bathroom 208: an open
// washroom (urinals, a three-sink vanity) ringed by toilet rooms 208A-208L.
// Same page layout as A100, so the same plan-to-model mapping. Local y: 0 is
// the Level 2 floor (MainInterior.tsx lifts it by H.l2).
// how high the main building's inside is built (MainInterior.tsx): Massing.tsx
// hollows the old core up to here, and the windows below it go clear
export const MAIN_BUILT_TO = MAIN.top - MAIN_ROOF_SLAB; // all of it, up under the Auger roof slab
// the precast tower's roof terrace (154'): the levels above it stop short of
// it, behind a lining of the old core (Massing.tsx)
export const TOWER_TERRACE = { x0: 94.4, z1: -46.1, lining: 1.2 };
const inTerrace = (c: { x: R2; z: R2 }) => (c.x[0] + c.x[1]) / 2 > TOWER_TERRACE.x0 && (c.z[0] + c.z[1]) / 2 < TOWER_TERRACE.z1;
const COLUMNS_UP_TOP = () => MAIN_L1.columns.filter((c) => !inTerrace(c));
export const MAIN_CLEAR_BELOW = MAIN_BUILT_TO - 1; // a sill under it: that level's glass is clear
// Grid 9 at Level 2, between the main building and the wing (Collin
// 2026-12-08, from 1/A102 Level 2 and 3/A501): Stair 4's east wall a 12"
// precast wall; the old walls drawn gray (existing) between it and the two
// columns, and from the south column to grid B round door 202B, concrete
// partitions (type C12, 12", A0xx wall types "C CONCRETE PARTITION"); two
// columns standing proud of grid 9 into the wing on its column rows; and a
// raised concrete platform each side of door 202B: the wing's with steps up
// from the north (4 risers), the stairwell's on the ledge over the landing.
// Measured on the plan at 9 pt/ft: x = 118.59 + (pt.x - 1400) / 9,
// z = -51.3 + (pt.y - 350) / 9 (page 20); the platform's height on 3/A501.
// The thin hatched wall between the two columns stays the old lining.
// the main NE corner column below the wing roof (PIERS): its width across
// grid B, and its south face in the wing (PIER.proud 0.3 past grid B)
export const MAIN_NE_COLUMN_W = 1.8;
const MAIN_NE_COLUMN_S = GZ.B + 0.3 - MAIN_NE_COLUMN_W;
// Door 202B (Collin 2026-12-09): in the concrete partition, tight to that
// column; its frame (a 3'-0" door, 2" jamb faces) far narrower than the wall,
// so set centered in an opening cut through the wall to the frame's outside.
// The partition's thickness is unconfirmed (Collin): 1.2' as modeled.
const DOOR_202B_FRAME = 3 + 2 * (2 / 12);
export const DOOR_202B_DEPTH = 5.75 / 12; // a standard 5-3/4" HM frame (estimate)
const DOOR_202B: R2 = [MAIN_NE_COLUMN_S - DOOR_202B_FRAME, MAIN_NE_COLUMN_S];
export const GRID9_L2 = {
  face: GX.g9, // the wing side
  back: GX.g9 - 1.2, // the main side (MAIN_L1.lining)
  y: [H.l2, H.l3] as R2, // the wing's Level 2 up to its roof
  // its partitions stop this far under Level 3's floor, not in its plane
  // (Collin 2026-12-10: they flickered in a band at the Speakeasy wall's foot)
  topBelow: 0.01,
  precast: { z: [WING_WEST.z9, -50.7] as R2 },
  door202B: DOOR_202B,
  partitions: [
    { z: [-48.15, -44.0] as R2 }, // Stair 4 to the north column
    { z: [-27.2, DOOR_202B[0]] as R2 }, // the south column to door 202B
  ],
  // door 202B to grid B: the NE corner column, solid; no partition or old
  // wall in it (Collin 2026-12-09: "This is solid pier")
  inPier: [DOOR_202B[1], GZ.B] as R2,
  // (the two columns: the main skeleton's, GRID9_COLUMNS in PIERS)
  platform: {
    h: 22 / 12, // 3/A501: ~1'-10" over the slab
    risers: 4,
    tread: 1.0,
    wing: { x: [GX.g9, 123.8] as R2, z: [-13.9, -7.2] as R2, stepsFrom: -17.9 },
    // the stairwell's (1/A102): over the ST1-3 stair's first flight and its
    // landing, with 4 risers up east onto it from Level 2's floor
    stair: [
      { x: [107.35, GX.g9 - 1.2] as R2, z: [-10.56, -7.28] as R2 },
      { x: [114.0, GX.g9 - 1.2] as R2, z: [-13.6, -10.56] as R2 },
    ],
    stairSteps: { x: [104.4, 107.35] as R2, z: [-10.56, -7.28] as R2 },
    // a guard round its edge over the flight below
    guard: [
      { x: [107.35, 114.0] as R2, z: -10.56 },
      { x: 114.0, z: [-13.6, -10.56] as R2 },
    ],
  },
};
// The precast wall on grid 9 (Collin 2026-12-08): one piece from the ground
// to the tower's parapet top, sectioned and joined with steel plates on site.
// Stair 4's wall below the wing roof (to z -50.7, as at Level 2), the tower's
// whole grid 9 face above it; its openings as before. Its back face is the
// old core's lining face.
export const GRID9_PRECAST = {
  back: GX.g9 - 1.2,
  lowEnd: GRID9_L2.precast.z[1], // its south end below the wing roof
  step: GRID9_L2.y[1], // where it widens to the tower's face
  // door ST4-1B, Stair 4 to the wing at Level 1 (1/A101; A910: 3'-0" x
  // 7'-0"): its opening, the frame's head the wall's
  doors: [{ z: [-60.1, -57.0] as R2, y: [0, WD_FLUSH_DOOR.height + WD_FLUSH_DOOR.head.F2] as R2 }],
};
// the old core's cuts for them (Massing.tsx): they fill the lining themselves
export const grid9CoreCuts = () => [
  { x: [GRID9_L2.back - 0.05, GRID9_L2.face + 0.05] as R2, y: GRID9_L2.y, z: GRID9_L2.precast.z },
  ...GRID9_L2.partitions.map((p) => ({ x: [GRID9_L2.back - 0.05, GRID9_L2.face + 0.05] as R2, y: GRID9_L2.y, z: p.z })),
  { x: [GRID9_L2.back - 0.05, GRID9_L2.face + 0.05] as R2, y: GRID9_L2.y, z: GRID9_L2.inPier },
  // door 202B's opening, its head filled by the partition
  { x: [GRID9_L2.back - 0.05, GRID9_L2.face + 0.05] as R2, y: GRID9_L2.y, z: GRID9_L2.door202B },
];
export const MAIN_L2 = {
  columns: MAIN_L1.columns, // the same old columns, on up
  walls: [
    // grid 5: existing masonry, open to Elevators 250 and (4'-2") to Bathroom 208
    { x: [76.0, 77.16], z: [-46.1, -21.4], kind: "masonry" },
    { x: [76.0, 77.16], z: [-17.25, -7.28], kind: "masonry" },
    // Stair 1's inside portion: new block walls round the stair (3/A102)
    { x: [56.6, 57.2], z: [-17.2, -7.28], kind: "concrete" },
    { x: [57.2, 71.8], z: [-17.2, -16.7], kind: "concrete" },
    // Stair 4 (new precast), as Level 1, with a pier by the corridor
    { x: [94.5, 95.44], z: [-61.0, -51.3], kind: "concrete" },
    { x: [95.44, 114.2], z: [-52.2, -51.3], kind: "concrete" },
    { x: [94.5, 95.44], z: [-47.1, -45.9], kind: "concrete" },
    // Elevators 250's south side: Elev Equip's door wall, then old masonry
    { x: [77.16, 80.3], z: [-45.6, -45.0], kind: "stud" },
    { x: [83.6, 98.4], z: [-45.9, -45.0], kind: "masonry" },
    // Elev Equip 251
    { x: [84.4, 85.0], z: [-45.0, -32.1], kind: "stud" },
    { x: [77.16, 84.4], z: [-37.7, -37.1], kind: "stud" },
    // Jan 252 (Bathroom 208 opens to the corridor east of it, x 104.1-108.8)
    { x: [98.4, 104.1], z: [-45.6, -45.0], kind: "stud" },
    { x: [97.3, 97.8], z: [-45.0, -38.5], kind: "stud" },
    { x: [97.8, 104.1], z: [-39.2, -38.5], kind: "stud" },
    { x: [103.5, 104.1], z: [-45.0, -42.3], kind: "stud" },
    // Bathroom 208: the urinal wall, toilet rooms 208D and 208E, the vanity
    { x: [85.0, 97.3], z: [-45.0, -43.9], kind: "stud" },
    { x: [85.0, 85.7], z: [-37.85, -37.5], kind: "stud" },
    { x: [88.4, 89.2], z: [-37.85, -37.5], kind: "stud" },
    { x: [88.6, 89.0], z: [-37.5, -30.8], kind: "stud" },
    { x: [92.1, 93.4], z: [-37.85, -37.5], kind: "stud" },
    { x: [92.8, 93.4], z: [-37.5, -32.5], kind: "stud" },
    { x: [85.0, 102.5], z: [-32.5, -32.1], kind: "stud" },
    { x: [101.9, 102.5], z: [-35.4, -32.5], kind: "stud" },
    // 208C and 208B along grid 5
    { x: [77.16, 89.0], z: [-27.5, -27.0], kind: "stud" },
    { x: [77.16, 84.6], z: [-22.2, -21.6], kind: "stud" },
    { x: [84.6, 85.2], z: [-22.2, -20.4], kind: "stud" },
    { x: [85.2, 89.0], z: [-20.8, -20.4], kind: "stud" },
    { x: [88.4, 89.0], z: [-23.7, -20.8], kind: "stud" },
    // 208A, 208L, 208K along the south wall
    { x: [77.16, 77.8], z: [-16.0, -15.4], kind: "stud" },
    { x: [80.7, 88.4], z: [-16.0, -15.4], kind: "stud" },
    { x: [84.6, 85.2], z: [-15.4, -7.28], kind: "stud" },
    { x: [91.5, 92.1], z: [-16.0, -7.28], kind: "stud" },
    { x: [92.1, 95.0], z: [-14.5, -13.9], kind: "stud" },
    { x: [98.0, 98.6], z: [-14.5, -7.28], kind: "stud" },
    // the ST1-3 stair's room: old masonry, a new stud infill by door 208
    { x: [98.6, 99.2], z: [-14.3, -13.7], kind: "masonry" },
    { x: [102.3, 105.3], z: [-14.3, -13.7], kind: "stud" },
    { x: [105.3, 117.3], z: [-14.3, -13.7], kind: "masonry" },
    // 208F, 208G, 208H, 208J along the east wall
    { x: [108.8, 109.3], z: [-45.0, -41.0], kind: "stud" },
    { x: [109.3, 117.3], z: [-45.0, -44.3], kind: "stud" },
    { x: [108.8, 117.3], z: [-37.6, -37.2], kind: "stud" },
    { x: [108.8, 109.3], z: [-33.8, -30.7], kind: "stud" },
    { x: [106.85, 117.3], z: [-30.7, -29.8], kind: "stud" },
    { x: [106.85, 107.3], z: [-29.8, -27.3], kind: "stud" },
    { x: [111.5, 111.7], z: [-29.8, -28.2], kind: "stud" },
    { x: [107.3, 117.3], z: [-24.2, -23.9], kind: "stud" },
    { x: [106.85, 107.3], z: [-24.2, -20.0], kind: "stud" },
    { x: [106.85, 107.3], z: [-16.9, -14.3], kind: "stud" },
  ] as MainWall[],
  doors: [
    { tag: "251", along: "x", plane: -45.3, span: [80.3, 83.6], t: 0.6 },
    { tag: "252", along: "z", plane: 103.8, span: [-42.3, -39.2], t: 0.6 },
    { tag: "208D", along: "x", plane: -37.67, span: [85.7, 88.4], t: 0.35 },
    { tag: "208E", along: "x", plane: -37.67, span: [89.2, 92.1], t: 0.35 },
    { tag: "208C", along: "z", plane: 88.7, span: [-30.8, -27.5], t: 0.6 },
    { tag: "208B", along: "z", plane: 88.7, span: [-27.0, -23.7], t: 0.6 },
    { tag: "208A", along: "x", plane: -15.7, span: [77.8, 80.7], t: 0.6 },
    { tag: "208L", along: "x", plane: -15.7, span: [88.4, 91.5], t: 0.6 },
    { tag: "208K", along: "x", plane: -14.2, span: [95.0, 98.0], t: 0.6 },
    { tag: "208", along: "x", plane: -14.0, span: [99.2, 102.3], t: 0.6, kind: "masonry" },
    { tag: "208F", along: "z", plane: 109.05, span: [-41.0, -37.6], t: 0.5 },
    { tag: "208G", along: "z", plane: 109.05, span: [-37.2, -33.8], t: 0.5 },
    { tag: "208H", along: "z", plane: 107.08, span: [-27.3, -24.2], t: 0.45 },
    { tag: "208J", along: "z", plane: 107.08, span: [-20.0, -16.9], t: 0.45 },
    { tag: "ST4-2", along: "x", plane: -51.75, span: [114.2, 117.24], t: 0.9, kind: "concrete" },
    { tag: "ST1-2", along: "x", plane: -16.95, span: [71.8, 75.3], t: 0.5, kind: "concrete" },
    // to the wing, centered in its opening through the partition, off the
    // ledge over the stair landing (t: the frame's depth less its wraps)
    { tag: "202B", along: "z", plane: (GRID9_L2.back + GRID9_L2.face) / 2, span: GRID9_L2.door202B, t: DOOR_202B_DEPTH - 2 * WD_FLUSH_DOOR.wrap, header: false, sill: GRID9_L2.platform.h },
  ] as MainDoor[],
  cased: [
    { tag: "250", along: "z", plane: 76.58, span: [-51.1, -46.1], t: 1.16, kind: "masonry" },
    { tag: "208", along: "z", plane: 76.58, span: [-21.4, -17.25], t: 1.16, kind: "masonry" },
  ] as MainDoor[],
  elevators: {
    x: [77.16, 94.5] as R2,
    z: [-61.0, -51.9] as R2,
    // only Elevator #1 opens here (#2's south and west sides are solid)
    doors: [{ tag: "ELEV #1", along: "x", plane: -51.9, span: [88.56, 92.47], out: 1 }] as typeof MAIN_L1.elevators.doors,
  },
  // on up to Level 3: Stair 4 as on Level 1 (the ST1-3 stair stops at Level
  // 2: 1/A102 shows only its platform, 3/A501 no flight above), and Stair 1
  // from door ST1-2 west, then back east (its Level 3 plan shows it arriving)
  stairs: [
    ...MAIN_L1.stairs.slice(0, 2),
    { along: "x", from: 71.0, to: 60.5, side: [-15.5, -11.9], y: [0, 6], rail: 1, railColor: STAIR1_RAIL.color }, // Stair 1, up west
    { along: "x", from: 60.5, to: 71.0, side: [-11.9, -8.3], y: [6, 12] }, // and back east
  ] as MainFlight[],
  landings: [MAIN_L1.landings[0], { x: [57.2, 60.5] as R2, z: [-15.5, -8.3] as R2, y: 6 }],
  // the Level 3 slab's openings over them
  l3Holes: [
    { x: [95.44, 109.3] as R2, z: [-61.0, -52.2] as R2 },
    // (none over the ST1-3 stair: it stops at Level 2's platform)
    // Stair 1: Level 3 keeps its floor where the next flight starts (x 65.75)
    { x: [57.2, 65.75] as R2, z: [-15.5, -11.9] as R2 },
    { x: [57.2, 71.0] as R2, z: [-11.9, -8.3] as R2 },
  ],
  toilets: [
    { at: [78.8, -37.1], back: [0, -1] }, // 208C
    { at: [86.3, -32.5], back: [0, 1] }, // 208D
    { at: [91.4, -32.5], back: [0, 1] }, // 208E
    { at: [79.6, -22.2], back: [0, 1] }, // 208B
    { at: [84.6, -8.7], back: [1, 0] }, // 208A
    { at: [85.2, -8.7], back: [-1, 0] }, // 208L
    { at: [92.1, -8.7], back: [-1, 0] }, // 208K
    { at: [116.0, -44.3], back: [0, -1] }, // 208F
    { at: [116.0, -30.7], back: [0, 1] }, // 208G
    { at: [115.8, -29.8], back: [0, -1] }, // 208H
    { at: [115.8, -23.9], back: [0, -1] }, // 208J
  ] as MainFixture[],
  lavs: [
    { at: [82.8, -37.1], back: [0, -1] }, // 208C
    { at: [78.6, -27.5], back: [0, 1] },
    { at: [95.0, -32.5], back: [0, 1] }, // the vanity
    { at: [97.6, -32.5], back: [0, 1] },
    { at: [100.3, -32.5], back: [0, 1] },
    { at: [82.7, -22.2], back: [0, 1] }, // 208B
    { at: [86.7, -20.8], back: [0, 1] },
    { at: [84.6, -13.9], back: [1, 0] }, // 208A
    { at: [85.2, -13.9], back: [-1, 0] }, // 208L
    { at: [92.1, -12.3], back: [-1, 0] }, // 208K
    { at: [110.8, -44.3], back: [0, -1] }, // 208F
    { at: [110.8, -30.7], back: [0, 1] }, // 208G
    { at: [108.9, -29.8], back: [0, -1] }, // 208H
    { at: [113.2, -29.8], back: [0, -1] },
    { at: [108.9, -23.9], back: [0, -1] }, // 208J
  ] as MainFixture[],
  urinals: [86.3, 89.4, 92.5, 95.3].map((x) => ({ at: [x, -43.9] as XZ, back: [0, -1] as XZ })),
  screens: [87.85, 90.9, 94.0].map((x) => ({ x, z: [-43.9, -42.1] as R2 })),
  fountains: [] as (MainFixture & { top: number })[],
};

// Level 3 (2/A102; Collin 2026-12-03): Gallery 315 west of grid 5 with Back of
// House 310 and the Speakeasy Vest off it (doors ST1-3A and ST1-3B to Stair 1,
// 305B through grid 5 into the Speakeasy), Stair 1 on up; east of grid 5
// Elevators 350 and a 1:12 ramp up to the doors out onto the wing roof, and
// the Speakeasy 305: one big room, the ST1-3 stair arriving in its corner.
// Same page as Level 2, its plan 1008 pt lower. Local y: 0 is the Level 3 floor.
export const MAIN_L3 = {
  columns: MAIN_L1.columns,
  walls: [
    // grid 5: open to Elevators 350, door 305B to the Speakeasy
    { x: [76.0, 77.16], z: [-46.1, -24.0], kind: "masonry" },
    { x: [76.0, 77.16], z: [-20.0, -7.28], kind: "masonry" },
    // Stair 1's walls (block), the north one angled at door ST1-3A
    { x: [55.9, 56.6], z: [-17.8, -7.28], kind: "concrete" },
    { x: [56.6, 65.4], z: [-18.1, -17.4], kind: "concrete" },
    { x: [65.4, 66.8], z: [-18.5, -17.8], kind: "concrete" },
    // Back of House 310 (door 315C from the gallery, then door 310)
    { x: [64.9, 74.5], z: [-43.0, -42.4], kind: "stud" },
    { x: [64.9, 65.6], z: [-42.4, -41.7], kind: "stud" },
    { x: [64.9, 65.6], z: [-38.5, -24.75], kind: "stud" },
    { x: [65.6, 66.6], z: [-37.5, -36.9], kind: "stud" },
    { x: [69.5, 76.0], z: [-37.5, -36.9], kind: "stud" },
    // the Speakeasy Vest: under Back of House, and its wall to Stair 1
    { x: [64.9, 76.0], z: [-24.75, -24.1], kind: "stud" },
    { x: [69.8, 73.6], z: [-19.75, -19.1], kind: "stud" },
    // Elevators 350's south side, the corridor's, then the Speakeasy's own
    // wall (finished inside face) behind them
    { x: [77.16, 86.7], z: [-46.0, -45.0], kind: "masonry" },
    { x: [86.7, 94.5], z: [-45.9, -45.1], kind: "stud" },
    { x: [94.5, 95.44], z: [-47.1, -45.9], kind: "concrete" },
    { x: [98.6, 117.24], z: [-45.6, -45.1], kind: "stud" },
    { x: [77.9, 117.24], z: [-44.6, -43.9], kind: "stud" },
    // Stair 4 (new precast)
    { x: [94.5, 95.44], z: [-61.0, -51.3], kind: "concrete" },
    { x: [95.44, 114.2], z: [-52.5, -51.3], kind: "concrete" },
  ] as MainWall[],
  doors: [
    { tag: "315C", along: "z", plane: 65.25, span: [-41.7, -38.5], t: 0.7 },
    { tag: "310", along: "x", plane: -37.2, span: [66.6, 69.5], t: 0.6 },
    { tag: "ST1-3A", along: "x", plane: -19.1, span: [66.8, 69.8], t: 0.5, kind: "concrete" },
    { tag: "ST1-3B", along: "x", plane: -19.4, span: [73.6, 76.0], t: 0.6 },
    { tag: "305B", along: "z", plane: 76.58, span: [-24.0, -20.0], t: 1.16, kind: "masonry" },
    { tag: "ST4-3A", along: "x", plane: -51.9, span: [114.2, 117.24], t: 1.2, kind: "concrete" },
    // (door 305C out to the wing roof is the exterior Speakeasy roof door
    // itself: no second leaf on the lining's face; Collin 2026-12-05)
  ] as MainDoor[],
  cased: [{ tag: "350", along: "z", plane: 76.58, span: [-51.1, -46.1], t: 1.16, kind: "masonry" }] as MainDoor[],
  elevators: MAIN_L2.elevators,
  // on up to Level 4 (14 ft): Stair 4 as below; Stair 1 from x 65.75 west up
  // to a landing, then back east (2/A102 shows the first flight's start)
  stairs: [
    { along: "x", from: 111.1, to: 99.2, side: [-56.0, -52.2], y: [0, 7], rail: 0 },
    { along: "x", from: 99.2, to: 111.1, side: [-60.9, -56.9], y: [7, 14], rail: 1 },
    { along: "x", from: 65.75, to: 58.6, side: [-15.5, -11.9], y: [0, 6], rail: 1 },
    { along: "x", from: 58.6, to: 71.5, side: [-11.9, -8.3], y: [6, 14] },
  ] as MainFlight[],
  landings: [
    { x: [95.44, 99.2] as R2, z: [-60.9, -52.2] as R2, y: 7 },
    { x: [56.6, 58.6] as R2, z: [-15.5, -8.3] as R2, y: 6 },
  ],
  // half-wall guards round the stair openings in the Level 3 floor
  guards: [
    // (the ST1-3 stair's two guards removed: the floor is whole there now,
    // Collin 2026-12-09 "remove the stairwell remnants")
    { x: [65.75, 71.0] as R2, z: [-12.2, -11.9] as R2 }, // Stair 1
  ],
  // the corridor east of Stair 4: a 1:12 ramp up east to a landing at +1'-0"
  // (doors ST4-3A, 350 and ST4-3B out to the wing roof)
  ramps: [{ x: [99.0, 112.0] as R2, z: [-50.7, -45.6] as R2, rise: 1.0 }],
  platforms: [{ x: [112.0, 117.24] as R2, z: [-51.3, -45.6] as R2, y: 1.0 }],
  // Stair 4's two flights; Stair 1's top flight, the floor running on over
  // the end of its first flight (the Level 4 plan's hatched landing)
  l4Holes: [
    { x: [95.44, 111.1] as R2, z: [-61.0, -52.2] as R2 },
    { x: [57.6, 71.5] as R2, z: [-11.9, -8.3] as R2 },
    { x: [57.6, 65.75] as R2, z: [-16.0, -11.9] as R2 },
  ],
  toilets: [] as MainFixture[],
  lavs: [] as MainFixture[],
  urinals: [] as MainFixture[],
  screens: [] as { x: number; z: R2 }[],
  fountains: [] as (MainFixture & { top: number })[],
};

// Level 4 (upper plan, A104 on page 21; Collin 2026-12-03): mostly "NO WORK",
// the old floor left open round the columns. Built: Elevators 450 behind the
// grid 5 masonry, its cased way east to the corridor and door ST4-4; Stair 4
// and Stair 1 ending here (guards round their openings); Stair 1's hall out
// east to door ST1-4B and door ST1-4 into the tower stair; and the new Stair
// 5 on the north wall, starting here up to Level 5 (door ST5-4). Not built:
// the dashed (3) Restrooms, the dashed boxes east, the gray stair drawn in
// the southwest corner. Local y: 0 is the Level 4 floor.
export const MAIN_L4 = {
  columns: MAIN_L1.columns,
  walls: [
    // grid 5, beside Elevators 450 and on south to the opening at z -37.5
    { x: [76.0, 77.16], z: [-51.3, -37.5], kind: "masonry" },
    // the masonry wall south of Elevators 450 and the corridor
    { x: [77.16, 117.24], z: [-45.6, -44.8], kind: "masonry" },
    // the jambs of the 4'-2" opening from the elevators to the corridor
    { x: [94.5, 95.44], z: [-51.3, -50.85], kind: "concrete" },
    { x: [94.5, 95.44], z: [-46.65, -45.6], kind: "concrete" },
    // Stair 4
    { x: [94.5, 95.44], z: [-61.0, -51.3], kind: "concrete" },
    { x: [95.44, 114.2], z: [-52.5, -51.3], kind: "concrete" },
    // Stair 5 (new): west, south, and east round door ST5-4
    { x: [47.0, 47.6], z: [-60.9, -50.7], kind: "concrete" },
    { x: [47.0, 67.4], z: [-51.3, -50.7], kind: "concrete" },
    { x: [66.8, 67.4], z: [-57.1, -51.3], kind: "concrete" },
    { x: [66.8, 67.4], z: [-60.9, -60.6], kind: "concrete" },
    // Stair 1's hall: west, north (to door ST1-4B), and east
    { x: [57.0, 57.6], z: [-16.6, -7.28], kind: "concrete" },
    { x: [57.6, 82.2], z: [-16.6, -16.0], kind: "concrete" },
    { x: [86.3, 86.9], z: [-16.6, -7.28], kind: "concrete" },
  ] as MainWall[],
  doors: [
    { tag: "ST5-4", along: "z", plane: 67.1, span: [-60.6, -57.1], t: 0.6, kind: "concrete" },
    { tag: "ST4-4", along: "x", plane: -51.9, span: [114.2, 117.24], t: 1.2, kind: "concrete" },
    { tag: "ST1-4B", along: "x", plane: -16.3, span: [82.2, 86.3], t: 0.6, kind: "concrete" },
    // south into the tower's Stair 1, on the lining's face
    { tag: "ST1-4", along: "x", plane: GZ.B - 1.2 - 0.08, span: [80.4, 84.0], t: 0.15, header: false },
  ] as MainDoor[],
  cased: [{ tag: "450", along: "z", plane: 94.97, span: [-50.85, -46.65], t: 0.94, kind: "concrete" }] as MainDoor[],
  elevators: MAIN_L2.elevators,
  // Stair 5, up to Level 5 (14 ft) in three flights (3/A106's isometric):
  // west along the north wall from door ST5-4, back east, then west again
  // over the first, landing at the west end by door ST5-5
  stairs: [
    { along: "x", from: 63.3, to: 53.3, side: [-60.7, -56.2], y: [0, 14 / 3], rail: 1 },
    { along: "x", from: 53.3, to: 63.3, side: [-56.0, -51.3], y: [14 / 3, 28 / 3], rail: 0 },
    { along: "x", from: 63.3, to: 53.3, side: [-60.7, -56.2], y: [28 / 3, 14], rail: 1 },
  ] as MainFlight[],
  landings: [
    { x: [47.6, 53.3] as R2, z: [-60.7, -51.3] as R2, y: 14 / 3 },
    { x: [63.3, 66.8] as R2, z: [-60.7, -51.3] as R2, y: 28 / 3 },
  ],
  guards: [
    { x: [111.1, 111.4] as R2, z: [-56.6, -52.5] as R2 }, // Stair 4
    { x: [65.75, 71.5] as R2, z: [-12.2, -11.9] as R2 }, // Stair 1
    { x: [65.75, 66.05] as R2, z: [-16.0, -12.2] as R2 },
  ],
  // Stair 5: the Level 5 floor only at its west landing (door ST5-5)
  l5Holes: [{ x: [53.3, 66.8] as R2, z: [-60.7, -51.3] as R2 }],
  toilets: [] as MainFixture[],
  lavs: [] as MainFixture[],
  urinals: [] as MainFixture[],
  screens: [] as { x: number; z: R2 }[],
  fountains: [] as (MainFixture & { top: number })[],
};

// Level 5 (lower plan, page 21; Collin 2026-12-03): Bathrooms 520-525 along
// the north wall west of Stair 5 (single-user rooms off a 3'-0" corridor,
// door ST5-5 into the stair at its end), Elevators 550 (door 550 south), and
// the rest "NO WORK": tenant spaces 501, 502 and 503 split by the old masonry
// at x 63 and grid 5 (each with a 4'-0" opening), the north strip closed off
// by a wall with a wide opening to 502. Not built here: Stairs 6, 6.1 and 3
// (drawn light; built with Level 5.5, Collin 2026-12-03). Local y: 0 is the
// Level 5 floor; the Level 5.5 slab (161') is its ceiling, open to below over
// 501 and the middle of 503 (the Level 5.5 plan's "OPEN TO BELOW").
const L5_N = MAIN_L1.lining - 62 + 0.0; // the north wall's lining face (z)
// Stair 3 is the old concrete switchback over the ST1-3 stair, and the
// demolition plans take it out from Level 3 up (AD102 L3, AD104 L4 + L5: its
// treads removed, the room's walls, door and east landing kept). So there is
// no Stair 3 flight here and no hole for it in the Level 4, 5 or 5.5 floors
// (Collin 2026-12-08: "Follow demolition"; the L5.5 / E6 plans' leftover
// pieces are existing background in a NO WORK area).
// Stair 3's room, the same on Levels 5 and 5.5: a CMU enclosure (Collin
// 2026-12-08: "This stairwell enclosure should be a CMU wall")
// Placed as A104 Level 5 draws it (Collin 2026-12-08: "match drawing";
// measured at 9 pt/ft, z off the east wall's inside face -7.28): the long wall
// z -14.32..-13.68, its door (no tag on the plan, a 3'-0" leaf hinged at the
// south jamb, swinging out of the room) at x 102.40-105.57 on Level 5 only;
// the Level 5.5 plan draws the wall unbroken.
const STAIR3_COLUMN_FACE = -7.7; // the old column's south face (z [-7.7, -5.7])
const STAIR3_Z: R2 = [-14.32, -13.68];
const STAIR3_DOOR: R2 = [102.4, 105.57];
// the short wall on to the column at grid 7 (Collin 2026-12-08: "connect the
// same CMU wall to the column")
const STAIR3_SOUTH: MainWall = { x: [97.74, 98.38], z: [STAIR3_Z[0], STAIR3_COLUMN_FACE], kind: "cmu" };
const STAIR3_WALLS: MainWall[] = [{ x: [97.74, 117.24], z: STAIR3_Z, kind: "cmu" }, STAIR3_SOUTH];
const STAIR3_WALLS_L5: MainWall[] = [
  { x: [97.74, STAIR3_DOOR[0]], z: STAIR3_Z, kind: "cmu" },
  { x: [STAIR3_DOOR[1], 117.24], z: STAIR3_Z, kind: "cmu" },
  STAIR3_SOUTH,
];
// Stair 5's walls on Levels 5 and 5.5: its door (ST5-5, ST5-5.5) in the
// south wall by the west corner, as A104 and A106 draw it (Collin 2026-12-08:
// "Do the rest of the buildings interiors"; it was in the west wall)
const ST5_UPPER_DOOR: R2 = [47.9, 50.9];
const STAIR5_UPPER_WALLS: MainWall[] = [
  { x: [47.0, 47.6], z: [-60.9, -50.7], kind: "concrete" },
  { x: [47.6, ST5_UPPER_DOOR[0]], z: [-51.3, -50.7], kind: "concrete" },
  { x: [ST5_UPPER_DOOR[1], 67.4], z: [-51.3, -50.7], kind: "concrete" },
  { x: [66.8, 67.4], z: [-60.9, -51.3], kind: "concrete" },
];
// Room 501 is double height (Level 5.5's "OPEN TO BELOW", Collin 2026-12-04):
// out to the back faces of its north wall and the x 63 masonry, so the walls,
// column and shaft round it run unbroken from the Level 5 floor to the E6 slab
export const L5_DOUBLE_HEIGHT = { x: [17.27, 63.6] as R2, z: [-43.4, -7.28] as R2 };
export const MAIN_L5 = {
  columns: COLUMNS_UP_TOP(),
  walls: [
    // the north strip's wall, open to 502 between x 64 and 73
    { x: [17.27, 64.0], z: [-43.4, -42.7], kind: "masonry" },
    { x: [73.0, 76.0], z: [-43.4, -42.7], kind: "masonry" },
    // the old masonry between 501 and 502, and grid 5 (503), each open 4'-0"
    { x: [62.9, 63.6], z: [-42.7, -41.0], kind: "masonry" },
    { x: [62.9, 63.6], z: [-37.0, -7.28], kind: "masonry" },
    { x: [76.0, 77.16], z: [-51.3, -41.0], kind: "masonry" },
    { x: [76.0, 77.16], z: [-37.0, -7.28], kind: "masonry" },
    // Elevators 550: the masonry south of it (door 550); its east side is
    // the old core's lining on the tower terrace
    { x: [77.16, 88.9], z: [-45.4, -44.6], kind: "masonry" },
    { x: [92.5, 117.24], z: [-45.4, -44.6], kind: "masonry" },
    ...STAIR5_UPPER_WALLS,
    // Bathrooms: the north rooms 523, 524, 525 ...
    { x: [26.9, 27.3], z: [L5_N, -54.0], kind: "stud" },
    { x: [36.7, 37.2], z: [L5_N, -54.0], kind: "stud" },
    { x: [17.27, 18.5], z: [-54.0, -53.5], kind: "stud" },
    { x: [21.5, 31.6], z: [-54.0, -53.5], kind: "stud" },
    { x: [34.6, 39.6], z: [-54.0, -53.5], kind: "stud" },
    { x: [42.6, 47.0], z: [-54.0, -53.5], kind: "stud" },
    // ... and the south ones 522, 521, 520
    { x: [17.27, 22.5], z: [-50.4, -49.9], kind: "stud" },
    { x: [25.5, 28.6], z: [-50.4, -49.9], kind: "stud" },
    { x: [31.6, 37.2], z: [-50.4, -49.9], kind: "stud" },
    { x: [26.6, 27.0], z: [-49.9, -43.4], kind: "stud" },
    { x: [36.7, 37.2], z: [-49.9, -43.4], kind: "stud" },
    { x: [37.2, 40.0], z: [-49.6, -49.1], kind: "stud" },
    { x: [43.3, 44.0], z: [-49.6, -43.4], kind: "stud" },
    // Stair 3's room (the plan's rectangle, open at its south end), with its door
    ...STAIR3_WALLS_L5,
  ] as MainWall[],
  doors: [
    { tag: "550", along: "x", plane: -45.0, span: [88.9, 92.5], t: 0.8, kind: "masonry" },
    // Stair 3's room (untagged on A104; "ST3-5" is a model name only)
    { tag: "ST3-5", along: "x", plane: (STAIR3_Z[0] + STAIR3_Z[1]) / 2, span: STAIR3_DOOR, t: STAIR3_Z[1] - STAIR3_Z[0], kind: "cmu" },
    { tag: "ST5-5", along: "x", plane: -51.0, span: ST5_UPPER_DOOR, t: 0.6, kind: "concrete" },
    { tag: "523", along: "x", plane: -53.75, span: [18.5, 21.5], t: 0.5 },
    { tag: "524", along: "x", plane: -53.75, span: [31.6, 34.6], t: 0.5 },
    { tag: "525", along: "x", plane: -53.75, span: [39.6, 42.6], t: 0.5 },
    { tag: "522", along: "x", plane: -50.15, span: [22.5, 25.5], t: 0.5 },
    { tag: "521", along: "x", plane: -50.15, span: [28.6, 31.6], t: 0.5 },
    { tag: "520", along: "x", plane: -49.35, span: [40.0, 43.3], t: 0.5 },
  ] as MainDoor[],
  cased: [
    { tag: "N", along: "x", plane: -43.05, span: [64.0, 73.0], t: 0.7, kind: "masonry" },
    { tag: "501", along: "z", plane: 63.25, span: [-41.0, -37.0], t: 0.7, kind: "masonry" },
    { tag: "503", along: "z", plane: 76.58, span: [-41.0, -37.0], t: 1.16, kind: "masonry" },
  ] as MainDoor[],
  elevators: MAIN_L2.elevators,
  // up to Level 5.5 (9 ft): Stair 5 east then back west (landing by door
  // ST5-5.5); Stair 6 east up to a landing at the foot of the bay stair
  // (DECK_STAIRS) on up to E6. Stair 3 is demolished (see STAIR3_WALLS).
  stairs: [
    { along: "x", from: 53.3, to: 63.3, side: [-56.0, -51.3], y: [0, 4.5], rail: 0 },
    { along: "x", from: 63.3, to: 53.3, side: [-60.7, -56.2], y: [4.5, 9], rail: 1 },
    { along: "x", from: 44.0, to: 55.9, side: [-10.5, -7.4], y: [0, 9] },
  ] as MainFlight[],
  landings: [{ x: [63.3, 66.8] as R2, z: [-60.7, -51.3] as R2, y: 4.5 }],
  // the Level 5.5 slab: open to below over 501 and the middle of 503
  // (the Level 5.5 plan), and the stairs up
  l55Holes: [
    { x: [17.3, 62.9] as R2, z: [-42.7, -7.3] as R2 }, // open to below; MainInterior notches L5_DOUBLE_HEIGHT out of the outline instead (must stay first)
    { x: [83.4, 109.6] as R2, z: [-38.3, -16.7] as R2 },
    { x: [53.3, 66.8] as R2, z: [-60.7, -51.3] as R2 }, // Stair 5
  ],
  toilets: [
    ...[25.35, 28.75, 45.25].map((x) => ({ at: [x, L5_N] as XZ, back: [0, -1] as XZ })),
    ...[18.6, 35.4, 38.8].map((x) => ({ at: [x, -43.4] as XZ, back: [0, 1] as XZ })),
  ] as MainFixture[],
  lavs: [
    ...[20.0, 34.25, 39.75].map((x) => ({ at: [x, L5_N] as XZ, back: [0, -1] as XZ })),
    ...[24.1, 29.75, 42.0].map((x) => ({ at: [x, -43.4] as XZ, back: [0, 1] as XZ })),
  ] as MainFixture[],
  urinals: [] as MainFixture[],
  screens: [] as { x: number; z: R2 }[],
  fountains: [] as (MainFixture & { top: number })[],
};

// Level 5.5, the mezzanine at 161' (upper plan, page 22; Collin 2026-12-03):
// all "NO WORK". The Kitchen along the north wall and down between the old
// masonry at x 63 and grid 5, the Rest. Mezz east of grid 5 round its opening
// to Level 5 (guarded), Elevators 550-M, Stair 5 on up to E6 (door ST5-5.5),
// Stair 3's (empty) room, and the landing at the foot of the bay stair. West of
// x 63 the floor is open to Level 5. Local y: 0 is the Level 5.5 floor; the
// E6 slab (170') over it.
export const MAIN_L55 = {
  columns: COLUMNS_UP_TOP(),
  walls: [
    // the Kitchen's edges on the open area: its south wall and the x 63 masonry
    { x: [17.27, 62.9], z: [-43.4, -42.7], kind: "masonry" },
    { x: [62.9, 63.6], z: [-42.7, -7.28], kind: "masonry" },
    // grid 5, with its 4'-0" opening
    { x: [76.0, 77.16], z: [-51.3, -41.0], kind: "masonry" },
    { x: [76.0, 77.16], z: [-37.0, -7.28], kind: "masonry" },
    // Elevators 550-M
    { x: [77.16, 88.9], z: [-45.4, -44.6], kind: "masonry" },
    { x: [92.5, 117.24], z: [-45.4, -44.6], kind: "masonry" },
    ...STAIR5_UPPER_WALLS,
    ...STAIR3_WALLS,
  ] as MainWall[],
  doors: [
    { tag: "550-M", along: "x", plane: -45.0, span: [88.9, 92.5], t: 0.8, kind: "masonry" },
    { tag: "ST5-5.5", along: "x", plane: -51.0, span: ST5_UPPER_DOOR, t: 0.6, kind: "concrete" },
  ] as MainDoor[],
  cased: [{ tag: "5.5", along: "z", plane: 76.58, span: [-41.0, -37.0], t: 1.16, kind: "masonry" }] as MainDoor[],
  elevators: MAIN_L2.elevators,
  // Stair 5 on up to E6 (9 ft): one flight east along the north wall, so it
  // lands by door ST5-6 at the stair's east end (the E6 plan)
  stairs: [{ along: "x", from: 53.3, to: 63.3, side: [-60.7, -56.2], y: [0, 9], rail: 1 }] as MainFlight[],
  landings: [
    // Stair 6's landing, at the bay stair's foot (in the open area)
    { x: [55.9, 59.8] as R2, z: [-10.5, -7.4] as R2, y: 0 },
  ],
  guards: [
    // round the Rest. Mezz opening
    { x: [83.1, 109.9] as R2, z: [-38.6, -38.3] as R2 },
    { x: [83.1, 109.9] as R2, z: [-16.7, -16.4] as R2 },
    { x: [83.1, 83.4] as R2, z: [-38.3, -16.7] as R2 },
    { x: [109.6, 109.9] as R2, z: [-38.3, -16.7] as R2 },
    // Stair 5: the drop past the west landing to the flight below
    { x: [53.3, 53.6] as R2, z: [-56.0, -51.3] as R2 },
  ],
  // the E6 slab: Stair 5 and the bay stair's hatch (DECK_HATCH)
  e6Holes: [
    { x: [53.3, 63.3] as R2, z: [-60.7, -56.2] as R2 },
    { x: [56.0, 59.8] as R2, z: [-23.0, -10.0] as R2 },
  ],
  toilets: [] as MainFixture[],
  lavs: [] as MainFixture[],
  urinals: [] as MainFixture[],
  screens: [] as { x: number; z: R2 }[],
  fountains: [] as (MainFixture & { top: number })[],
};

// Level E6, 170' (lower plan, page 22; Collin 2026-12-03): built inside only
// along the north wall, under the Auger roof (the Level 6 South Deck, the
// central gable's bay and the east sheds are already modeled, open from
// 170'): Stair 5's top (door ST5-6 south out of it into 606), Elevators 650
// (door 650), and the rest "NO WORK" (the "future restrooms" left out).
// Local y: 0 is the E6 floor; the Auger roof slab over it.
export const MAIN_E6 = {
  columns: COLUMNS_UP_TOP().filter((c) => (c.z[0] + c.z[1]) / 2 < -42.4),
  walls: [
    { x: [47.0, 47.6], z: [-60.9, -50.7], kind: "concrete" },
    { x: [47.6, 63.0], z: [-51.3, -50.7], kind: "concrete" },
    { x: [66.0, 67.4], z: [-51.3, -50.7], kind: "concrete" },
    { x: [66.8, 67.4], z: [-60.9, -51.3], kind: "concrete" },
    // Elevators 650
    { x: [77.16, 88.9], z: [-45.4, -44.6], kind: "masonry" },
    { x: [92.5, 94.4], z: [-45.4, -44.6], kind: "masonry" },
  ] as MainWall[],
  doors: [
    { tag: "ST5-6", along: "x", plane: -51.0, span: [63.0, 66.0], t: 0.6, kind: "concrete" },
    { tag: "650", along: "x", plane: -45.0, span: [88.9, 92.5], t: 0.8, kind: "masonry" },
  ] as MainDoor[],
  cased: [] as MainDoor[],
  elevators: MAIN_L2.elevators,
  stairs: [] as MainFlight[],
  landings: [] as { x: R2; z: R2; y: number }[],
  guards: [
    { x: [53.3, 63.3] as R2, z: [-56.2, -55.9] as R2 },
    { x: [53.0, 53.3] as R2, z: [-60.7, -56.2] as R2 },
  ],
  toilets: [] as MainFixture[],
  lavs: [] as MainFixture[],
  urinals: [] as MainFixture[],
  screens: [] as { x: number; z: R2 }[],
  fountains: [] as (MainFixture & { top: number })[],
};

// ---- Concrete wall columns (pilasters) -------------------------------------
// Light-gray concrete columns standing slightly proud of the brick. Collin
// (2026-11-25): "these columns exist all over the building". Each one is
// measured on the 040 elevations (A401 west, A402 south + north, A403 east) as
// an unhatched vertical strip; top = where that strip meets the brick band.
// Each column is as deep as it is wide (the floor plans; Collin 2026-11-27):
// `proud` past the wall line, the rest behind it, so a window ending on a
// column shows only gray column at its jamb.
export const PIER = { proud: 0.3 };
export type Pier = { name: string; y0: number; top: number; poly: XZ[] };
const GRADE = -1.2; // where the facade drawings stop
// the finished ground: A401-A403 draw it 2'-11" below grade 100' (97'-1"), so the
// walkways down to it show; the concrete foundation and the columns run down
// to it (Collin 2026-11-28)
export const FINISH_GRADE = -35 / 12;
// World datum (Collin 2026-11-28: "set y to 97'1\"", parking lot level): the
// scene's y = 0 is the parking lot. Everything in this file stays measured from
// Level 1 (100'-0" = 0); <Building> is lifted by BUILDING_LIFT to sit on it.
export const BUILDING_LIFT = -FINISH_GRADE;
export const PARKING_ELEVATION = 100 + FINISH_GRADE; // 97'-1", the drawing elevation of world y = 0
// 1/A100: the poured concrete ramp along the wing's oblique west wall
// (Collin 2026-11-29). From the parking lot (97'-1") between grids 12 and 13
// it slopes up north (~1:20) to 100'-0", then runs level past door 102A to
// Stair 4's door ST4-1A. Its outer edge parallels the wall, 6'-0" out (the
// plan's line, carried straight on past grid 9 in front of Stair 4).
export const WEST_RAMP = {
  width: 6,
  xLandingEnd: 109.8, // the level landing's north end, past ST4-1A
  xTop: 134.6, // where the slope meets the landing
  xFoot: 193.5, // at the parking lot, between grids 12 and 13
  top: 0, // 100'-0"
};
// the ramp's handrail (Collin 2026-11-29): up its outer edge from near the
// foot, turning in at the landing's north end to die into Stair 4's wall just
// past door ST4-1A. Black steel pipe on posts, a mid rail between.
// steps down from the L1 south deck to the parking lot (Collin 2026-11-29):
// off the deck's east edge (x GX.g2) where it stands 4'-3" past the west
// deck, in that notch beside the west deck's face; concrete like the decks,
// 5 risers of 7" (100'-0" to 97'-1") on 11" treads; a handrail on the open
// (south) side, continuing the deck guard's line, 12" past the bottom riser
export const SW_DECK_STEPS = {
  x0: 16.07, // GX.g2, the top nosing
  z: [-72, -67.7] as [number, number],
  risers: 5,
  tread: 11 / 12,
  rail: { ext: 1.0, landPost: 3 / 12 }, // the guard runs 12" past the bottom riser; the slope lands on a post 3" off its toe
};
// the same steps off the L1 east deck (Collin 2026-11-29): down from its
// edge (z 8) toward the parking lot, in the corner beside the deck's bump-out
// north of the tower (its side face at x 93.4); the handrail on the open
// (north) side, from the deck guard's end post
export const EAST_DECK_STEPS = {
  x: [93.4, 99] as [number, number],
  z0: 8, // the top nosing, on the deck's edge
  risers: SW_DECK_STEPS.risers,
  tread: SW_DECK_STEPS.tread,
  rail: SW_DECK_STEPS.rail,
};
// the Level 1 deck guards and the deck steps' guard (TubeGuard.tsx; Collin
// 2026-11-29): 2" round tube top rail and posts, a 2" tube bottom rail 3"
// above the concrete (open beneath), small horizontal steel slats between
export const TUBE_GUARD = {
  color: "#3e3c39", // lifted off black so the tubes' shading reads (Collin 2026-11-29)
  d: 2 / 12,
  h: 3.5, // top of the top rail above the walking surface
  bottom: 3 / 12, // least clear under the bottom rail (it rises to keep the slat gaps equal)
  slat: { h: 0.75 / 12, t: 0.25 / 12, gap: 3 / 12 }, // 3/4" bars, 3" clear (Collin 2026-11-29)
  postEvery: 6,
  // where a guard returns to a wall or pier it stops with a post standing
  // this clear of the face (Collin 2026-11-29)
  wallGap: 1 / 12,
};
export const WEST_RAMP_RAIL = {
  xStart: 192.5, // a foot up the slope from the ramp's foot
  xTurn: 111.0, // ~1' past ST4-1A's north jamb (112.11)
  inset: 0.25, // in from the ramp's outer edge
  h: 3.0, // top of rail above the walking surface (36")
  mid: 1.5,
  pipe: 1.9 / 12, // 1 1/2" pipe, OD
  postEvery: 5,
};
// the black HM doors onto the ramp's landing (HM_DOOR; Collin 2026-11-29),
// frame outlines measured on A401; both hinged on the right seen from outside
// (1/A100 swings). ST4-1A replaces the elevation's small window there: from
// that window's head down to the landing.
// the wing's last two walls in 3D tan brick the same way (Collin 2026-11-30):
// grid B from the main NE corner column to grid 10 (outside +z; W29 and the
// HM door EAST_HM_DOOR in it), and the grid 10 return from there out to the
// wing's east wall (outside -x). Both carry the roof's brick parapet and its
// rowlock cap on round from the east wall.
export const WING_GRID_B_BRICK = {
  seed: 191,
  returnSeed: 197,
  colFace: 118.74, // the main NE corner column's east face (x g9 - 0.6 + 0.9)
};
// the HM door at Level 1 just north of grid 9 on the east face (Collin
// 2026-11-30): // a typical HM door (HM_DOOR, 3'-0" x 7'-0" leaf in its 2"
// frame), left hand reverse (hinged on the left seen from outside, out-
// swinging; Collin 2026-11-30), its jamb against the main NE corner column's
// face. The drawn door, window and stone sill there are gone: the wall is 3D
// brick now (WING_GRID_B_BRICK), the frame flush with its face.
export const EAST_HM_DOOR = {
  u: [WING_GRID_B_BRICK.colFace, WING_GRID_B_BRICK.colFace + 3 + 4 / 12] as [number, number],
  y: [0, 7 + 2 / 12] as [number, number],
  hinge: "left" as const,
};
export const WEST_HM_DOORS = {
  st41a: { u: [112.11, 115.9] as [number, number], y: [0, 7.11] as [number, number], hinge: "right" as const },
  d102a: { u: [126.37, 130.14] as [number, number], y: [0, 7.19] as [number, number], hinge: "right" as const },
  // they stand this far out from the drawing plane, so the leaf reads in
  // front of the drawn door (102A now sits in the 3D CMU, WING_WEST_BRICK:
  // flush with its face)
  proud: 2.5 / 12,
};
// The wing's west wall (A401, grid 9 to 13) in 3D (Collin 2026-11-29): tan
// brick between the columns from the ground to the roof, and on up as the
// roof's brick parapet, brick on its deck side too (it shows through the
// roof guard) under a rowlock cap; CMU around door 102A (measured on the
// sheet: its block patch, squared off, 14 courses high); a new column at
// grid 9, from the corner to W4's jamb (the sheet's light strip there).
// Elevation coordinates u (= x), as the windows.
export const WING_WEST_BRICK = {
  seed: 141,
  cmu: { u: [125.25, 133.7] as [number, number], top: 14 * (8 / 12) },
  col9: { u: [GX.g9, 120.26] as [number, number] },
  cap: 0.3, // rowlock course
  // the brick and block stop at 100'-0"; below, the 3D concrete foundation
  // (Collin 2026-11-29)
  bottom: 0,
};
// The wing's north wall (2/A402, x = grid 13) in 3D the same way (Collin
// 2026-11-29): concrete to 100'-0", tan brick from there to the parapet cap
// (over the columns from their tops), the roof's brick parapet open where
// the north stair steps onto the roof (NORTH_STAIR_GAP), and a corrugated
// steel panel in the small square opening (measured on the sheet: its
// inside, z -50.30 to -47.93, 12.11' to 14.55'). Elevation coordinates u
// (= z), as the windows.
export const WING_NORTH_BRICK = {
  seed: 161,
  corrugated: { u: [-50.3, -47.93] as [number, number], y: [12.11, 14.55] as [number, number] },
};
// The wing's east wall (the oblique one, A403 right) in 3D the same way
// (Collin 2026-11-29): concrete to 100'-0", tan brick to the parapet cap,
// stone sills under the two Level 1 windows (W26, W27). Its bay between the
// columns at the light well is the Tree Box (1/A638, 2/A102): the shell wall
// open from the top of the Level 2 planter wall to the bottom of the concrete
// beam under Level 3, the tree and the TreeBox glazing showing behind; over
// the beam the typical brick parapet runs on (Collin 2026-12-06: it was a
// steel parapet at the tree grate). The other bays carry the same exposed
// concrete band under Level 3, column to column, from the windows' heads
// (the site photo; Collin 2026-12-06).
// The wall's top level with the Tree Box basin's (TREE_BOX, 4'-6" over Level
// 2) under a metal coping that runs on over the basin wall; the beam 2.37'
// deep (measured on 1/A638, 80.6 px/ft at the 1.5x render). Elevation
// coordinates u (= x): the bay runs between the two columns' centers.
export const WING_EAST_BRICK = {
  seed: 181,
  treeBox: {
    u: [160.4, 181.5] as [number, number],
    sill: H.l2 + TREE_BOX.wallH,
    coping: { h: 0.12, proud: 1 / 12, color: "#8f918e" }, // galvanized
    head: H.l3 - 2.37,
  },
  // the exposed concrete band in the bays beside the Tree Box: from the
  // Level 2 windows' rough opening heads (W30, W31: the 2 Wythe shelf angle
  // line) to Level 3, its face in the brick's
  band: { y: [21.84, H.l3] as [number, number] },
};
const unit = (a: XZ, b: XZ): XZ => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
};
// a column on a straight wall: centered at `c`, `out` = outward wall normal
const wallPier = (name: string, c: XZ, out: XZ, w: number, y0: number, top: number): Pier => {
  const along: XZ = [-out[1], out[0]];
  const pt = (s: number, o: number): XZ => [
    c[0] + along[0] * s + out[0] * o,
    c[1] + along[1] * s + out[1] * o,
  ];
  const h = w / 2;
  return {
    name,
    y0,
    top,
    poly: [pt(-h, PIER.proud), pt(h, PIER.proud), pt(h, PIER.proud - w), pt(-h, PIER.proud - w)],
  };
};
// a column wrapping a convex corner `v`; uA / uB run along the two walls away from it
const cornerPier = (name: string, v: XZ, uA: XZ, uB: XZ, w: number, y0: number, top: number): Pier => {
  // outward normal of wall u: perpendicular to u, pointing away from the other wall
  const perp = (u: XZ, other: XZ): XZ => {
    const n: XZ = [-u[1], u[0]];
    const s = n[0] * other[0] + n[1] * other[1] > 0 ? -1 : 1;
    return [n[0] * s, n[1] * s];
  };
  const nA = perp(uA, uB);
  const nB = perp(uB, uA);
  const e = PIER.proud;
  const P = (a: number, b: number, oa: number, ob: number): XZ => [
    v[0] + uA[0] * a + uB[0] * b + nA[0] * oa + nB[0] * ob,
    v[1] + uA[1] * a + uB[1] * b + nA[1] * oa + nB[1] * ob,
  ];
  return { name, y0, top, poly: [P(0, 0, e, e), P(w, 0, e, 0), P(w, w, 0, 0), P(0, w, 0, e)] };
};

export const wingWestZ = (x: number) =>
  WING_WEST.z9 + ((x - GX.g9) * (WING_WEST.z13 - WING_WEST.z9)) / (GX.g13 - GX.g9);
const WING_W_IN = unit([GX.g13, WING_WEST.z13], [GX.g9, WING_WEST.z9]); // NW corner -> grid 9
const WING_W_OUT: XZ = [-WING_W_IN[1], WING_W_IN[0]]; // outward, toward -z
// Tops. Main block: under the Auger roof slab (176'-6"), which caps them;
// on the east face the columns stop under the top brick band at ~171'-5".
const MAIN_TOP = MAIN.top - MAIN_ROOF_SLAB; // under the roof slab
// W53's north jamb (A401, west face) and the precast face: the column spans them
const W53_NORTH_JAMB = 73.6;
const GRID5_WEST_COLUMN = (W53_NORTH_JAMB + NEW_PRECAST.x[0]) / 2;
const DECK_CURB_TOP = 72.0; // see SOUTH_DECK
// the Level 6 South Deck's roof edge (Collin 2026-11-27): the grey band on
// A403 / A402 at the deck line (170'-0" to 170'-7") is the roofline, the brick
// above it a parapet. An 8" slab edge like the north roof edges, out flush with
// the columns' outer faces; the columns under it stop at its underside (just
// below the deck surface, so their tops stay hidden inside the deck slab).
// Runs along the east face from the SE corner over the grid-4 column (x 57.2),
// and around the corner along the south face to the grid-G column (z -43.1),
// which keeps rising to the Auger roof.
export const SOUTH_DECK_EDGE = {
  y: [70.6 - 0.67, 70.6] as [number, number],
  out: PIER.proud, // outer face, past the wall plane
  in: 0.25, // inner face, inside the wall (hidden in the brick curb)
  x1: 57.2 + 1, // east face: to the grid-4 column's north side
  z0: -43.1 + 1, // south face: to the grid-G column's east side
};
const DECK_EDGE_UNDERSIDE = SOUTH_DECK_EDGE.y[0];
// Wing: every face's columns stop at the roof (124'), brick infill above them
// to the cap, mesh guard above that (Collin 2026-11-25: east matches north).
const WING_BAND = 24;

// wing east wall: outward normal (toward +z, true east)
const WING_E_DIR = unit([GX.g10, WING_EAST.z10], [GX.g13, WING_EAST.z13]);
const WING_E_OUT: XZ = [-WING_E_DIR[1], WING_E_DIR[0]];
// the wing east wall's two piers in line with the light well's sides (A403)
const WING_E_PIER = { x: [160.4, 181.5] as [number, number], w: 1.6 };
// z on a wing east pier's inside face at x
const wingPierInnerZ = (px: number, x: number) =>
  wingEastZ(px) + (PIER.proud - WING_E_PIER.w - (x - px) * WING_E_OUT[0]) / WING_E_OUT[1];

// the NW corner column's plan extent (see PIERS)
export const NW_CORNER_COLUMN = {
  x: [NORTH_WEST_WALL.columns[0].x[0], GX.g9 + PIER.proud] as [number, number],
  z: [PRECAST_TOWER.z[1] - PIER.proud, WEST_ROOF_EDGE.cornerCap.z1] as [number, number], // west edge, east edge
};
// the door and low window on the precast north face (A402, z -46.4 to -55.0 on
// the sheet) move west to clear that column's west edge
// the main skeleton's two columns on grid 9 (the NW corner column, the z
// -26.1 one), along it: below the wing roof as above (PIERS)
export const GRID9_COLUMN_OUT = 2.04; // below the wing roof (1/A102)
export const GRID9_COLUMNS: R2[] = [NW_CORNER_COLUMN.z, [-26.1 - 1, -26.1 + 1]];
export const NORTH_DOOR_SHIFT = { z: [PRECAST_TOWER.z[1], -56.0] as [number, number], by: 0.4 };
export const PIERS: Pier[] = [
  // ---- main block corners
  // stops under the Level 6 South Deck's roof edge (SOUTH_DECK_EDGE)
  cornerPier("main SE corner", [GX.g2, GZ.B], [1, 0], [0, -1], 2, FINISH_GRADE, DECK_EDGE_UNDERSIDE),
  cornerPier("main SW corner", [GX.g2, GZ.K], [1, 0], [0, 1], 2, FINISH_GRADE, MAIN_TOP),
  // stops under the stone band (A402)
  cornerPier("main NE corner, above wing roof", [GX.g9, GZ.B], [-1, 0], [0, -1], 1.5, H.l3, EAST_EDGE_UNDERSIDE),
  // below the wing roof the same column carries on down the east face to the
  // ground, same width and face as above (Collin 2026-11-27)
  wallPier("main NE corner, below wing roof", [GX.g9 - 0.6, GZ.B], [0, 1], MAIN_NE_COLUMN_W, FINISH_GRADE, H.l3),
  // ---- main east (A403): grids 3, 4, 7
  // grid 7 stops at the 170' roofline under the sheds (Collin 2026-11-26);
  // grids 3 and 4 under the South Deck's roof edge (Collin 2026-11-27)
  ...[37.1, 57.2, 97.4].map((x) =>
    wallPier(`main east x ${x}`, [x, GZ.B], [0, 1], 2, FINISH_GRADE, x === 97.4 ? EAST_EDGE_UNDERSIDE : DECK_EDGE_UNDERSIDE),
  ),
  // ---- main west (A401): grids 3, 4, and grid 5 beside the elevator enclosure.
  // The grid-5 column is not where A401 draws it: Google Earth shows it filling
  // the gap from the New Precast Structure to W53's north jamb (Collin 2026-11-26)
  ...[37.35, 57.2, GRID5_WEST_COLUMN].map((x) =>
    wallPier(`main west x ${x}`, [x, GZ.K], [0, -1], 2, FINISH_GRADE, MAIN_TOP),
  ),
  // ---- main south (A402 left): near grids G and D/E
  ...[-43.1, -25.4].map((z) =>
    wallPier(`main south z ${z}`, [GX.g2, z], [-1, 0], 2, FINISH_GRADE, z > -42.4 ? DECK_EDGE_UNDERSIDE : MAIN_TOP),
  ),
  // ---- main north above the wing roof (A402 right)
  wallPier("main north z -26.1", [GX.g9, -26.1], [1, 0], 2, H.l3, NORTH_BAND.bottom),
  // below the wing roof the main skeleton's grid 9 columns carry on down
  // through the wing to below grade, same width and face as above (Collin
  // 2026-12-08: the main block is one concrete skeleton, the wing perhaps
  // added after), standing 2'-0" out from grid 9 into the wing as 1/A102
  // draws them; back to the old core's lining face
  ...GRID9_COLUMNS.map((z, i) => ({
    name: `main north grid 9 column ${i}, below wing roof`,
    y0: FINISH_GRADE,
    top: H.l3,
    poly: [
      [GX.g9 + GRID9_COLUMN_OUT, z[0]],
      [GX.g9 + GRID9_COLUMN_OUT, z[1]],
      [GX.g9 - 1.2, z[1]],
      [GX.g9 - 1.2, z[0]],
    ] as XZ[],
  })),
  // NW corner: ONE column, from the wing roof up to the roof edge. It wraps the
  // grid -45.1 pier on the north face and the north block's NW corner column
  // above the precast roof; its west edge (z -46.6) runs down the New Precast
  // Structure's north face, proud of the concrete (Collin 2026-11-26)
  {
    name: "main NW corner column",
    y0: H.l3,
    top: EAST_EDGE_UNDERSIDE,
    poly: [
      [NW_CORNER_COLUMN.x[1], NW_CORNER_COLUMN.z[0]],
      [NW_CORNER_COLUMN.x[1], NW_CORNER_COLUMN.z[1]],
      [NW_CORNER_COLUMN.x[0], NW_CORNER_COLUMN.z[1]],
      [NW_CORNER_COLUMN.x[0], NW_CORNER_COLUMN.z[0]],
    ],
  },
  // ---- north block west wall above the precast roof: stop under the roof edge
  ...NORTH_WEST_WALL.columns.filter((c) => c !== NORTH_WEST_WALL.columns[0]).map((c) =>
    wallPier(c.name, [(c.x[0] + c.x[1]) / 2, NORTH_WEST_WALL.z], [0, -1], c.x[1] - c.x[0], PRECAST_TOWER.roof, EAST_EDGE_UNDERSIDE),
  ),
  // ---- wing NW corner (oblique west wall), grade to the brick band at 124'
  cornerPier("wing NW corner", [GX.g13, WING_WEST.z13], WING_W_IN, [0, 1], 1.5, FINISH_GRADE, WING_BAND),
  // ---- wing west at grid 9 (WING_WEST_BRICK.col9)
  wallPier(
    "wing west grid 9",
    [(WING_WEST_BRICK.col9.u[0] + WING_WEST_BRICK.col9.u[1]) / 2, wingWestZ((WING_WEST_BRICK.col9.u[0] + WING_WEST_BRICK.col9.u[1]) / 2)],
    WING_W_OUT,
    WING_WEST_BRICK.col9.u[1] - WING_WEST_BRICK.col9.u[0],
    FINISH_GRADE,
    WING_BAND,
  ),
  // ---- wing west (A401): grids 10, 11, 12
  ...[GX.g10, GX.g11, GX.g12].map((x) =>
    wallPier(`wing west x ${x}`, [x, wingWestZ(x)], WING_W_OUT, 1.7, FINISH_GRADE, WING_BAND),
  ),
  // ---- wing north (A402 right): near grids D and G
  ...[-25.4, -43.5].map((z) =>
    wallPier(`wing north z ${z}`, [GX.g13, z], [1, 0], 1.7, FINISH_GRADE, WING_BAND),
  ),
  // ---- wing east (A403 right): NE corner, two on the wall (they line up with
  // the light well walls), the grid 10 corner
  cornerPier("wing NE corner", [GX.g13, WING_EAST.z13], [-WING_E_DIR[0], -WING_E_DIR[1]], [0, -1], 1.6, FINISH_GRADE, WING_BAND),
  ...WING_E_PIER.x.map((x) =>
    wallPier(`wing east x ${x}`, [x, wingEastZ(x)], WING_E_OUT, WING_E_PIER.w, FINISH_GRADE, WING_BAND),
  ),
  cornerPier("wing east grid 10 corner", [GX.g10, WING_EAST.z10], WING_E_DIR, [0, -1], 1.6, FINISH_GRADE, WING_BAND),
];

// ---- Head house: corrugated volumes above the Auger level (A140 + 401/402/403)
export type Volume = {
  name: string;
  x: [number, number];
  z: [number, number];
  base: number;
  eave: number;
  ridge: number; // = eave for flat tops
  axis: "x" | "z"; // ridge direction
  mat: "metal" | "precast";
  // corrugated steel skin (Sheds.tsx) instead of a flat solid
  skin?: "corrugated";
  look?: CorrugatedLook; // skin color, default the old off-white steel
  // gable (default) or single slope: high along the a side (z[0] for axis x,
  // x[0] for axis z) at `ridge`, low along the b side at `eave`
  roof?: "gable" | "shed";
  // single slope only: which side is high (default a); axis x only for "b"
  high?: "a" | "b";
  // roof overhang past the walls (ft). a / b: the two eave sides (a = z[0] for
  // axis x, x[0] for axis z). end / start: the gable ends at the high / low end
  // of the ridge axis for axis x (x[1] / x[0]); for axis z, z[0] / z[1]
  overhang?: { start?: number; end: number; a: number; b: number };
  // an open bay in the a-side wall (axis z only): world z range, from the base
  // up to `top`, recessed `depth` into the volume
  opening?: { z: [number, number]; top: number; depth: number };
  // single slope only: a band along the low eave in another finish, `frac` of
  // the wall-to-wall run (the eave overhang goes with it)
  roofLow?: { look: CorrugatedLook; frac: number };
  // side walls not built because another volume's wall stands in the same
  // plane and covers them (two walls there flicker); corrugated skin only
  covered?: ("a" | "b")[];
};
// HB's roof: red over most of it, the lower part the pale weathered steel
// (Google Earth, Collin 2026-11-26). The split is read off the photo: an estimate.
const HB_ROOF_LOW = { look: "existing" as const, frac: 0.3 };
// 8" eaves on every roof (4/G160; Collin 2026-11-26)
export const EAVE = 8 / 12;
const EAVES = { start: EAVE, end: EAVE, a: EAVE, b: EAVE };
// the east wall line of sheds HA, HB and HC (A402 south, 8" inside the eave tips)
const HEAD_HOUSE_EAST_WALL = -46.3;
// HA and HB read as one building: HA gabled, HB a single slope that carries
// HA's east slope on up to the west face. Same eave on the east wall, same
// pitch (A402 south: both lines fall ~0.43; Collin 2026-11-26)
const HA_HB_EAVE = 85.4;
const HA_HB_PITCH = 0.43;
const HA_Z: [number, number] = [-57.1, HEAD_HOUSE_EAST_WALL];
const HB_Z: [number, number] = [GZ.K, HEAD_HOUSE_EAST_WALL];
export const HEAD_HOUSE: Volume[] = [
  {
    // walls z -57.1 to -46.3 (A402 south: the gable front, ridge on grid J);
    // HB shares its east wall line (Collin 2026-11-26)
    name: "HA grid 2-3 K-H",
    skin: "corrugated",
    // no eave at the north end, where it meets HB
    overhang: { ...EAVES, end: 0 },
    x: [16.07, 36.2],
    z: HA_Z,
    base: 77,
    eave: HA_HB_EAVE,
    ridge: HA_HB_EAVE + (HA_HB_PITCH * (HA_Z[1] - HA_Z[0])) / 2,
    axis: "x",
    mat: "metal",
  },
  {
    // single slope, high at the west face, falling east at HA's pitch (A402
    // south: ~192'-4" at grid K; A401 shows its high edge; Collin 2026-11-26)
    name: "HB grid 3-4 K-H",
    skin: "corrugated",
    look: "rustRed",
    roofLow: HB_ROOF_LOW,
    roof: "shed",
    // no eave at the south end, where it meets HA
    overhang: { ...EAVES, start: 0 },
    x: [36.2, 46.1],
    z: HB_Z,
    base: 77,
    eave: HA_HB_EAVE,
    ridge: HA_HB_EAVE + HA_HB_PITCH * (HB_Z[1] - HB_Z[0]),
    axis: "x",
    mat: "metal",
  },
  {
    // gable, ridge along x, gable end to the north (4/G160); eave and ridge
    // from the south elevation (A402)
    name: "HC tall shaft",
    skin: "corrugated",
    look: "rustRed",
    overhang: EAVES,
    x: [46.1, 57.7],
    z: [GZ.K, HEAD_HOUSE_EAST_WALL],
    base: 77,
    eave: 103.4,
    ridge: 107.2,
    axis: "x",
    mat: "metal",
  },
  {
    // lower than it was, single slope: low eave on the west face, set 36"
    // behind grid K, rising east to die into the central gable's west end
    // (Collin 2026-11-26; eave 186'-5" on A401, about 193'-4" at the high
    // side on A402, the same pitch as HB). No eave where it meets HC (south)
    // or the central gable (east).
    name: "HD grid 4-5 K-G",
    skin: "corrugated",
    roof: "shed",
    high: "b",
    overhang: { start: 0, end: EAVE, a: EAVE, b: 0 },
    // its high wall (z -42.4) is the central gable's west end wall, which is
    // taller all along it: only that one is built (Collin 2026-12-05)
    covered: ["b"],
    x: [57.7, 75.6],
    z: [GZ.K + 3, -42.4],
    base: 77,
    eave: 86.4,
    ridge: 93.3,
    axis: "x",
    mat: "metal",
  },
  // The tall gable seen over the elevator on A401 is not on the elevator: it
  // is a raised gable on the central roof (Collin 2026-11-26). A140 shows its
  // footprint inside HG's north slope; heights from A401.
  {
    // walls x 75 to 88 (A140: the ridge at 81.8); the strip south of it on A140
    // is HG_ROOF_EXTENSION
    name: "HG2 raised gable on the central roof",
    skin: "corrugated",
    overhang: EAVES,
    x: [75, 88],
    z: [-31.8, -19.7],
    base: 93.5,
    eave: 103.4,
    ridge: 106.1,
    axis: "z",
    mat: "metal",
  },
  {
    // its south wall stands on the Level 6 South Deck (E6), with an open bay
    // at its west end where a stair climbs from the deck (3/G160; A402 south:
    // z -41.8 to -19.0, head 185'-4"). Bay depth not drawn: 8' assumed.
    // The bay's east side wall is gone: the bay runs on east to house the
    // stair up from Level 5 too (DECK_HATCH; Collin 2026-11-27).
    name: "HG central gable",
    skin: "corrugated",
    opening: { z: [-41.8, -9.0], top: 85.3, depth: 8 },
    // no eave where it meets the stair tower (east end) or the north sheds
    overhang: { start: 0, end: EAVE, a: EAVE, b: 0 },
    x: [55.3, 87.9],
    z: [-42.4, -6.8],
    base: H.e6,
    eave: 93.5,
    ridge: 99.7,
    axis: "z",
    mat: "metal",
  },
  // two gabled metal sheds on the 170' roofline, gable ends to the north,
  // ridges along x (A140 seams; A402 north for the heights)
  {
    name: "HH east shed",
    x: [88.0, GX.g9],
    z: [-25.8, GZ.B],
    base: NORTH_ROOFLINE,
    eave: 88.4, // 188'-5"
    ridge: 89.6, // 189'-7"
    axis: "x",
    mat: "metal",
    skin: "corrugated",
    // none on the west side, it dies into the taller shed
    overhang: { end: EAVE, a: 0, b: EAVE },
  },
  {
    name: "HH west shed",
    x: [88.0, GX.g9],
    z: [PRECAST_TOWER.z[1], -25.8],
    base: NORTH_ROOFLINE,
    eave: 92.9, // 192'-11"
    ridge: 94.3, // 194'-4"
    axis: "x",
    mat: "metal",
    skin: "corrugated",
    overhang: { end: EAVE, a: EAVE, b: EAVE },
  },
];
// The central gable's south slope runs on past its ridge, at the same pitch,
// up into the raised gable's south wall (3/G160; Collin 2026-11-26): a small
// lean-to over HG2's length, closed at both ends down to HG's north slope.
const HG_VOL = HEAD_HOUSE.find((v) => v.name === "HG central gable")!;
const HG2_VOL = HEAD_HOUSE.find((v) => v.name.startsWith("HG2"))!;
export const HG_ROOF_EXTENSION = {
  x: [(HG_VOL.x[0] + HG_VOL.x[1]) / 2, HG2_VOL.x[0]] as [number, number], // HG ridge -> HG2 south wall
  z: HG2_VOL.z,
  ridge: HG_VOL.ridge,
  slope: (HG_VOL.ridge - HG_VOL.eave) / ((HG_VOL.x[1] - HG_VOL.x[0]) / 2), // rise per ft
};
// Elevator enclosure: part of the new precast structure (A401 "NEW ELEVATOR
// ENCLOSURE, PRE-CAST CONCRETE"), concrete like the building below. Single-slope
// corrugated roof (A140 ribs run west-east, no ridge): low at the west face at
// 189'-0" (A401 top of the concrete), up to 196'-0" at its east side; the band
// on A401 between them is this roof seen from its low side (Collin 2026-11-26).
export const ELEVATOR = {
  x: [NEW_PRECAST.x[0], PRECAST_TOWER.x[0]] as [number, number],
  z: [GZ.K - NEW_PRECAST.skin, -46.7] as [number, number], // west face flush with the tower's
  base: NEW_PRECAST.grade, // one wall from the ground to the roof
  low: 89.0, // west eave
  high: 96.0, // east side
  roofThick: 0.25,
};
// Concrete flat roof (speckle on A140) = the precast tower's roof
export const CONCRETE_ROOF = {
  x: PRECAST_TOWER.x,
  z: PRECAST_TOWER.z,
  y: PRECAST_TOWER.roof,
};
// Level 6 South Deck (3/G160, A402 south, A403 east; Collin 2026-11-26): an
// open roof deck at E6, not the Auger roof. Along its south and east edges a
// stone band at the deck line, a brick curb to 172'-0" and a guardrail to
// 173'-6"; to the west it steps up to the 177' roof under HA / HB, to the
// north the central gable's south wall rises from it.
export const SOUTH_DECK = {
  x: [GX.g2, 55.3] as [number, number],
  z: [-42.4, GZ.B] as [number, number],
  y: H.e6,
  slab: 1.2, // deck slab thickness, deeper than the 10" interior slabs
  curbTop: DECK_CURB_TOP,
  curbThick: 0.67,
  railTop: 73.5,
};
// the deck's west side steps up to the 177' roof: this step wall (the
// bulkhead) under the roof slab is 3D tan brick (TAN_BRICK) from the grid-G
// column to where
// A403's brick ends (x 38.0, grid 3), then concrete set 4" behind the brick
// face, on to the central gable (Collin 2026-11-27)
export const DECK_STEP_WALL = {
  z: SOUTH_DECK.z[0], // brick face, facing the deck (+z)
  top: MAIN.top - MAIN_ROOF_SLAB, // under the roof slab
  brickEnd: 38.0,
  recess: 4 / 12,
  brickSeed: 31,
};

// ---- Decks (lavender on A140) --------------------------------------------
export type Deck = { name: string; poly: XZ[]; y: number; rails?: XZ[][] };
export const DECKS: Deck[] = [
  {
    // one walkway from the south deck round past the tower to grid 10: its
    // notches beside and in front of the tower and north of it filled in
    // (Collin 2026-11-29), the guard run on along the front edge to the
    // bump-out north of the tower; the east deck steps (EAST_DECK_STEPS)
    // come down off the edge beside it
    name: "L1 south + east deck",
    y: 0,
    poly: [
      [0, -72],
      [GX.g2, -72],
      [GX.g2, GZ.B],
      [TOWER.x0, GZ.B],
      [TOWER.x0, TOWER.z1],
      [TOWER.x1, TOWER.z1],
      [TOWER.x1, GZ.B],
      [GX.g10, GZ.B],
      [GX.g10, EAST_DECK_STEPS.z0],
      [EAST_DECK_STEPS.x[0], EAST_DECK_STEPS.z0],
      [EAST_DECK_STEPS.x[0], 14.1],
      [0, 14.1],
    ],
    rails: [
      [
        [GX.g2, -72],
        [0, -72],
        [0, 14.1],
        [EAST_DECK_STEPS.x[0], 14.1],
        [EAST_DECK_STEPS.x[0], EAST_DECK_STEPS.z0],
      ],
      [
        [EAST_DECK_STEPS.x[1], EAST_DECK_STEPS.z0],
        [GX.g10, EAST_DECK_STEPS.z0],
      ],
    ],
  },
  {
    name: "L1 deck west (K side) grid 2-5",
    y: 0,
    poly: [
      [GX.g2, -67.7],
      [75, -67.7],
      [75, GZ.K],
      [GX.g2, GZ.K],
    ],
    rails: [
      [
        [GX.g2, -67.7],
        [75, -67.7],
        [75, GZ.K],
      ],
    ],
  },
];

export type FrameEdge = "front" | "west" | "east";
// ---- South steel frame, grid 1-2 -------------------------------------------
// Column lines and levels measured on 1/402 PLAN WEST ELEVATION (TRUE SOUTH),
// checked against 3/G160 SE axon and Collin's markup (2026-11-23).
// Columns stand in two rows: front (true south edge) and back (at grid 2).
// The upper steel (L4 deck at 138', its rail, and the columns carrying it at
// K and z -47) is gone on 1/A402 rev 2026-1112: those columns stop at the L2
// deck, and the z -31 column stops at the ring platform (Collin 2026-11-27).
const FRAME_L2_DECK_Y = 14.17; // 114'-2" (2'-2" above Level 2)
const FRAME_RING_Y = 29;
// the whole frame stands off the building so its back columns and slab edges
// land flush with the concrete columns' outer faces (PIER.proud in front of
// grid 2), clear of the 3D brick (Collin 2026-11-28); everything on it
// (rails, RINGS) moves with it
const FRAME_COL = 1.1;
// the columns that stop at the L2 deck stop this far under its surface, so
// their tops don't show on the deck (Collin 2026-11-29)
const FRAME_COL_SINK = 1 / 12;
const FRAME_L2_DECK_T = 2.2;
const FRAME_BACK = GX.g2 - PIER.proud; // back face of the back columns / slabs
const FRAME_SHIFT = FRAME_BACK - FRAME_COL / 2 - 15.5; // from the measured rows (< 0: south)
export const FRAME = {
  x: [0.6 + FRAME_SHIFT, 15.5 + FRAME_SHIFT] as [number, number], // column rows (front, back)
  colSize: FRAME_COL,
  // the columns run down past the deck to piers bottoming at 93'-0" (Collin 2026-11-29)
  bottom: 93 - 100,
  cols: [
    { z: -62, top: FRAME_L2_DECK_Y - FRAME_COL_SINK }, // grid K, up to (under) the L2 deck
    { z: -47, top: FRAME_L2_DECK_Y - FRAME_COL_SINK },
    { z: -31, top: FRAME_RING_Y }, // ring platform west end
    { z: -16, top: FRAME_RING_Y },
    { z: -1, top: FRAME_RING_Y }, // just inside grid A
  ],
  // slabs: deck surface y, slab depth, z extent, which edges get guardrails
  decks: [
    {
      name: "L2 deck",
      y: FRAME_L2_DECK_Y,
      t: FRAME_L2_DECK_T,
      // stops at the z -31 column: the two bays under the ring platform are
      // open (FRAME_L2_OPEN)
      z: [-62, -31] as [number, number],
      rails: ["front", "west", "east"] as FrameEdge[],
    },
    {
      name: "ring platform",
      y: FRAME_RING_Y,
      t: 2,
      z: [-31, -1] as [number, number],
      rails: [] as FrameEdge[],
    },
  ],
  deckX: [FRAME_SHIFT, FRAME_BACK] as [number, number], // slabs run back to the columns' faces
};
// The two L2 bays under the ring platform (z -31 to -1) are hollowed out on
// the new set (A402 axon / south elevation; Collin 2026-11-28: "remove the
// slab from this area"). What's left is steel: deck-depth beams along the front
// and back and across at z -16 and -1 (the slab's edge at z -31), and in the
// corner bay (z -16 to -1) the drawn "horizontal pier" banding it: a second
// band added under the deck-depth beams, ~2 1/2" below them (Collin
// 2026-11-28), on all four sides; at the back (under door 205) only that band.
// In that bay a 6" floor between the band's beams, flush with their tops
// (door 205's sill), and past the building's SE corner (z -5.7) a black mesh
// guard on the back band (Collin 2026-11-28); on the deck-depth beams of
// the three open sides a short mesh guard, its top level with that one's.
export const FRAME_L2_OPEN = (() => {
  const s = FRAME_COL / 2;
  const [fx, bx] = FRAME.x;
  const top = FRAME_L2_DECK_Y;
  const deck0 = top - FRAME_L2_DECK_T;
  const gap = 2.5 / 12;
  const pier: [number, number] = [deck0 - gap - 25 / 12, deck0 - gap]; // drawn 25" deep
  type R = [number, number];
  const beam = (x: R, y: R, z: R) => ({ x, y, z });
  const front: R = [fx - s, fx + s];
  const back: R = [bx - s, bx + s];
  const across: R = [fx + s, bx - s];
  const bayA: R = [-31 + s, -16 - s];
  const bayB: R = [-16 + s, -1 - s];
  return {
    z: [-31, -1] as R,
    pier,
    floor: { x: across, y: [pier[1] - 0.5, pier[1]] as R, z: bayB },
    rail: { path: [[bx, -5.7] as R, [bx, -1 - s] as R], y: pier[1], h: 3.5 },
    // on the beams between the columns: z -16, the front, z -1
    shortRails: {
      paths: [
        [[bx - s, -16] as R, [fx + s, -16] as R],
        [[fx, -16 + s] as R, [fx, -1 - s] as R],
        [[fx + s, -1] as R, [bx - s, -1] as R],
      ],
      y: top,
      h: pier[1] + 3.5 - top,
    },
    beams: [
      beam(front, [deck0, top], bayA),
      beam(back, [deck0, top], bayA),
      beam(front, [deck0, top], bayB),
      beam(across, [deck0, top], [-16 - s, -16 + s]),
      beam(across, [deck0, top], [-1 - s, -1 + s]),
      // the band
      beam(front, pier, bayB),
      beam(back, pier, bayB),
      beam(across, pier, [-16 - s, -16 + s]),
      beam(across, pier, [-1 - s, -1 + s]),
    ],
  };
})();
// Two round "silo" rings on the ring platform (A140 circles at grid 1-2, C/D)
// ---- Overhead doors: every one per 4/A640 ---------------------------------
// Collin 2026-12-08: "Overhead doors will always have this detail. Therefore,
// its position is always determined by the interior side of a shell wall. The
// angle or trim to cover the jamb will be variable in depth, depending on wall
// type." From the outside in: a 3/8" steel angle casing lining the masonry
// return (a short leg on the face), stopping 1/2" short of the steel jamb; the
// steel jamb (HSS, measured 5" x 2-1/2" on 4/A640 at 3" = 1'-0") on the wall's
// inside face, its opening-side face flush with the casing; the door's track
// reverse-angle mounted on it; the sectional door behind, overlapping the
// clear opening 1" each side. Rough opening = clear + 2 x 3/8" (note 3).
export const OHD_DETAIL = {
  casing: { t: 0.375 / 12, leg: 0.28, short: 0.5 / 12 }, // plate, leg on the face, short of the jamb
  jambTube: { w: 5 / 12, d: 2.5 / 12 }, // across the wall face, out from it
  door: { back: 0.07, t: 0.18, overlap: 1 / 12, section: 1.83, frame: 0.17, bottomRail: 1.5 }, // back: gap behind the tube (track)
};
// the main building's shell walls' inside face, out from the wall line (the
// old core's lining and its exposed brick): every main-wall overhead door's
// jamb stands on it
export const OHD_MAIN_INNER = -(MAIN_L1.lining + MAIN_EXPOSED_BRICK.proud);

// ---- East overhead-door bay, grid 3-4 -------------------------------------
// Between the grid-3 and grid-4 piers on the east face the wall is rebuilt as
// 3D tan brick, 12" thick (three wythes, 4/A640), with glazed overhead doors
// set behind it (Collin 2026-11-27). Typical opening per 2/A640: 16'-0" clear,
// 11" of brick from the grid-3 pier, a steel channel header ("pinch beam")
// bolted through at 16" o.c. on the face, 3/8" steel angle casing lining the
// reveal with a short leg returned onto the face, and a 42" cable guardrail
// standing in the opening just behind the face (3/A640). Sills and heads are
// measured on A403. Level 1 has a small overhead door at grade; Level 2 an
// overhead door and a door.
export type DoorBayOpening = {
  name: string;
  x: [number, number]; // clear opening
  y: [number, number]; // sill (floor level), head
  infill: "ohd" | "lite";
  cols?: number; // overhead door: glazed columns
  header?: boolean; // steel channel header on the face
  guard?: boolean; // cable guardrail in the opening (default yes)
};
export const EAST_DOOR_BAY = {
  face: GZ.B,
  x: [38.1, 56.2] as [number, number], // grid-3 pier face to grid-4 pier face
  y: [0, DECK_EDGE_UNDERSIDE] as [number, number], // Level 1 to the deck edge
  wall: 1.0, // 12": three wythes of brick
  brickSeed: 47,
  // casing, jamb tube and door: OHD_DETAIL (4/A640), the tube on the inside
  // face of the bay's exposed brick (EAST_DOOR_INNER_FACE)
  // channel runs 4" past the casing leg each side (Collin 2026-11-27)
  header: { h: 0.83, proud: 0.22, plate: 0.035, past: 4 / 12, boltPitch: 16 / 12 }, // C10 channel
  guard: { h: 3.5, set: 0.23, tube: 2 / 12, postMax: 4, bottomRail: 0.19, cablePitch: 3 / 12, cable: 0.025 },
  sill: 0.6, // concrete floor slab edge showing at each sill
  openings: [
    // at grade: a 2-wide glazed overhead door, no guardrail (A403)
    { name: "L1 overhead door", x: [42.1, 47.9], y: [0, 7.7], infill: "ohd", cols: 2, header: true, guard: false },
    { name: "L2 overhead door", x: [39.1, 49.5], y: [H.l2, 21.3], infill: "ohd", cols: 3, header: true },
    // A403 draws a narrow element at x 49.9-51.1 here; unclear what it is, so
    // brick for now (Collin 2026-11-27)
    { name: "L2 door", x: [52.5, 55.3], y: [H.l2, 21.3], infill: "lite" },
    { name: "L3 overhead door", x: [38.9, 54.9], y: [H.l3, 35.0], infill: "ohd", cols: 4, header: true },
    { name: "L4 overhead door", x: [38.9, 54.9], y: [H.l4, 49.0], infill: "ohd", cols: 4, header: true },
    { name: "L5 overhead door", x: [38.9, 54.9], y: [H.l5, 62.0], infill: "ohd", cols: 4, header: true },
  ] as DoorBayOpening[],
};
export const RINGS = [
  { x: 7.9 + FRAME_SHIFT, z: -23.4, r: 6.9, y: 29, h: 4 },
  { x: 7.9 + FRAME_SHIFT, z: -8.0, r: 6.9, y: 29, h: 4 },
];

// ---- North wing roof (A140, NE/NW axons) ----------------------------------
// "The Speakeasy" outbuilding on the wing roof (L3 plan on 040 A102, measured
// at 54 px/ft on the sheet; 1/G160 NW axon; Collin 2026-11-26).
//  - Lap-siding screen walls (grey, Collin 2026-11-25), all faces given as
//    OUTER faces: a west wall from the building out to a short north leg
//    (innerX); a 22" access door in a short wall perpendicular to the building
//    joins that leg to the long outer north wall (outerX), which returns to the
//    building as the east wall.
//  - Inside: a storefront wall (along x = storefront.x, then back to the
//    building along z = storefront.z) up to a sloped glass roof with 5 bays of
//    rafters. The ~2 ft strip between the storefront and the siding is open.
//  - Heights (A402 north): one sloped plane, 134'-11" at the building wall,
//    132'-5" at the outer north wall; wall tops and the glass roof follow it.
export const SPEAKEASY = {
  y0: H.l3,
  // at the building wall: raised from A402's 134'-11" (it landed on the L3
  // windows, heads 135'-7") to just above them; pitch increases (Collin 2026-11-26)
  roofHigh: 36.0,
  wallLow: 32.4, // at the outer north wall (A402)
  wallT: 0.8,
  // corner posts: walls terminate into them; siding color, flush with both wall
  // faces and no taller than the walls (Collin 2026-11-26)
  post: 0.8,
  // west wall outer face: centered on the grid-9 north pier at z -45.1 (moved
  // from A102's grid G line, Collin 2026-11-26); it starts at the pier face
  westZ: -45.1 - 0.4,
  eastZ: -23.0, // east wall outer face
  // east wall: flat top, level with the sill of the window it returns to
  // (A402 north, sill 130'-11"; Collin 2026-11-26)
  eastTop: 30.9,
  innerX: 128.88, // short north leg, outer face (west of the door)
  outerX: 131.38, // long north wall, outer face (east of the door)
  doorZ: [-37.2, -36.7] as [number, number], // the perpendicular door wall
  door: { w: 1.83, h: 7 }, // 22" access door
  storefront: { x: 128.4, z: -26.0, zN: -35.7 }, // zN: north run starts at the leg's end
  bays: 5,
  lap: 0.6, // siding course height (ft)
  sidingColor: "#a9a398",
};
// top of the sloped plane at x
export const speakeasyTop = (x: number) =>
  SPEAKEASY.roofHigh -
  ((x - GX.g9) * (SPEAKEASY.roofHigh - SPEAKEASY.wallLow)) / (SPEAKEASY.outerX - GX.g9);
// The Speakeasy's back wall: the grid-9 north face between the two main north
// piers (z -26.1 / -45.1, 2 ft wide). Owner's intent via Collin 2026-11-26:
// the elevation's siding is gone; a "fractured" fractured clear-glass window
// in a storefront frame runs pier to pier; below it brick veneer (the building's
// tan) over CMU with a door opening smashed through it, open and dark beyond.
// The opening rises into the glass as a soft arch (not spiky), and the brick on
// its east side wanders up to the window's top east corner.
// the tan brick (TanBrick.tsx): modular 8" x 2-2/3" units in running bond,
// each its own shade; the mortar bed sits mortarSet behind the brick faces
export const TAN_BRICK = {
  w: 0.667,
  h: 0.221,
  depth: 0.33,
  joint: 0.035,
  // grayer than the first tan, to the site photos (Collin 2026-12-06): each
  // old shade (#d8c49a, #cfb98c, #dcc9a1, #c9b183, #d3bd91, #e0cfa8 and
  // mortar #bfb6a2) taken halfway to its own gray and 3% darker
  colors: ["#c8bfaa", "#bfb49e", "#cdc4b0", "#b8ad96", "#c3b8a3", "#d1c9b6"],
  mortar: "#b5b1a7",
  mortarSet: 0.03,
};
export const SPEAKEASY_WALL = {
  pierZ: [-26.1, -45.1] as [number, number], // pier centers; the infill runs face to face
  pierHalf: 1,
  sill: 32.4, // blue line: bottom of the existing L3 windows (A402 north, 132'-5")
  head: SPEAKEASY.roofHigh, // red line: right under where the glass roof lands (136'-0")
  door: { zc: -31.05, w: 3.5 }, // green lines, ~2'-2" from the east pier
  flare: 0.3, // the hole widens by this much per side toward the sill
  ragged: { cmu: 0.35, brick: 0.25 }, // course-to-course edge wander (random walk step)
  brickBreakBack: [0.15, 0.45] as [number, number], // brick broken back past the CMU edge
  // brick on the opening's east side climbs to the window's top east corner
  // (Collin's red sketch): power < 1 bows the edge outward; wander = per-course jitter
  // reach: fraction of the way to the corner at the head (strip ~2 ft at the sill, ~1.2 ft at the head)
  climb: { power: 0.9, wander: 0.18, reach: 0.45 },
  // the opening's top inside the window: a soft, slightly irregular arch
  arch: { rise: 1.7, points: 9, wobble: 0.12 },
  // storefront frame: head, west jamb, sill (west of the opening), two mullions
  mullionZ: [-34.3, -39.3], // where Collin drew them
  frame: { face: 0.2, depth: 0.4 },
  brick: TAN_BRICK, // modular 8" x 2-2/3"
  cmu: { w: 1.333, h: 0.667, depth: 0.67, joint: 0.035 }, // 16" x 8" x 8"
  // the building's tan brick (Massing C.brick and the facade drawings)
  brickColors: TAN_BRICK.colors,
  cmuColor: "#9e9c96",
  // clear glass (Collin 2026-11-26: no stained colors, keep the shards); same
  // tint as the Speakeasy glass roof, each shard a touch lighter or darker
  glassColors: ["#cfe0e6"],
  glassShade: [0.88, 1.04] as [number, number],
  lead: "#151311",
  shardArea: 1.0, // average shard size (sq ft)
  leadW: 0.06, // dark line between shards
  pocketDepth: 4, // dark void behind the opening
  seed: 11,
};
// The asset library's Concrete-Brick wall type (3d-asset-library
// Walls/Brick/Concrete-Brick): the 3D tan brick outside, a 3/8" mortar bed,
// 10" of smooth concrete on the room side. Tried first on the Speakeasy's
// grid 9 wall under W12, door to door-jamb and pier to pier (Collin
// 2026-12-09: "start small"; likely the main building's most common wall)
export const CONCRETE_BRICK = {
  concrete: 10 / 12,
  bed: 0.375 / 12,
  brick: TAN_BRICK.depth,
  // how far under the door's sill (the wing roof) the wall starts: down
  // through the Level 3 floor's top
  below: 0.1,
  // and the opening's pocket a hair lower still, so the masonry core's top
  // under it sits below the floor's top, not in its plane (Collin 2026-12-10:
  // the two flickered in a band at the wall's foot)
  sink: 0.02,
  // the concrete in the bottom of a door's opening, under the floor's top
  sillBelow: 0.003,
  // the windows whose wall below is Concrete-Brick (wall, tag)
  windows: [{ wall: "N", tag: "W12" }] as { wall: string; tag: string }[],
};
export const isConcreteBrickBay = (w: { wall: string; tag: string }) => CONCRETE_BRICK.windows.some((c) => c.wall === w.wall && c.tag === w.tag);
export const speakeasyWallZ = () => {
  const w = SPEAKEASY_WALL;
  return { zE: w.pierZ[0] - w.pierHalf, zW: w.pierZ[1] + w.pierHalf };
};
// the masonry hole's widest reach each side of the door center
export const speakeasyHoleReach = () => {
  const w = SPEAKEASY_WALL;
  return w.door.w / 2 + w.flare + 0.4 + w.brickBreakBack[1] + 0.1;
};
// dark pocket cut into the main core behind the opening
export const speakeasyPocket = () => {
  const w = SPEAKEASY_WALL;
  const { zE, zW } = speakeasyWallZ();
  const r = speakeasyHoleReach();
  const front = GX.g9 - 0.3; // core face (Massing core is inset 0.3 from grid 9)
  return {
    x: [front - w.pocketDepth, front] as [number, number],
    y: [H.l3, Math.min(w.head, w.sill + w.arch.rise + w.arch.wobble + 0.3)] as [number, number],
    z: [Math.max(zW, w.door.zc - r), Math.min(zE, w.door.zc + r)] as [number, number],
  };
};
// light well outline: grade to roof, inside face of the east wall 1 ft in
export const LIGHT_WELL_POLY: XZ[] = [
  [LIGHT_WELL.x[0], LIGHT_WELL.z0],
  [LIGHT_WELL.x[1], LIGHT_WELL.z0],
  [LIGHT_WELL.x[1], wingEastZ(LIGHT_WELL.x[1]) - 1],
  [LIGHT_WELL.x[0], wingEastZ(LIGHT_WELL.x[0]) - 1],
];
// The Tree Box basin walls' centerlines, on the corner columns' centerlines
// (Collin 2026-11-29): the back (grid B side) and the two sides, half a
// corner column out from the well's edges. The storefront (W32-W34) is
// centered on them too (3/A639). The fourth side runs along the shell wall.
export const TREE_BOX_CL = {
  z: LIGHT_WELL.z0 - WING_INTERIOR.corner / 2,
  x: [LIGHT_WELL.x[0] - WING_INTERIOR.corner / 2, LIGHT_WELL.x[1] + WING_INTERIOR.corner / 2] as [number, number],
};
// The glazed sides' openings (W33 grid 11 side, W34 grid 12 side), along z:
// from the back corner column's face to the wing east pier's inside face. The
// walls, sill and flashing stop at the piers and the storefront fills the
// opening, caulked to the piers (Collin 2026-12-09: "The walls should
// terminate at the piers. including the flashing. The window should fill the
// opening")
export const TREE_BOX_SIDE_OPEN: { LS: [number, number]; LN: [number, number] } = {
  LS: [LIGHT_WELL.z0, wingPierInnerZ(WING_E_PIER.x[0], TREE_BOX_CL.x[0])],
  LN: [LIGHT_WELL.z0, wingPierInnerZ(WING_E_PIER.x[1], TREE_BOX_CL.x[1])],
};
export const TREE_BOX_CL_POLY: XZ[] = [
  [TREE_BOX_CL.x[0], TREE_BOX_CL.z],
  [TREE_BOX_CL.x[1], TREE_BOX_CL.z],
  [TREE_BOX_CL.x[1], wingEastZ(TREE_BOX_CL.x[1]) - 1],
  [TREE_BOX_CL.x[0], wingEastZ(TREE_BOX_CL.x[0]) - 1],
];
// The Tree Box's wall and window (3/A639 Detail Section @ CMU Planter -
// Interior Sill, measured at 3" = 1'-0"; Collin 2026-11-29), inches across
// the wall from its centerline (+ toward the soil) and up from the concrete's
// top: the 12" C.I.P. wall; on the soil side 3" XPS, a dimpled drainage
// board and the prefinished metal tub liner (fascia), its hemmed foot 4"
// under the soil; on top 1-1/2" PT blocking; on the room side a steel angle
// stool over the blocking and down the wall's face, its upturned leg against
// the storefront; on the soil side the prefinished sill flashing, sloped to
// the soil, its drip over the liner. The OBE 3000XT frame centered on the
// wall, on its 1/2" sill receptor on the blocking.
export const TREE_BOX_SILL = {
  block: 1.5,
  liner: [9.6, 9.7] as [number, number], // past 3" XPS and the drainage board
  linerBelowSoil: 4,
  stool: { t: 0.25, down: 3.5, upturn: 0.9, gap: 0.15 }, // to the frame's room face
  flashing: { t: 0.06, rise: [1.62, 1.16] as [number, number], tip: 10.45, drip: 2.5 },
  steel: "#55585b",
  blocking: "#a08b66",
};
// ---- Exterior stairs ------------------------------------------------------
export type Flight = {
  from: [number, number, number];
  to: [number, number, number];
  width: number;
};
// riser height used to count treads, guard height (ft)
export const STAIR = { riser: 0.6, guard: 3.5 };
// Steel stairs (Collin 2026-11-29): C channel stringers (C10x15.3), their
// webs to the treads and flanges out to the flight's edges, the treads
// welded between the webs; the tube guards' posts stand on the treads
// against the webs. I-beams (4" flanges, flat top and bottom) frame the
// landings under a steel deck plate; their guards' posts run down to the
// framing's bottom.
export const STEEL_STAIR = {
  // the same lifted black as the tube guards, so the framing reads (Collin
  // 2026-11-29)
  color: TUBE_GUARD.color,
  beam: { d: 10 / 12, bf: 4 / 12, tf: 0.375 / 12, tw: 0.25 / 12 },
  plate: 0.25 / 12,
  // 4" flanges like the beams', so the guard posts stand on the top flange
  // (Collin 2026-11-29)
  channel: { d: 10 / 12, bf: 4 / 12, tf: 0.436 / 12, tw: 0.24 / 12 },
  tread: { t: 0.16 },
  // the guards on the steel decks and stairs: their centerline 2" in from
  // the edge, over the beams' and channels' 4" top flanges, the posts
  // standing on them (Collin 2026-11-29)
  guardCL: 2 / 12,
};
// NW corner stair system (040 set: 1/A100 level 1, A102 levels 2 + 3, A401 /
// A402 elevations, 1/G160 NW axon). Grade -> switchback on the oblique west
// wall -> Level 2 landing that wraps the NW corner -> straight flight up the
// north face to the wing roof. Measured on the sheets (36 px/ft at render).
const L2 = H.l2; // 112'-0"
const TURN_Y = 7.95; // turn landing: rise split by the two flights' runs
// the north face flight stands off the wall so its wall-side guard's rail
// (TUBE_GUARD's tube, STEEL_STAIR.guardCL in from the flight's edge) clears
// the 3D brick face (0.15' outside the wall line, DRAWING_PROUD) by 4"
// (Collin 2026-11-29), and the channel's flanges clear the columns
// (PIER.proud off the wall line) by 1/2", whichever is farther; its landings
// reach out to its outer edge
const NORTH_FLIGHT_W = 4.2;
const NORTH_FLIGHT_X =
  Math.max(
    GX.g13 + 0.15 + 4 / 12 + TUBE_GUARD.d / 2 - STEEL_STAIR.guardCL,
    GX.g13 + PIER.proud + 0.5 / 12,
  ) +
  NORTH_FLIGHT_W / 2;
const NORTH_FLIGHT_OUT = NORTH_FLIGHT_X + NORTH_FLIGHT_W / 2;
// the north flight's tread depth (its run over its risers, as StairFlight)
const NORTH_TREAD = (NORTH_STAIR_GAP.z0 - -57.9) / Math.max(2, Math.round((H.l3 - L2) / STAIR.riser));
export const STAIRS: Flight[] = [
  // outer flight: the parking lot (97'-1", FINISH_GRADE) at x 192.5 up toward
  // true south to the turn landing; steeper than first drawn, as 1/A401 shows
  // it (Collin 2026-11-29)
  { from: [192.5, FINISH_GRADE, -66.8], to: [176.8, TURN_Y, -66.8], width: 4.6 },
  // inner flight, against the wall: turn landing up toward true north to L2
  { from: [175.7, TURN_Y, -61.4], to: [184.2, L2, -61.4], width: 4.2 },
  // north face flight: L2 landing up to the wing roof (A102 L3 "DN")
  { from: [NORTH_FLIGHT_X, L2, -57.9], to: [NORTH_FLIGHT_X, H.l3, -30.2], width: NORTH_FLIGHT_W },
];
// The Level 6 South Deck's two stairs (3/G160 SE axon, A402 south; Collin
// 2026-11-26, revised 2026-11-27), both inside the central gable's open bay,
// in one line along it (x 57.9):
// - a steel stair climbs west from the bay floor to the bulkhead at the bay's
//   west side, the 177' roof level (A402 drew it far too steep, to ~180')
// - the stair up from Level 5 rises through a hatch in the bay floor, east of
//   it (A402 drew it on the open deck in front of the gable: moved straight
//   into the bay, Collin 2026-11-27); only its upper flight shows
// normal stair pitch, rise / run (7.2" risers on ~11" treads)
const DECK_STAIR_PITCH = 0.65;
const DECK_STAIR_X = 57.9;
const BAY_STAIR_TOP_Z = -41.8; // the bay's west side
export const DECK_HATCH = {
  x: [56.0, 59.8] as [number, number],
  z: [-23.0, -10.0] as [number, number],
  bottom: 56, // the shaft below the bay floor
};
export const DECK_STAIRS: Flight[] = [
  {
    from: [DECK_STAIR_X, H.e6, BAY_STAIR_TOP_Z + (H.auger - H.e6) / DECK_STAIR_PITCH],
    to: [DECK_STAIR_X, H.auger, BAY_STAIR_TOP_Z],
    width: 3.5,
  },
  {
    from: [DECK_STAIR_X, H.e6, DECK_HATCH.z[0]],
    to: [DECK_STAIR_X, H.e6 - DECK_STAIR_PITCH * 12.5, DECK_HATCH.z[0] + 12.5],
    width: 3.4,
  },
];
// railTop: guard top elevation when it must meet another guard (default y + STAIR.guard)
// railJoinEnd: a point along the guard its rail's end meets on a shared post
// (the rails miter there)
export type Landing = { name: string; y: number; poly: XZ[]; rail: XZ[]; railTop?: number; railJoinEnd?: XZ };
export const STAIR_LANDINGS: Landing[] = [
  {
    name: "west turn landing",
    y: TURN_Y,
    poly: [
      [171.5, -69.5],
      [176.8, -69.5],
      [176.8, -59.6],
      [171.5, -59.2],
    ],
    rail: [
      [176.8, -69.5],
      [171.5, -69.5],
      [171.5, -59.2],
    ],
  },
  {
    // runs along the oblique wall from the inner flight to past the NW corner
    name: "L2 landing, NW corner",
    y: L2,
    poly: [
      [184.2, -64.5],
      [NORTH_FLIGHT_OUT, -63.5],
      [NORTH_FLIGHT_OUT, -57.9],
      [GX.g13, -57.9],
      [GX.g13, WING_WEST.z13],
      [184.2, -58.4],
    ],
    rail: [
      [184.2, -63.6],
      [184.2, -64.5],
      [NORTH_FLIGHT_OUT, -63.5],
      [NORTH_FLIGHT_OUT, -57.9],
    ],
  },
  {
    // top of the north flight: steps west onto the wing roof through the
    // opening; its guard rises to the roof guard top and ties into it
    name: "roof access landing, north stair",
    y: H.l3,
    poly: [
      [GX.g13, NORTH_STAIR_GAP.z0],
      [NORTH_FLIGHT_OUT, NORTH_STAIR_GAP.z0],
      [NORTH_FLIGHT_OUT, NORTH_STAIR_GAP.z1],
      [GX.g13, NORTH_STAIR_GAP.z1],
    ],
    // from the flight guard's last post (on the top tread, now landing)
    // round the deck to the roof guard's end post just inside the parapet,
    // one post shared (Collin 2026-11-29); rails are given on the deck's
    // edges, the guard stands STEEL_STAIR.guardCL inside them
    rail: [
      [NORTH_FLIGHT_OUT, NORTH_STAIR_GAP.z0 - NORTH_TREAD / 2],
      [NORTH_FLIGHT_OUT, NORTH_STAIR_GAP.z1],
      [GX.g13 - WING_ROOF.guardIn, NORTH_STAIR_GAP.z1],
    ],
    railTop: WING_ROOF.guardTop,
    railJoinEnd: [GX.g13 - WING_ROOF.guardIn, NORTH_STAIR_GAP.z1 + 1], // the roof guard, along the wall
  },
];

// ---- Windows (Shop Drawings Rev.1, 11/23/2026) -----------------------------
// Only the window information comes from the shop drawings: tags, frame sizes,
// lite layout (frame sheets) and where each one sits (shop elevations 200-202,
// measured). Building elements from the model win over the drawings. No tags
// are shown in the model.
//
// Each window sits in one wall (WINDOW_WALLS in windowGeometry.ts):
//   E  main east, z = grid B          ET tower east, z = TOWER.z1
//   EW wing east (oblique)            W  main west, z = grid K
//   WP New Precast west face          WW wing west (oblique)
//   S  main south, x = grid 2         ST tower south, x = TOWER.x0
//   N  main north, x = grid 9         NT tower north, x = TOWER.x1
//   NW wing north, x = grid 13
//   LB / LS / LN light well (TreeBox): back wall, south side, north side
// u: where the window's center is along the wall, in the elevation's own
//    coordinate: x on the east / west faces, z on the south / north faces
//    (oblique walls are drawn in projection, so u is still x there)
// y0: bottom of the frame (ft above Level 1); for round and raked windows,
//    the CENTER
// w, h: frame size in INCHES, as on the frame sheets
// cols, rows: daylight-opening sizes (in) left to right / top to bottom as
//    seen from outside; they set the mullion positions (scaled to fit)
export type WindowSystem = "SF" | "WW" | "CW";
// WC: the main west face's concrete band (WEST_CONCRETE), 2" behind the brick
export type WindowWall = "E" | "ET" | "EW" | "W" | "WC" | "WP" | "WW" | "S" | "ST" | "N" | "NP" | "NT" | "NW" | "LB" | "LS" | "LN";
// W5 on the west face, Level 5: its north jamb 4" short of the grid-5
// column (Collin 2026-11-28); the sheet draws it ~5" further north, against
// its narrower column
const W5_W_IN = 39.5;
export const W5_WEST = { w: W5_W_IN, u: GRID5_WEST_COLUMN - 1 - 4 / 12 - W5_W_IN / 24 };
export type WindowSpec = {
  tag: string;
  wall: WindowWall;
  u: number;
  y0: number;
  w: number;
  h: number;
  cols: number[];
  rows: number[];
  sys: WindowSystem;
  shape?: "rect" | "round" | "raked";
  nis?: boolean; // "not in scope" on the shop drawings: built as measured
  stoneSill?: boolean; // a 3D stone sill under it (STONE_SILL), in a 3D brick facade
  panelRows?: number; // bottom rows that are solid panels, not glass (an overhead door's)
  // a storefront door (STOREFRONT_DOOR) in the frame's bottom row: in place
  // of lites[0]..lites[1] (0-based, left to right from outside), the
  // mullions beside them run down to the door's sill y0 as its jambs, the
  // frame's sill is gone there, the lowest horizontal is its head; hinge
  // seen from outside
  door?: { lites: [number, number]; y0: number; hinge: "left" | "right" };
};

// framing systems (frame sheets): sightline, depth, perimeter border (in)
export const WINDOW_SYSTEMS: Record<WindowSystem, { sight: number; depth: number; border: number }> = {
  SF: { sight: 2, depth: 4.5, border: 2.25 }, // Series 3000XT storefront 2 x 4-1/2
  WW: { sight: 2.25, depth: 5, border: 3 }, // TCR-225 window wall 2-1/4 x 5
  CW: { sight: 2.5, depth: 6, border: 2.5 }, // Reliance curtain wall 2-1/2 x 6
};

// How a window is set in its wall (Collin 2026-11-27: setbacks vary; for now
// 4/A933 for anything in brick, 4/A934 for the south tower's metal panel).
// setback: frame's outer face behind the wall's face (ft)
// sillProud: how far the sill flashing's drip stands out past the face (ft)
// brick: sloped mortar wash under metal flashing, hemmed drip at the face;
// tower: prefinished flashing projecting 1" with a drip
export type WindowSetting = "brick" | "precast" | "tower" | "interior" | "concrete";
export const WINDOW_SETTINGS: Record<WindowSetting, { setback: number; sillProud: number }> = {
  brick: { setback: 4.875 / 12, sillProud: 0.5 / 12 }, // 4/A933
  precast: { setback: 4.875 / 12, sillProud: 0.5 / 12 }, // assumed like brick
  tower: { setback: 0.5 / 12, sillProud: 1 / 12 }, // 4/A934
  interior: { setback: 0, sillProud: 0 }, // TreeBox: on the light-well walls
  concrete: { setback: 4.875 / 12, sillProud: 0.5 / 12 }, // assumed like brick
};

// OBE Series 3000XT details (2 x 4-1/2", center set, 1" insulating glass),
// from the 3D asset library's Storefront Window in Brick (OBE H0701, H0710,
// H0712, V0702, V0706), inches: each member a front and a back box with the
// glazing pocket between, the glass two 1/4" panes on a 1/2" air space with
// a spacer bar, held by black wedge gaskets; a 1" head receptor, a 1/2" sill
// receptor with its room-side leg turned up and 5/16" weep slots at each
// mid-lite, 3/8" sealant joints. Used for the Tree Box (Collin 2026-11-29).
export const OBE_3000XT = {
  joint: 3 / 8,
  sillRec: 1 / 2,
  headRec: 1,
  recT: 1 / 8,
  recUp: 1.9, // the sill receptor's room-side leg
  bite: 1 / 2, // glass edge into the pocket
  pane: 1 / 4,
  air: 1 / 2,
  spacer: 3 / 8,
  gasketLip: 1 / 16,
  weep: [5 / 16, 1 / 8] as [number, number],
  colors: { gasket: "#0c0c0d", spacer: "#9a9c9e", sealant: "#3c3c3e" },
  paneOpacity: 0.12, // each pane; the two read about like one clear lite
};
// OBE TCR-225 window wall details (in), after the 3D asset library's Window
// Wall in Brick (OBE H2101 head, H2106 intermediate, H2108 sill, V2101 jamb,
// V2104 vertical). Outside glazed: a glass stop at the face, wedge gaskets,
// the 1" IGU from 1/2" to 1-1/2" back, fixed gaskets, then the tube to the
// inside face (Collin 2026-12-05)
export const OBE_TCR225 = {
  stop: 3 / 8, // TWW-302 glass stop, the front of every member
  glassFront: 1 / 2, // glass's front face behind the frame's face
  pane: 1 / 4,
  air: 1 / 2,
  fixedGasket: 1.75, // back of the GP-103 fixed gasket; the tube starts here
  pocket: 1 / 2, // glazing pocket at jambs, verticals, sill and intermediates
  headPocket: 1.0625, // deeper at the head, so the glass can be lifted in
  edge: 7 / 16, // glass edge past the sightline
  headEdge: 1,
  gasketBand: 3 / 8,
  gasketLip: 1 / 16,
  spacer: 3 / 8,
  jambJoint: 5 / 8,
  joint: 1 / 2, // head and sill
  sillRec: 1 / 2, // TWW-511
  headRec: 1, // TWW-516
  recT: 1 / 8,
  lap: 1 / 4, // head receptor legs outside the frame, front and back
  legDown: 1.25, // how far the head receptor's legs reach down the frame
  recUp: 2.125, // the sill receptor's room-side leg
  bulb: 5 / 16,
  weep: [5 / 16, 5 / 32] as [number, number], // at each vertical
};
// The stair tower's TCR-225 windows (in; Collin 2026-12-05): each unit sits
// on 1/4" shims, so its sill receptor stands a 1/4" joint clear of the sill
// flashing, which runs under it from the room side out past the tower's face
// and falls `drop` over that run to drain. Shims under the jambs and the
// verticals, `shimLen` long; sealant closes the joint at both faces.
export const TOWER_TCR_SILL = { shim: 1 / 4, shimLen: 4, drop: 1 / 8 };
// The "2 Wythe Wall" (1/A933 sill, 2/A933 jamb; Collin 2026-12-05): first a
// test at W30's bay (the photo: the sill and jambs two rows of brick, the head
// poured concrete), then the whole wing's walls, every shell window at Levels
// 1 and 2 detailed the same (not the Tree Box, not the storefronts down to
// the floor; twoWythe.ts, wingWalls.ts). Inches unless noted. The outer wythe is the facade's tan
// brick as it stands (TAN_BRICK.depth); behind it the collar joint, then the
// inner wythe, painted white inside. The 3000XT unit sits 4 7/8" back from
// the outside face (WINDOW_SETTINGS.brick) and stands proud of the inner
// wythe into the room, where a 3/8" steel Z frames it: a stop bar at the
// frame's back, a ledge (sill) or jamb face leg across the opening, and an
// expressed casing leg down the wall's inside face, on FRP pads, screwed to
// the inner wythe. The stop bars, joints and casings run all round, mitered,
// so the steel reads as one picture frame.
// The head (not in 1 or 2/A933) follows 3/A933: the existing concrete beam
// over the bay (pier center to pier center), its face in the frame's face
// plane, the outer wythe on a shelf angle at the soffit line that is also the
// head flashing, a stainless drip at its toe. Inside, the beam comes down
// thicker, its face at the steel Z's, which stops at it (no steel at the
// head); a caulk joint frame to concrete behind a concrete reveal.
export const TWO_WYTHE = {
  wythe: 3.625, // the inner wythe
  collar: 0.5, // collar joint, filled solid
  // around the frame, from its edge out: shim + membrane, FRP strip, steel
  // jamb leg or parge, then the rough brick
  shim: 1 / 8,
  membrane: 0.04, // self-adhered, 40 mil
  frpJamb: 1 / 4, // jamb and head strips and pads (2/A933)
  frpSill: 3 / 4, // the sill strip the receptor bears on (1/A933)
  frpSillPad: 3 / 8, // behind the sill casing leg
  steel: 3 / 8, // casing angle, stop bar
  joint: 3 / 8, // interior air seal and exterior seal joints
  stopIn: 1.9, // stop bar past the frame's edge (flush with the receptor's leg)
  casing: 4, // expressed casing leg down/along the wall's inside face
  extStop: 3 / 4, // FRP strip held back from the frame's face (seal pocket)
  flashing: 0.05, // metal sill flashing, hemmed drip
  flashBack: 1, // its back edge under the receptor
  hem: 3 / 16,
  drip: 5 / 8,
  bed: 1 / 2, // leveling bed under the FRP strip, on the brick
  wash: 3 / 4, // per 12" (drawn; 1/A933 asks min 1/4"/12")
  fillet: 0.3, // sealant fillet, receptor to flashing
  panDam: 6, // pan membrane end dams up each jamb
  patch: 1, // former window pocket patch, into the jambs and sill
  screw: { d: 1 / 4, head: 1 / 2, len: 2.75, oc: 16 }, // SS masonry screws
  anchor: { d: 1 / 4, oc: 24, washer: 5 / 8 }, // SS anchors at the jambs
  shelf: { t: 3 / 8, up: 4, toe: 1 / 4 }, // head shelf angle; toe past the face
  colors: {
    paint: ["#eceae4", "#e7e4dc", "#efede8", "#e2dfd6"], // inner wythe, painted
    paintMortar: "#d8d4ca",
    steel: "#2e3134", // painted casing steel
    frp: "#a6aa8c",
    membrane: "#20293a",
    parge: "#b3aca0",
    patch: "#9d988e",
    backer: "#d8d2c2",
    ss: "#c2c6ca",
    shelf: "#56595c",
  },
};
// OBE Reliance-TC Type I curtain wall details (in), after the 3D asset
// library's Reliance Curtainwall - 5.2 (Reliance details H3501 head, V7501
// jamb, V7502 intermediate vertical). Every member the same 2-1/2" x 6"
// section, front to back: snap cover over the pressure plate, exterior
// gasket, the 1" IGU, interior gasket, then the tube, with a 3/4" nose (the
// isolator the pressure plate screws into) between the glass edges. Zone
// glazed: two weep slots per lite in the horizontal cover below it
// (Collin 2026-12-05)
export const OBE_RELIANCE = {
  sight: 2.5,
  depth: 6,
  cover: 5 / 8, // snap cover and pressure plate
  gasket: 3 / 16, // exterior and interior gaskets
  pane: 1 / 4,
  air: 1 / 2,
  nose: 3 / 4,
  edge: 5 / 8, // glass edge past the sightline
  gasketBand: 3 / 8,
  gasketLip: 1 / 16,
  spacer: 3 / 8,
  joint: 1 / 2, // shim, backer rod and sealant all round the perimeter (the Fish-Bowl)
  brickJoint: 3 / 8, // in a masonry opening (3/A933, the asset's wall assembly)
  weep: { w: 5 / 16, h: 1 / 8, fromEnd: 3 },
};
// The Fish-Bowl's curtain walls (Collin 2026-12-05): the open level's south,
// east and north sides glazed with OBE Reliance (OBE_RELIANCE), one frame per
// side spanning the wall opening outside the steel, each with a single
// intermediate vertical making two equal lites. The three meet at the two
// outside corners per Reliance V7515 (90 deg outside corner, 2 mullion): each
// frame's end jamb stops 6" short of the other frame's face plane, so the two
// jambs pinwheel, and a 1/8" formed aluminum closure wraps the 5-1/2" corner
// box, with 1/2" backer rod and sealant joints to the jamb caps. The west
// ends meet the building's brick face on a 1/2" joint. The frames sit on the
// lower wall's coping and under the upper wall's soffit, 1/2" joints.
// face: cover face behind the tower's outer face (in), chosen so the glass
// lines up with the wall's continuous insulation (TOWER_WALL.ci); the frames
// then stand 4-1/8" clear of the columns
export const FISHBOWL_CW = {
  face: 1 + 7 / 8,
  lites: 2,
  corner: { closure: 5.5, t: 1 / 8, ret: 1 }, // ret: the closure's legs turned in at the joints
};
export const WINDOW_COLORS = {
  frame: "#1b1b1d", // black anodized
  glass: "#f2c48a", // the drawing windows' warm glass
  panel: "#c4c4c0", // an overhead door's solid bottom panel (the sheet's gray)
  flashing: "#2b2b2d",
  wash: "#bfb6a2", // mortar wash
  brickReveal: "#d0b98d", // brick returns at the jambs and head
  precastReveal: "#b2b1ac",
};

// CW6 (x3): round curtain wall in the stair tower, frame dia 143", a 75" round
// center lite and four ring lites (frame sheet)
export const ROUND_CW6 = { d: 143, center: 75, ringMullions: 4 };
// W22 (x3): small round windows in the west brick, frame dia 35", DLO 30"
export const ROUND_W22 = { d: 35, dlo: 30 };
// W6 (x2): raked stair windows in the precast west face, a parallelogram
// rising at 28.61 deg toward true south: 180-3/8" along the slope, vertical
// ends 26-5/8", two lites
export const RAKED_W6 = { angle: 28.61, along: 180.375, end: 26.625 };

const eq = (n: number) => Array.from({ length: n }, () => 1);
const mid = (r: [number, number]) => (r[0] + r[1]) / 2;
// a storefront's width (in) filling an opening (ft), a sealant joint each end
const fillW = (r: [number, number]) => (r[1] - r[0]) * 12 - 2 * OBE_3000XT.joint;
// W12's lites (in): the door's two lites and the mullion between them make a
// 36-1/4" opening for a 3'-0" leaf; the other ten share what's left of the
// 205" inside the SF border, 11 mullions at 2"
const W12_DOOR_LITE = (36.25 - 2) / 2; // 17-1/8"
const W12_LITE = (209.5 - 2 * 2.25 - 11 * 2 - 2 * W12_DOOR_LITE) / 10; // 14-7/8"
const TREEBOX_SILL = H.l2 + TREE_BOX.frameAt; // 4'-6" over Level 2 (Collin 2026-11-29)
const TREEBOX_H = TREE_BOX.storefrontH * 12; // 4'-8" (A638)
// A402 grid K to G, Level 4 (Collin 2026-11-28): an existing full-width
// opening, modified. The glazed overhead door at the corner column (OHD in
// WINDOWS); beside it to the grid-G column, corrugated metal infill whose head
// lines up with the door head, on a stone sill, and under it a black hollow
// metal door (2" frame, solid leaf, cylindrical lock, hinged on the right as
// the elevation's swing marks show)
// corrugated metal infill panels (SouthInfill.tsx): black J trim capturing
// the panel's edges; where a window's wall return (3", REVEAL_W in
// Windows.tsx) reaches into the opening the trim covers it too
export const CORRUGATED_INFILL = {
  color: "#2b2926",
  pitch: 2.67 / 12,
  rib: 1 / 12,
  depth: 0.75 / 12,
  jTrim: { color: "#161616", edge: "#5a5a5a", face: 1.5 / 12, proud: 0.25 / 12 },
  windowReturn: 0.25,
};
// the black hollow metal door (doors 205 and 400; HMDoor in SouthInfill.tsx;
// Collin 2026-11-28): 2" x 4 1/2" HM frame, solid 1 3/4" leaf, Schlage ND
// cylindrical lock with the Rhodes lever, 626 (satin chrome). Lever sizes from
// ND Rhodes 626 listings: ~4 7/8" long, ~2 15/16" off the door, ~3 3/16" rose.
export const HM_DOOR = {
  // matte black, softened so the leaf, frame and hardware read in 3D, with
  // darker edge lines (Collin 2026-12-05: the default for HM doors)
  color: "#4a4a4e",
  edge: "#121213",
  frame: { face: 2 / 12, depth: 4.5 / 12 },
  leaf: { t: 1.75 / 12, set: 0.5 / 12, clear: 1 / 8 / 12, undercut: 0.005 }, // the leaf down to the sill (Collin 2026-11-28)
  hinge: { h: 4.5 / 12, w: 0.6 / 12, at: [0.9, 3.6, 6.3] },
  lock: {
    finish: "#b9bab7", // 626 satin chrome
    backset: 2.75 / 12,
    y: 38 / 12, // lever centerline above the sill
    rose: { d: 3.19 / 12, t: 0.45 / 12 },
    neck: { d: 0.8 / 12 },
    lever: { len: 4.875 / 12, proj: 2.94 / 12, t: 0.45 / 12, h: 0.75 / 12, ret: 0.6 / 12 },
  },
};
// a typical aluminum storefront door (black anodized, in the SF system's
// frame) with a glass lite: 4" stiles and top rail, 10" bottom rail, an
// offset pull on the lock stile (Collin 2026-11-28: "a typical storefront
// door with transom")
// Doors 350 (corridor) and ST4-3B (Stair 4) from Level 3 onto the wing roof,
// on the New Precast Structure's north face (Collin 2026-11-30; 040 A102 and
// the A910 schedule): type FG, hollow metal full glass, 3'-0" x 7'-0" x 1 3/4"
// painted HM leaves in frame F4 (not drawn in A910's legend: HM_DOOR's 2"
// frame, with the transom drawn on A402 over a 4" bar). FG (A910 legend): 6"
// stiles and top rail, 10" bottom rail, glass between. Both swing in (A102),
// so their hinges are inside; hinge seen from outside. z from the A402 north
// sheet: 350 is 0.4 west of the sheet like the window beside it
// (NORTH_DOOR_SHIFT), ST4-3B as drawn.
export const NORTH_PRECAST_DOORS = {
  leaf: { w: 3, h: 7 },
  fg: { stile: 6 / 12, top: 6 / 12, bottom: 10 / 12 },
  transomBar: 4 / 12,
  transomTop: 35.48, // the drawn frame top
  doors: [
    { tag: "350", z: [-46.77, -46.77 - (3 + 4 / 12)] as [number, number], hinge: "left" as const },
    { tag: "ST4-3B", z: [-57.40, -57.40 - (3 + 4 / 12)] as [number, number], hinge: "right" as const },
  ],
};
// A 3000XT door in its frame (W12; Collin 2026-12-10: "make this window and
// door system out of 3000XT framing. The threshold will terminate between the
// door jambs"): stops and weatherstrip on the jambs and head, a geared
// continuous hinge, a rim exit device inside, a sweep, and an aluminum saddle
// threshold cut between the jambs on a sill pan. Inches.
export const XT_DOOR = {
  stop: { w: 5 / 8, ws: 1 / 8 }, // stop into the opening; pile weatherstrip
  hinge: { w: 1.5, t: 3 / 16, knuckle: 0.3, finish: "#a9abad" },
  sweep: 0.75, // the bottom sweep's height on the leaf's room face
  exit: { y: 38, bar: 1.25, depth: 2.75, head: 7, headH: 3 },
  // the saddle: fluted top 1/2" over the pan, a 1:2 bevel down to the
  // concrete floor inside, and a nose past the brick onto the roof
  threshold: {
    h: 1 / 2,
    ramp: 2, // run per inch of rise, inside
    out: 1.5, // past the wall's face
    nose: 1 / 4, // the nose's bevel, out and down
    flute: { pitch: 1 / 4, d: 1 / 32 },
    screws: { every: 12, d: 5 / 16, rows: [0.3, 0.75] }, // rows: across the top, from the room side
    color: "#bfc1c3", // mill aluminum
  },
  pan: { t: 1 / 16, drip: 3 / 8, dam: 1, color: "#9c9fa2" }, // stainless sill pan, end dams
  seal: "#3c3c3e",
};
export const STOREFRONT_DOOR = {
  leafT: 1.75 / 12,
  clear: 1 / 8 / 12,
  stile: 4 / 12,
  topRail: 4 / 12,
  bottomRail: 10 / 12,
  pull: { len: 18 / 12, d: 1 / 12, standoff: 2.5 / 12, y: 42 / 12, finish: "#b9bab7" },
};
const L4_OHD_W = 86.3; // in
export const SOUTH_L4 = {
  ohd: { u: -56.19, w: L4_OHD_W, h: 129.6, y: [38.0, 38.0 + 129.6 / 12] as [number, number] },
  jamb: -56.19 + L4_OHD_W / 24, // the overhead door's east jamb
  col: -43.1 - 1, // the grid-G column's face
  // the stone sill fills one CMU course (Collin 2026-11-28): its top on the
  // CMU course line 14.1 + 45 x 8" (SOUTH_CMU_TOP.bottom, CMU_BLOCK.h), the
  // corrugated down to it beside door 400
  sillTop: 14.1 + 45 * (8 / 12),
  sillH: 8 / 12,
  doorHead: 45.19, // the HM door's frame head
  // door 400: hinged on the right (the elevation's swing marks)
  door: { u: [-47.7, -43.1 - 1] as [number, number], hinge: "right" as const },
};

// A402, Level 2 behind the open corner bay of the steel frame (FRAME_L2_OPEN;
// Collin 2026-11-28): door 205, a black HM door (HM_DOOR, hinged on the left
// per the swing marks), its sill on the frame's lower band (under the deck
// edge); around it black corrugated on a stone sill, from the frame's z -16
// column to the SE corner column, 3D tan brick below and above. Measured on
// 1/A402.
// West of it, in the other open bay, storefront W19 sits on the frame's
// deck-depth beam (its sill level with the beam's top, 114'-2", as drawn),
// 3D tan brick above it and in a band from its east jamb, behind the z -16
// frame column, to the corrugated (Collin 2026-11-28). One brick facade over
// both bays, so its courses run through; from the column west of W19 (the
// pier "main south z -25.4", its east face).
// W19's head and the corrugated's line up (drawn 21.53 / 21.55), so the
// brick over both ends on one line (Collin 2026-11-28)
const W19_W = 92.5; // in
const L2_HEAD = 21.55;
export const SOUTH_L2 = {
  storefront: { u: -20.035, w: W19_W, y0: FRAME_L2_DECK_Y, h: (L2_HEAD - FRAME_L2_DECK_Y) * 12 },
  storefrontEast: -20.035 + W19_W / 24, // its east jamb
  u: [-25.4 + 1, -6 - 2] as [number, number], // the column west of W19 to the SE corner column's face
  y: [9.68, 24.4] as [number, number], // under the band to where the brick above starts
  corrugated: { z: [-15.25, -6 - 2] as [number, number], y: [16.59, L2_HEAD] as [number, number] },
  // its sill on the top of the band (Collin 2026-11-28)
  door: { u: [-14.3, -10.74] as [number, number], y: [FRAME_L2_OPEN.pier[1], 19.0] as [number, number], hinge: "left" as const },
};

// A402 Level 1 under the two open bays (Collin 2026-11-28; 1/A100, 1/A402):
// W17, then past the column a glazed overhead door running east behind the
// frame's z -16 column, a brick pier, a storefront door with a transom
// (hinged on the right per the swing marks), and brick to the SE corner
// column. All 3D tan brick from the grid-G column (around W16 too) up to the bays'
// beam (bay A) or the band (bay B), on the Level 2 brick's courses. Measured
// on 1/A402.
const L1_OPEN_OHD: [number, number] = [-23.48, -12.6];
export const SOUTH_L1_OPEN = {
  // from the grid-G column (W16 too; the gray drawn beside the z -31 frame
  // column is an old pier, gone: Collin 2026-11-28)
  u: [-43.1 + 1, -6 - 2] as [number, number], // the grid-G column's face to the SE corner column's
  y: [GRADE, FRAME_L2_DECK_Y - FRAME_L2_DECK_T] as [number, number], // to under the bay A beam
  pier: [-25.4 - 1, -25.4 + 1] as [number, number], // the concrete column (PIERS "main south z -25.4")
  ohd: { u: (L1_OPEN_OHD[0] + L1_OPEN_OHD[1]) / 2, w: (L1_OPEN_OHD[1] - L1_OPEN_OHD[0]) * 12, h: 111 },
  door: { u: [-11.93, -8.67] as [number, number], y: [0, 9.19] as [number, number], doorTop: 7.0, hinge: "right" as const },
};

// A402 grid K to G, Level 1 (Collin 2026-11-28; 1/A100): the glazed overhead
// door out to the SW corner column, the same corrugated infill (on a stone
// sill) between it and W15, and W15 one lite out to the grid-G column (the
// intermediate mullion behind the ring platform's column removed)
const L1_OHD_W = 81; // in, as drawn (-59.56 to -52.81); it snaps to the column
export const SOUTH_L1 = {
  ohd: { u: -56.185, w: L1_OHD_W, h: 112, y: [0, 112 / 12] as [number, number] },
  jamb: -56.185 + L1_OHD_W / 24, // the overhead door's east jamb
  w15: { u: -47.405, w: 81.7 }, // drawn -50.81 to the grid-G column
  sillTop: 4.3, // where the drawing's brick starts under the gray panel
};

// A401 grid 1 to 4, Level 1 (Collin 2026-11-28; 1/A401). Wall W: u = x.
// Grid 1-3, from the SW corner column to the grid-3 column: corrugated
// infill, a storefront door with a transom (hinged on the left per the swing
// marks), corrugated, a glazed overhead door, corrugated; the corrugated on a
// stone sill over brick, the doors to the floor slab. 3D tan brick around
// them up to where the drawing's CMU starts, and the same brick across grid
// 3-4. Measured on 1/A401.
const W_L1_HEAD = 9.22; // the transom's head; the overhead door's and the corrugated's too
export const WEST_L1 = {
  y: [GRADE, 11.93] as [number, number], // to where the CMU starts
  bay13: [GX.g2 + 2, 37.35 - 1] as [number, number], // SW corner column's face to the grid-3 column's
  bay34: [37.35 + 1, 57.2 - 1] as [number, number], // grid-3 column's face to grid 4's
  sillTop: 1.93, // the corrugated's stone sill (where the drawing's brick stops)
  head: W_L1_HEAD,
  threshold: 1, // how far in from the wall line the slab runs under the doors
  // corrugated strips: beside the SW corner column, between the doors, and
  // from the storefront door to the grid-3 column
  corrugated: [
    [GX.g2 + 2, 19.77],
    [29.72, 31.49],
    [34.77, 37.35 - 1],
  ] as [number, number][],
  ohd: { u: (19.77 + 29.72) / 2, w: (29.72 - 19.77) * 12, h: W_L1_HEAD * 12 },
  door: { u: [31.49, 34.77] as [number, number], y: [0, W_L1_HEAD] as [number, number], doorTop: 7.0, hinge: "left" as const },
};

// the brake metal return wrapping the corrugated's ends back to the
// storefront door's frame, the corrugated's finish (Collin 2026-11-28)
export const WEST_L1_RETURN = { t: 0.5 / 12 }; // thickness as modeled

// A401 grid 4-5, Level 1 (Collin 2026-11-28): an OBE Series 3000XT storefront
// from the grid-4 column's face to grid 5's, four bays; the third from the
// north is an RHR swing door (hinged on the right seen from outside, swinging
// out) with a transom. 3D tan brick above it up to where the CMU starts.
// Head and mullions measured on 1/A401; the door bay sized for a 3'-0" x
// 7'-0" leaf, centered where the sheet draws it.
const W45_DOOR_C = 64.37;
const W45_DOOR_BAY = (36 + 2 * 0.125 + 2) / 12; // mullion center to center
const W45_DOOR: [number, number] = [W45_DOOR_C - W45_DOOR_BAY / 2, W45_DOOR_C + W45_DOOR_BAY / 2];
export const WEST_L1_SF = {
  u: [57.2 + 1, GRID5_WEST_COLUMN - 1] as [number, number], // column face to column face
  y: [0, 9.06] as [number, number],
  mullions: [W45_DOOR[0], W45_DOOR[1], 69.85], // centers
  door: { bay: W45_DOOR, doorTop: 7 + 0.25 / 12, hinge: "right" as const },
};

// A401 Levels 2-4 between the columns (Collin 2026-11-28): 3D CMU from the
// Level 1 brick up to Level 3, 3D tan brick from there to Level 5, around the
// windows. Grid 1-3 at Level 3: a glazed overhead door right over Level 1's,
// with corrugated infill on a stone sill beside its upper part, to the grid-3
// column and to the SW corner column. Measured on 1/A401.
export const WEST_UPPER = {
  cmu: [WEST_L1.y[1], 24.0] as [number, number],
  brick: [24.0, H.l5] as [number, number],
  bays: [WEST_L1.bay13, WEST_L1.bay34, WEST_L1_SF.u],
};
// A401 Level 5 to E6 between the columns (Collin 2026-11-28): cast concrete,
// slightly rough, 2" behind the brick's face, W5 and the round W22s in it
// (wall "WC"); 3D tan brick above it up to the roof slab
export const WEST_CONCRETE = {
  y: [H.l5, H.e6] as [number, number],
  recess: 2 / 12,
  bays: WEST_UPPER.bays,
  brickAbove: [H.e6, MAIN_TOP] as [number, number],
};
export const WEST_L3 = {
  // on the CMU (Collin 2026-11-28): five glazed rows over a solid bottom
  // panel, 2' tall (the gray strip the sheet draws under the glass)
  ohd: { u: WEST_L1.ohd.u, w: WEST_L1.ohd.w, y: [WEST_UPPER.cmu[1], 35.35] as [number, number], panel: 2.0 },
  sillTop: 30.72,
  head: 35.35,
  corrugated: [
    [GX.g2 + 2, 19.77],
    [29.72, 37.35 - 1],
  ] as [number, number][],
};

// Wall type PM (A601): metal panel with steel stud back-up, non-bearing; PM4
// (3 5/8" studs) is the one the 040 details use: panel and its support, 3"
// mineral wool, air & water barrier, 5/8" exterior gypsum, 3 5/8" studs, 5/8"
// gypsum board inside (Collin 2026-12-09: the corrugated infill beside the
// overhead doors is "type PM")
export const PM4 = { depth: 9.375 / 12, gyp: 0.625 / 12, color: STUD_WALL.paint };
// The four overhead doors with PM beside them (Collin 2026-12-09, "Follow the
// plans"): 1/A101 and 1/A102 draw the masonry there and the PM the same depth,
// about 10" from the outside face, the door right behind them. So across each
// bay, from the door's floor to just over its head, the wall's inside face is
// this far in from its outside face (the old core's lining cut back to it),
// the PM's gypsum on it, and the door's steel jamb stands on it (4/A640)
export const PM_BAY_DEPTH = 10 / 12;
// piers: whether each end of the bay is a concrete column, solid to the
// building's full wall depth: its side shows as the column there, not brick
// (Collin 2026-12-09: "This is a solid pier")
export type PmBay = { name: string; wall: "W" | "S"; u: R2; y: R2; pm: { u: R2; y: R2 }[]; piers: [boolean, boolean] };
const OVER_HEAD = 0.6; // the recess runs this far over the door's head (casing and steel head)
export const PM_BAYS: PmBay[] = [
  {
    name: "106G, west grid 1-3, Level 1",
    wall: "W",
    u: WEST_L1.bay13,
    y: [0, WEST_L1.head + OVER_HEAD],
    pm: WEST_L1.corrugated.map((u) => ({ u, y: [WEST_L1.sillTop, WEST_L1.head] as R2 })),
    piers: [true, true],
  },
  {
    name: "west grid 1-3, Level 3",
    wall: "W",
    u: WEST_L1.bay13,
    y: [WEST_L3.ohd.y[0], WEST_L3.head + OVER_HEAD],
    pm: WEST_L3.corrugated.map((u) => ({ u, y: [WEST_L3.sillTop, WEST_L3.head] as R2 })),
    piers: [true, true],
  },
  {
    name: "106F, south grid K-G, Level 1",
    wall: "S",
    u: [GZ.K + 2, SOUTH_L1.w15.u - SOUTH_L1.w15.w / 24],
    y: [0, SOUTH_L1.ohd.y[1] + OVER_HEAD],
    pm: [{ u: [SOUTH_L1.jamb, SOUTH_L1.w15.u - SOUTH_L1.w15.w / 24], y: [SOUTH_L1.sillTop, SOUTH_L1.ohd.y[1]] }],
    piers: [true, false], // the SW corner column; W15 at the other end
  },
  {
    name: "south grid K-G, Level 4",
    wall: "S",
    u: [GZ.K + 2, SOUTH_L4.col],
    y: [SOUTH_L4.ohd.y[0], SOUTH_L4.ohd.y[1] + OVER_HEAD],
    pm: [{ u: [SOUTH_L4.jamb, SOUTH_L4.col], y: [SOUTH_L4.sillTop, SOUTH_L4.ohd.y[1]] }],
    piers: [true, true],
  },
];

// WW22 / WW18 (east face, grids 6-9) line up with WW13 round the corner on
// the north face (Collin 2026-12-08: "should have the same sill height as the
// windows around the corner ... The intermediate horizontal should also
// align"): WW13's sill, its 20-7/8" bottom lite and its 8-1/4" of frame
// (head, sill and horizontal), the head kept where A403 draws it
const WW13_LINE = { sill: 42.14, top: 60.875, bottom: 20.875, h: 90 };
const WW13_FRAME = WW13_LINE.h - (WW13_LINE.top + WW13_LINE.bottom);
const EAST_WW_HEAD = 49.57;
const EAST_WW_H = (EAST_WW_HEAD - WW13_LINE.sill) * 12;
const EAST_WW_LINE = {
  head: EAST_WW_HEAD,
  sill: WW13_LINE.sill,
  h: EAST_WW_H,
  rows: [EAST_WW_H - WW13_FRAME - WW13_LINE.bottom, WW13_LINE.bottom], // top to bottom
};
export const WINDOWS: WindowSpec[] = [
  // ---- true east, main face (sheet 202)
  // grid 2-3
  { tag: "CW3", wall: "E", u: 27.0, y0: 54.37, w: 213, h: 151, cols: [64.5, 74, 64.5], rows: [56.5, 87], sys: "CW" },
  { tag: "WW23", wall: "E", u: 27.0, y0: 40.31, w: 219, h: 104, cols: [68, 74, 68], rows: [24.875, 70.875], sys: "WW" },
  { tag: "WW14", wall: "E", u: 27.0, y0: 26.29, w: 214, h: 110, cols: [65.5, 74, 65.5], rows: [22.875, 78.875], sys: "WW" },
  { tag: "W23", wall: "E", u: 27.0, y0: 14.37, w: 213.5, h: 85.5, cols: [65.75, 74, 65.75], rows: [21.5, 57.5], sys: "SF" },
  { tag: "W23", wall: "E", u: 27.0, y0: 1.99, w: 213.5, h: 85.5, cols: [65.75, 74, 65.75], rows: [21.5, 57.5], sys: "SF" },
  // grid 4-5
  { tag: "WW19", wall: "E", u: 63.66, y0: 44.12, w: 138, h: 58, cols: [46.5, 36, 46.5], rows: [52], sys: "WW", stoneSill: true },
  { tag: "WW15", wall: "E", u: 63.66, y0: 30.78, w: 138, h: 56, cols: [46.5, 36, 46.5], rows: [50], sys: "WW", stoneSill: true },
  { tag: "W28", wall: "E", u: 63.66, y0: 16.87, w: 137.5, h: 55.5, cols: [46.75, 36, 46.75], rows: [51], sys: "SF", stoneSill: true },
  // grid 6-7
  { tag: "CW4", wall: "E", u: 92.27, y0: 54.37, w: 107, h: 155, cols: [49.75, 49.75], rows: [60.5, 87], sys: "CW" },
  // WW22 / WW18: the elevation draws one row, the frame sheets two rows; the
  // head stays where drawn (EAST_WW_LINE.head), the sill and the horizontal
  // line up with WW13 round the corner (EAST_WW_LINE)
  { tag: "WW22", wall: "E", u: 92.27, y0: EAST_WW_LINE.sill, w: 108, h: EAST_WW_LINE.h, cols: [50.625, 50.625], rows: EAST_WW_LINE.rows, sys: "WW" },
  // WW16 / WW17 / W12: three rows of near-square lites, not four (Collin
  // 2026-12-05). WW lites 15.17" tall: WW16 6 x 15.13" wide, WW17 12 x 15.69"
  { tag: "WW16", wall: "E", u: 92.3, y0: 30.8, w: 108, h: 56, cols: eq(6), rows: eq(3), sys: "WW" },
  { tag: "W24", wall: "E", u: 92.31, y0: 4.62, w: 107.5, h: 54.5, cols: [50.75, 50.75], rows: [50], sys: "SF", stoneSill: true },
  // grid 7-9
  { tag: "CW5", wall: "E", u: 107.7, y0: 54.37, w: 218, h: 155, cols: [67, 74, 67], rows: [60.5, 87], sys: "CW" },
  { tag: "WW18", wall: "E", u: 107.7, y0: EAST_WW_LINE.sill, w: 214, h: EAST_WW_LINE.h, cols: [65.5, 74, 65.5], rows: EAST_WW_LINE.rows, sys: "WW" },
  { tag: "WW17", wall: "E", u: 107.67, y0: 30.8, w: 219, h: 56, cols: eq(12), rows: eq(3), sys: "WW", stoneSill: true },
  { tag: "W25", wall: "E", u: 107.7, y0: 16.87, w: 218.5, h: 54.5, cols: [68.25, 74, 68.25], rows: [50], sys: "SF", stoneSill: true },
  { tag: "W25", wall: "E", u: 107.7, y0: 4.62, w: 218.5, h: 54.5, cols: [68.25, 74, 68.25], rows: [50], sys: "SF", stoneSill: true },
  // wing, grid 9-10 (its straight part, on grid B)
  { tag: "W29", wall: "E", u: 128.585, y0: 14.37, w: 143.5, h: 91.5, cols: [36.75, 62, 36.75], rows: [87], sys: "SF" },
  // ---- true east, wing oblique wall
  { tag: "W30", wall: "EW", u: 149.87, y0: 14.37, w: 173.5, h: 87.5, cols: [45.75, 74, 45.75], rows: [83], sys: "SF" },
  { tag: "W26", wall: "EW", u: 149.87, y0: 4.48, w: 173.5, h: 65.5, cols: [45.75, 74, 45.75], rows: [61], sys: "SF", stoneSill: true },
  { tag: "W31", wall: "EW", u: 191.6, y0: 14.37, w: 197.5, h: 87.5, cols: [52.25, 85, 52.25], rows: [83], sys: "SF" },
  { tag: "W27", wall: "EW", u: 191.56, y0: 6.84, w: 197.5, h: 37.5, cols: [48, 93.5, 48], rows: [33], sys: "SF", stoneSill: true },
  // ---- stair tower, east face (4/A934 setting)
  { tag: "WW20", wall: "ET", u: 73.1, y0: 44.9, w: 36, h: 72, cols: [31.5], rows: [66], sys: "WW" },
  { tag: "WW21", wall: "ET", u: 84.6, y0: 47.15, w: 30, h: 120, cols: [25.5], rows: [114], sys: "WW" },
  { tag: "WW24", wall: "ET", u: 84.35, y0: 65.4, w: 48, h: 72, cols: [43.5], rows: [66], sys: "WW" },
  { tag: "WW25", wall: "ET", u: 78.5, y0: 72.87, w: 144, h: 36, cols: [139.5], rows: [30], sys: "WW" },
  { tag: "CW6", wall: "ET", u: 78.54, y0: 85.07, w: 143, h: 143, cols: [], rows: [], sys: "CW", shape: "round" },
  // ---- TreeBox (Collin 2026-11-27): Level 2 glazing boxing in the light
  // well, right under the edges of the roof grate (2/A102); set on the well walls
  { tag: "W32", wall: "LB", u: (LIGHT_WELL.x[0] + LIGHT_WELL.x[1]) / 2, y0: TREEBOX_SILL, w: 232.5, h: TREEBOX_H, cols: eq(4), rows: [1], sys: "SF" },
  // W33 / W34 fill their openings between the piers, less a sealant joint each end
  { tag: "W33", wall: "LS", u: mid(TREE_BOX_SIDE_OPEN.LS), y0: TREEBOX_SILL, w: fillW(TREE_BOX_SIDE_OPEN.LS), h: TREEBOX_H, cols: eq(2), rows: [1], sys: "SF" },
  { tag: "W34", wall: "LN", u: mid(TREE_BOX_SIDE_OPEN.LN), y0: TREEBOX_SILL, w: fillW(TREE_BOX_SIDE_OPEN.LN), h: TREEBOX_H, cols: [fillW(TREE_BOX_SIDE_OPEN.LN) - 4], rows: [1], sys: "SF" },

  // ---- true west, main face (sheet 201)
  { tag: "WW3", wall: "W", u: 65.87, y0: 40.25, w: 185, h: 104, cols: [48, 80, 48], rows: [24.875, 70.875], sys: "WW" },
  { tag: "WW4", wall: "W", u: 47.16, y0: 40.25, w: 216, h: 104, cols: [60, 87, 60], rows: [24.875, 70.875], sys: "WW" },
  { tag: "WW4", wall: "W", u: 27.2, y0: 40.25, w: 216, h: 104, cols: [60, 87, 60], rows: [24.875, 70.875], sys: "WW" },
  { tag: "WW1", wall: "W", u: 65.6, y0: 26.28, w: 178, h: 110, cols: [48, 73, 48], rows: [24.875, 76.875], sys: "WW" },
  { tag: "WW2", wall: "W", u: 47.25, y0: 26.28, w: 216, h: 110, cols: [60, 87, 60], rows: [24.875, 76.875], sys: "WW" },
  // 4" of concrete between it and the grid-5 column (Collin 2026-11-28)
  { tag: "W5", wall: "WC", u: W5_WEST.u, y0: 52.78, w: W5_WEST.w, h: 87.5, cols: [35.5], rows: [83], sys: "SF" },
  ...[41.9, 31.45, 22.76].map(
    (u): WindowSpec => ({ tag: "W22", wall: "WC", u, y0: 58.37, w: 35, h: 35, cols: [], rows: [], sys: "SF", shape: "round" }),
  ),
  // not in scope: measured on the elevation
  { tag: "W8", wall: "W", u: 65.66, y0: 11.96, w: 177.6, h: 114, cols: [47.3, 72.9, 47.3], rows: [79.5, 27.2], sys: "SF", nis: true },
  { tag: "W9", wall: "W", u: 52.81, y0: 14.46, w: 71.5, h: 84, cols: eq(2), rows: [1], sys: "SF", nis: true },
  { tag: "W10", wall: "W", u: 40.785, y0: 14.46, w: 60.6, h: 84, cols: eq(2), rows: [1], sys: "SF", nis: true },
  { tag: "W11", wall: "W", u: 32.875, y0: 12.2, w: 42.6, h: 70.8, cols: [1], rows: [1], sys: "SF", nis: true },
  { tag: "W12", wall: "W", u: 23.9, y0: 14.7, w: 136.8, h: 81.6, cols: eq(3), rows: [1], sys: "SF", nis: true },
  // ---- true west, New Precast Structure
  ...[38.0, 24.98, 12.11].map(
    (y0): WindowSpec => ({ tag: "W5", wall: "WP", u: 115.755, y0, w: 39.5, h: 87.5, cols: [35.5], rows: [83], sys: "SF" }),
  ),
  ...[34.48, 21.68].map(
    (y0): WindowSpec => ({ tag: "W7", wall: "WP", u: 96.955, y0, w: 35.5, h: 35.5, cols: [1], rows: [1], sys: "SF" }),
  ),
  ...[32.16, 18.55].map(
    (y0): WindowSpec => ({ tag: "W6", wall: "WP", u: 106.69, y0, w: 0, h: 0, cols: eq(2), rows: [1], sys: "SF", shape: "raked" }),
  ),
  // ---- true west, wing oblique wall
  { tag: "W4", wall: "WW", u: 127.455, y0: 13.73, w: 172.7, h: 92.8, cols: eq(3), rows: [62, 23.4], sys: "SF" },
  { tag: "W3", wall: "WW", u: 145.62, y0: 13.73, w: 120, h: 92.8, cols: eq(2), rows: [62, 23.4], sys: "SF" },
  { tag: "W2", wall: "WW", u: 155.57, y0: 13.73, w: 71.5, h: 62.3, cols: eq(2), rows: [1], sys: "SF" },
  // W1 down to 100'-0" (Collin 2026-11-29)
  { tag: "W1", wall: "WW", u: 150.175, y0: 0, w: 119.4, h: 86.6 + 2.4 * 12, cols: eq(3), rows: [60, 20], sys: "SF" },
  { tag: "NIS", wall: "WW", u: 174.415, y0: 13.73, w: 152.5, h: 92.8, cols: eq(3), rows: [62, 23.4], sys: "SF", nis: true },
  // grid 12-13 (1/A401), in 3D now that the wall is 3D brick (Collin
  // 2026-11-29); measured on the sheet: a storefront down to 100'-0" with a
  // transom, and the small window above it (behind the stair's landing)
  { tag: "SF-A", wall: "WW", u: 191.96, y0: 0, w: 122.8, h: 117.4, cols: eq(3), rows: [32.4, 84.9], sys: "SF" },
  { tag: "W-A", wall: "WW", u: 192.96, y0: 11.89, w: 45.5, h: 87.1, cols: [1], rows: [1], sys: "SF" },

  // ---- true south, main face (sheet 200 left)
  { tag: "CW1", wall: "S", u: -15.975, y0: 54.5, w: 191, h: 151, cols: [48, 85, 48], rows: [56.5, 87], sys: "CW" },
  { tag: "WW8", wall: "S", u: -15.975, y0: 41.96, w: 192, h: 84, cols: [54, 75, 54], rows: [25.125, 50.625], sys: "WW" },
  { tag: "WW9", wall: "S", u: -30.7, y0: 54.3, w: 114, h: 94, cols: [53.625, 53.625], rows: [88], sys: "WW" },
  { tag: "WW7", wall: "S", u: -30.7, y0: 41.96, w: 114, h: 84, cols: [53.625, 53.625], rows: [25.125, 50.625], sys: "WW" },
  { tag: "WW6", wall: "S", u: -15.85, y0: 32.83, w: 192, h: 50, cols: eq(5), rows: [44], sys: "WW" },
  // WW5 / W18: the elevation draws ~148" and a door / lite beside them; they
  // run column face to column face, ~191" (Collin 2026-11-27; the frame
  // sheets say ~193")
  // WW5 / W18: bigger near-square lites like WW16 / WW17 / W12 (Collin
  // 2026-12-05). W18 (3000XT) 10 x 3 at 16.85" x 17"; WW5 (TCR-225) on the
  // same 10 columns, 5 rows: 16.48" x 15"
  { tag: "WW5", wall: "S", u: -52.05, y0: 27.9, w: 191, h: 90, cols: eq(10), rows: eq(5), sys: "WW" },
  { tag: "W18", wall: "S", u: -52.05, y0: 16.53, w: 191, h: 59.5, cols: eq(10), rows: eq(3), sys: "SF" },
  // Level 4 glazed overhead door, grid K-G: runs down to the CMU sill (the
  // drawing's gray bottom panel is a glazed section too, Collin 2026-11-27)
  { tag: "OHD", wall: "S", u: SOUTH_L4.ohd.u, y0: SOUTH_L4.ohd.y[0], w: SOUTH_L4.ohd.w, h: SOUTH_L4.ohd.h, cols: eq(2), rows: eq(6), sys: "WW" },
  { tag: "W19", wall: "S", ...SOUTH_L2.storefront, cols: [43.25, 43.25], rows: [83], sys: "SF" }, // SOUTH_L2
  // Level 1 overhead door, grid K-G (SOUTH_L1)
  { tag: "OHD", wall: "S", u: SOUTH_L1.ohd.u, y0: SOUTH_L1.ohd.y[0], w: SOUTH_L1.ohd.w, h: SOUTH_L1.ohd.h, cols: eq(2), rows: eq(5), sys: "WW" },
  // W15 / W16 / W17: single lites, widths as drawn; W15 runs on to the grid-G
  // column, one piece of glass (SOUTH_L1)
  { tag: "W15", wall: "S", u: SOUTH_L1.w15.u, y0: 2.44, w: SOUTH_L1.w15.w, h: 83.5, cols: [1], rows: [1], sys: "SF" },
  { tag: "W16", wall: "S", u: -39.375, y0: 2.44, w: 58.9, h: 83.5, cols: [1], rows: [1], sys: "SF" },
  { tag: "W17", wall: "S", u: -27.835, y0: 2.44, w: 42.4, h: 83.5, cols: [1], rows: [1], sys: "SF" },
  // Level 1 overhead door under the open bays (SOUTH_L1_OPEN)
  { tag: "OHD", wall: "S", u: SOUTH_L1_OPEN.ohd.u, y0: 0, w: SOUTH_L1_OPEN.ohd.w, h: SOUTH_L1_OPEN.ohd.h, cols: eq(3), rows: eq(5), sys: "WW" },
  // Level 1 overhead door, grid 1-3 west (WEST_L1)
  { tag: "OHD", wall: "W", u: WEST_L1.ohd.u, y0: 0, w: WEST_L1.ohd.w, h: WEST_L1.ohd.h, cols: eq(3), rows: eq(5), sys: "WW" },
  // A401 Level 3 overhead door (WEST_L3)
  {
    tag: "OHD",
    wall: "W",
    u: WEST_L3.ohd.u,
    y0: WEST_L3.ohd.y[0],
    w: WEST_L3.ohd.w,
    h: (WEST_L3.ohd.y[1] - WEST_L3.ohd.y[0]) * 12,
    cols: eq(3),
    // listed top to bottom: five glazed rows sharing what's above the panel
    rows: [...eq(5).map(() => (WEST_L3.ohd.y[1] - WEST_L3.ohd.y[0] - WEST_L3.ohd.panel) / 5), WEST_L3.ohd.panel],
    panelRows: 1,
    sys: "WW",
  },
  // ---- stair tower, south face (the elevation tags WW10 / WW11 the other way
  // round from the frame sheets; built at the drawn sizes)
  { tag: "WW10", wall: "ST", u: -3.22, y0: 52.0, w: 48, h: 96, cols: [1], rows: [1], sys: "WW" },
  { tag: "WW11", wall: "ST", u: 3.1, y0: 44.7, w: 72, h: 36, cols: [1], rows: [1], sys: "WW" },
  { tag: "CW6", wall: "ST", u: 0.95, y0: 85.0, w: 143, h: 143, cols: [], rows: [], sys: "CW", shape: "round" },

  // ---- true north, main face above the wing roof (sheet 200 right)
  ...[-16.385, -35.565].flatMap((u): WindowSpec[] => [
    { tag: "CW2", wall: "N", u, y0: 54.5, w: 209, h: 155, cols: [54, 91, 54], rows: [60.5, 87], sys: "CW" },
    { tag: "WW13", wall: "N", u, y0: WW13_LINE.sill, w: 210, h: WW13_LINE.h, cols: [63.5, 74, 63.5], rows: [WW13_LINE.top, WW13_LINE.bottom], sys: "WW" },
  ]),
  // W12 (missing from the shop set; Collin 2026-11-30): a door onto the wing
  // roof, its head the lowest horizontal (8'-0" off the roof deck), left hand
  // reverse. Three rows of near-square lites (Collin 2026-12-05): 15.83" tall,
  // 12 columns; the door takes lites 6-7 from the left (moved two lites east
  // off the existing stairwell behind; Collin 2026-12-05), widened to a 3'-0"
  // leaf (W12_DOOR_LITE), the other ten narrowed to match (W12_LITE)
  {
    tag: "W12",
    wall: "N",
    u: -16.47,
    y0: 30.86,
    w: 209.5,
    h: 56,
    cols: [...Array(5).fill(W12_LITE), W12_DOOR_LITE, W12_DOOR_LITE, ...Array(5).fill(W12_LITE)],
    rows: eq(3),
    sys: "SF",
    door: { lites: [5, 6], y0: WING_ROOF.y, hinge: "left" },
  },
  // (no window between doors 350 and ST4-3B on the New Precast Structure's
  // north face: it looked into Stair 4, whose enclosure has to stay closed
  // off by code; removed, Collin 2026-12-04)
  // (the 5-lite window west of it, between the piers, is the Speakeasy's:
  // SpeakeasyWall.tsx)
  { tag: "CW6", wall: "NT", u: 0.91, y0: 85.0, w: 143, h: 143, cols: [], rows: [], sys: "CW", shape: "round" },
  // ---- true north, wing
  { tag: "W20", wall: "NW", u: -33.945, y0: 4.01, w: 137.5, h: 71.5, cols: [36, 57.5, 36], rows: [67], sys: "SF" },
  { tag: "W20", wall: "NW", u: -15.945, y0: 4.01, w: 137.5, h: 71.5, cols: [36, 57.5, 36], rows: [67], sys: "SF" },
  { tag: "W21", wall: "NW", u: -15.945, y0: 14.35, w: 137.5, h: 91.5, cols: [36, 57.5, 36], rows: [87], sys: "SF" },
];

// ---- 3D tan brick facades (Collin 2026-11-27) ------------------------------
// Where the drawing's brick becomes real 3D tan brick (TAN_BRICK): the drawing
// is cleared inside `u` x `y` (useFacadeTextures.ts) and the brick laid there,
// stopping at every window opening on the wall. Windows with `stoneSill` sit on
// a stone sill; the others (openings heightened by cutting the wall below,
// sills and all) keep the metal flashing. `infill`: old openings bricked up,
// the stone sill left in place under the new brick.
export const STONE_SILL = {
  h: 0.5, // 6" tall, its top under the window frame
  proud: 2 / 12, // 2" past the brick face
  lug: 4 / 12, // runs 4" into the brick past each jamb
  color: "#d3c29a",
};
// A403 grid 4 to the stair tower: a plain gray band across the brick, left
// as drawn for now (Collin 2026-11-27: "leave that for now")
export const EAST_GRAY_BAND = { y: [66.96, 70.0] as [number, number] };
// The Level 6 South Deck's parapet (its curb, SOUTH_DECK) in 3D tan brick:
// face brick outside and inside (the deck side), a rowlock cap on top
// (Collin 2026-11-27)
export const DECK_PARAPET = {
  cap: 0.3, // rowlock course: bricks on edge across the wall
  seed: 53,
};
// A402: where the CMU below the brick stops (measured on the sheet); it
// starts on the Level 2 band (its top, `bottom`)
export const SOUTH_CMU_TOP = { west: 52.1, middle: 24.4, bottom: 14.1 };
// 3D CMU (Collin 2026-11-27): 8x16 block in running bond, a gray / tan a shade
// lighter than the tan brick, its face flush with the brick
export const CMU_BLOCK = {
  w: 16 / 12,
  h: 8 / 12,
  depth: 0.33,
  joint: 0.035,
  colors: ["#ddd5c4", "#d6cebc", "#e2dbcc", "#d2c9b6", "#dad2c0", "#e5dfd1"],
  mortar: "#cbc4b4",
  mortarSet: 0.03,
  reveal: "#d4ccba", // a window's wall returns in the CMU
};
export type BrickInfill ={ u: number; y0: number; w: number; h: number }; // like a WindowSpec (in)
export type BrickFacade = {
  name: string;
  wall: "E" | "W" | "S" | "N";
  u: [number, number]; // along the wall (the wall's elevation coordinate)
  y: [number, number];
  seed: number;
  infill: BrickInfill[];
  // walls standing out of the facade (at u) that openings stop `brick` ft
  // short of, keeping a strip of brick; a stone sill under an opening that
  // stops at such a strip ends at that jamb
  stops?: { u: number; brick: number }[];
  // other openings in the brick (no window, no sill): doors, and where
  // something solid stands in front of the facade. `keep`: the drawing is not
  // cleared there (its sheet also draws what stands in front, e.g. the tower)
  openings?: { u: [number, number]; y: [number, number]; keep?: boolean }[];
  // laid in CMU_BLOCK instead of tan brick
  unit?: "cmu";
  // where its brick grid starts (a course line, and the joint of an
  // unshifted course), to carry another facade's courses on; default its
  // own bottom-left corner
  courseOrigin?: { u: number; y: number };
};
export const BRICK_FACADES: BrickFacade[] = [
  {
    // A401 grid 1-3, Level 1 (WEST_L1): 3D tan brick around the overhead door
    // (a window of this facade), the storefront door and the corrugated with
    // its sills
    name: "west, grid 1-3, Level 1",
    wall: "W",
    u: WEST_L1.bay13,
    y: WEST_L1.y,
    seed: 101,
    infill: [],
    openings: [
      // the doors down to grade: only the slab under them (no brick course
      // top in the floor's plane)
      { u: WEST_L1.door.u, y: [WEST_L1.y[0], WEST_L1.door.y[1]] },
      { u: [WEST_L1.ohd.u - WEST_L1.ohd.w / 24, WEST_L1.ohd.u + WEST_L1.ohd.w / 24], y: [WEST_L1.y[0], 0] },
      ...WEST_L1.corrugated.map((u) => ({ u, y: [WEST_L1.sillTop - STONE_SILL.h, WEST_L1.head] as [number, number] })),
    ],
  },
  {
    // A401 grid 3-4, Level 1 (WEST_L1)
    name: "west, grid 3-4, Level 1",
    wall: "W",
    u: WEST_L1.bay34,
    y: WEST_L1.y,
    seed: 103,
    infill: [],
  },
  {
    // A401 grid 4-5, Level 1 (WEST_L1_SF): brick above the storefront, which
    // fills the bay below its head; open to grade under it (the slab only)
    name: "west, grid 4-5, Level 1",
    wall: "W",
    u: WEST_L1_SF.u,
    y: WEST_L1.y,
    seed: 105,
    infill: [],
    openings: [{ u: WEST_L1_SF.u, y: [WEST_L1.y[0], WEST_L1_SF.y[1]] }],
  },
  // A401 above the concrete band (WEST_CONCRETE): brick to the roof slab
  ...WEST_CONCRETE.bays.map(
    (u, i): BrickFacade => ({ name: `west, bay ${i + 1}, top brick`, wall: "W", u, y: WEST_CONCRETE.brickAbove, seed: 131 + i, infill: [] }),
  ),
  // A401 Levels 2-4 (WEST_UPPER): CMU, then brick, in each bay
  ...WEST_UPPER.bays.flatMap((u, i): BrickFacade[] => {
    const grid13 = i === 0;
    return [
      { name: `west, bay ${i + 1}, CMU`, wall: "W", u, y: WEST_UPPER.cmu, seed: 111 + i, infill: [], unit: "cmu" },
      {
        name: `west, bay ${i + 1}, brick`,
        wall: "W",
        u,
        y: WEST_UPPER.brick,
        seed: 121 + i,
        infill: [],
        openings: grid13
          ? [
              ...WEST_L3.corrugated.map((c) => ({ u: c, y: [WEST_L3.sillTop - STONE_SILL.h, WEST_L3.head] as [number, number] })),
            ]
          : [],
      },
    ];
  }),
  {
    // A403 grids 6-9, Levels 1-3: from the stair tower to the NE corner column
    // up to the underside of the roof edge slab (Collin 2026-11-27); the
    // windows above Level 3 sit in it with no stone sill
    name: "east, grid 6-9, Level 1 to the roof",
    wall: "E",
    u: [TOWER.x1, GX.g9],
    y: [GRADE, EAST_EDGE_UNDERSIDE],
    seed: 31,
    // the Level 2 window left of grid 7 is removed (W24's size, W25's height)
    infill: [{ u: 92.31, y0: 16.87, w: 107.5, h: 54.5 }],
    // half a brick showing beside the openings at the tower, top to bottom,
    // as on the tower's other side (Collin 2026-11-27)
    stops: [{ u: TOWER.x1, brick: TAN_BRICK.w / 2 }],
  },
  {
    // A403 grid 4 to the stair tower, above the entry vestibule's roof to
    // Level 4, and on through the tower's open level (behind its columns) to
    // the tower's far side (Collin 2026-11-27): half a brick beside the
    // windows at the tower, the stone sills ending at the jambs on that side
    // and up to the gray band (Collin 2026-11-27)
    name: "east, grid 4 through the tower's open level, up to the gray band",
    wall: "E",
    u: [GX.g4 + 1.1, TOWER.x1], // grid-4 column's east face to the tower's far side
    y: [ENTRY_VESTIBULE.roof.high, EAST_GRAY_BAND.y[0]],
    seed: 37,
    infill: [],
    stops: [{ u: TOWER.x0, brick: TAN_BRICK.w / 2 }], // half a brick showing beside the windows
    openings: [
      // the tower body below its open level
      { u: [TOWER.x0, TOWER.x1], y: [ENTRY_VESTIBULE.roof.high, TOWER_OPEN.y0], keep: true },
      // the door from the building onto the open level
      { u: TOWER_OPEN.door.x, y: [TOWER_OPEN.y0, TOWER_OPEN.y0 + TOWER_OPEN.door.h] },
      // the tower's upper body, Level 4 up (its siding stands in front)
      { u: [TOWER.x0, TOWER.x1], y: [TOWER_OPEN.y1, EAST_GRAY_BAND.y[0]], keep: true },
    ],
  },
  {
    // A403 grids 2-3, Level 1 to the South Deck's roof edge (Collin
    // 2026-11-27): the five windows end on the columns both sides (the
    // columns' sides are the jambs), no stone sills
    name: "east, grid 2-3, Level 1 to the deck edge",
    wall: "E",
    u: [GX.g2 + 2, GX.g3 - 1], // SE corner column's face to the grid-3 column's face
    y: [GRADE, DECK_EDGE_UNDERSIDE],
    seed: 43,
    infill: [],
  },
  {
    // A402 north, the main face above the wing roof (Collin 2026-11-30): 3D
    // tan brick from the NW corner column to the NE corner column, wing roof
    // deck to under the stone band, around the CW2 / WW13 / W12 windows (their
    // jambs end on the columns) and down beside W12's door; the Speakeasy's
    // back wall below its glass roof stays as it is (SpeakeasyWall.tsx)
    name: "north, main face above the wing roof",
    wall: "N",
    u: [NW_CORNER_COLUMN.z[1], GZ.B - 1.5], // NW corner column's face to the NE corner column's face
    y: [WING_ROOF.y, NORTH_ROOFLINE],
    seed: 89,
    infill: [],
    openings: [{ u: [speakeasyWallZ().zW, speakeasyWallZ().zE], y: [WING_ROOF.y, SPEAKEASY_WALL.head], keep: true }],
  },
  {
    // A402 grid K to G (true south face, Collin's "west" end): above the CMU
    // to the roof slab, between the SW corner column and the grid-G column
    // (Collin 2026-11-27; the CMU below is its own facade)
    name: "south, grid K to G, above the CMU",
    wall: "S",
    u: [GZ.K + 2, -43.1 - 1], // SW corner column's face to the grid-G column's face
    y: [SOUTH_CMU_TOP.west, MAIN_TOP],
    seed: 61,
    infill: [],
  },
  {
    // A402 grid G to the SE corner: up to the South Deck's roof edge, the
    // drawn gray band under it included (Collin 2026-11-27: "the arch left
    // that out"); down to the CMU, and to the ring platform where it stands
    // in front. The CMU below is its own facade.
    name: "south, grid G to the SE corner, to the deck edge",
    wall: "S",
    u: [-43.1 + 1, GZ.B - 2], // grid-G column's face to the SE corner column's face
    y: [SOUTH_CMU_TOP.middle, DECK_EDGE_UNDERSIDE],
    seed: 67,
    infill: [],
    openings: [
      // behind the ring platform's slab: as drawn (3D brick below it, over
      // W19 and the corrugated: Collin 2026-11-28)
      { u: [FRAME.decks[1].z[0] - FRAME.colSize / 2, GZ.B - 2], y: [FRAME_RING_Y - FRAME.decks[1].t, FRAME_RING_Y], keep: true },
    ],
  },
  {
    // A402 grid K to G: the CMU, Level 2 band to under the brick (Collin
    // 2026-11-27: 3D, flush with the brick). WW5 / W18 / the overhead door end
    // on the columns; the Level 4 infill beside the door is SOUTH_L4.
    name: "south, grid K to G, CMU",
    wall: "S",
    u: [GZ.K + 2, -43.1 - 1],
    y: [SOUTH_CMU_TOP.bottom, SOUTH_CMU_TOP.west],
    seed: 71,
    infill: [],
    unit: "cmu",
    // the Level 4 corrugated infill, its sill and the HM door (SOUTH_L4)
    openings: [
      { u: [SOUTH_L4.jamb, SOUTH_L4.col], y: [SOUTH_L4.sillTop, SOUTH_L4.ohd.y[1]] },
      { u: [SOUTH_L4.jamb, SOUTH_L4.door.u[0]], y: [SOUTH_L4.sillTop - SOUTH_L4.sillH, SOUTH_L4.sillTop] },
      { u: SOUTH_L4.door.u, y: [SOUTH_L4.ohd.y[0], SOUTH_L4.doorHead] },
    ],
  },
  {
    // A402 grid K to G, Level 1 (Collin 2026-11-28): 3D tan brick from grade
    // to the Level 2 band, around the overhead door, the corrugated infill and
    // W15 (SOUTH_L1)
    name: "south, grid K to G, Level 1",
    wall: "S",
    u: [GZ.K + 2, -43.1 - 1],
    y: [GRADE, 12.1],
    seed: 79,
    infill: [],
    openings: [
      { u: [SOUTH_L1.jamb, SOUTH_L1.w15.u - SOUTH_L1.w15.w / 24], y: [SOUTH_L1.sillTop, SOUTH_L1.ohd.y[1]] },
      { u: [SOUTH_L1.jamb, SOUTH_L1.w15.u - SOUTH_L1.w15.w / 24], y: [SOUTH_L1.sillTop - STONE_SILL.h, SOUTH_L1.sillTop] },
    ],
  },
  {
    // A402 Level 2 behind the two open bays (SOUTH_L2): 3D tan brick around
    // storefront W19 (a window of this facade) and door 205 with its
    // corrugated infill and sill
    name: "south, Level 2 behind the open bays",
    // the facade above's courses carried down (no sliver course where they
    // meet), the partial course at the heads (Collin 2026-11-28)
    courseOrigin: { u: -43.1 + 1, y: SOUTH_CMU_TOP.middle },
    wall: "S",
    u: SOUTH_L2.u,
    y: SOUTH_L2.y,
    seed: 83,
    infill: [],
    openings: [
      { u: SOUTH_L2.corrugated.z, y: SOUTH_L2.corrugated.y },
      { u: SOUTH_L2.corrugated.z, y: [SOUTH_L2.corrugated.y[0] - STONE_SILL.h, SOUTH_L2.corrugated.y[0]] },
      { u: SOUTH_L2.door.u, y: SOUTH_L2.door.y },
      // under W19, behind the frame's beam: as drawn (Level 1's brick below)
      { u: [SOUTH_L2.u[0], SOUTH_L2.storefrontEast], y: [SOUTH_L1_OPEN.y[1], SOUTH_L2.storefront.y0], keep: true },
      // and below that, Level 1's brick
      { u: [SOUTH_L2.u[0], SOUTH_L2.storefrontEast], y: [SOUTH_L2.y[0], SOUTH_L1_OPEN.y[1]] },
    ],
  },
  {
    // A402 Level 1 under the open bays (SOUTH_L1_OPEN): 3D tan brick around
    // W17 and the overhead door (windows of this facade) and the storefront
    // door, on the Level 2 brick's courses
    name: "south, Level 1 under the open bays",
    wall: "S",
    u: SOUTH_L1_OPEN.u,
    y: SOUTH_L1_OPEN.y,
    seed: 97,
    infill: [],
    courseOrigin: { u: -43.1 + 1, y: SOUTH_CMU_TOP.middle },
    openings: [
      { u: SOUTH_L1_OPEN.pier, y: SOUTH_L1_OPEN.y },
      { u: SOUTH_L1_OPEN.door.u, y: SOUTH_L1_OPEN.door.y },
      // bay B above the band's bottom: the Level 2 brick
      { u: [SOUTH_L2.storefrontEast, SOUTH_L1_OPEN.u[1]], y: [SOUTH_L2.y[0], SOUTH_L1_OPEN.y[1]] },
    ],
  },
  {
    // A402 grid G to the next column east: the CMU under the brick, behind
    // the ring platform too (its 3D column stands in front)
    name: "south, grid G east, CMU",
    wall: "S",
    u: [-43.1 + 1, -25.4 - 1],
    y: [SOUTH_CMU_TOP.bottom, SOUTH_CMU_TOP.middle],
    seed: 73,
    infill: [],
    unit: "cmu",
  },
  {
    // inside the entry vestibule: over the inner storefront, up to the
    // vestibule roof where the brick above starts (Collin 2026-11-27)
    name: "east, inside the entry vestibule, over the inner storefront",
    wall: "E",
    u: ENTRY_INNER.x,
    y: [ENTRY_INNER.head, ENTRY_VESTIBULE.roof.high],
    seed: 59,
    infill: [],
  },
  {
    // above the gray band to the 177' roof, grid 4 to the tower; over the
    // grid-4 column too, which stops under the South Deck's roof edge
    // (Collin 2026-11-27)
    name: "east, grid 4 to the tower, above the gray band",
    wall: "E",
    u: [GX.g4 - 0.9, TOWER.x0], // grid-4 column's west face to the tower
    y: [EAST_GRAY_BAND.y[1], H.auger],
    seed: 41,
    infill: [],
  },
];

// Drawn windows to take out of a drawing (sheet coordinates: u along the
// sheet, as the windows' u; y in ft above Level 1)
// `fill`: paint the area this color instead of clearing it (full drawings
// only, not the windows-only tower / precast cuts)
export type DrawingErase = {
  name: string;
  sheet: "east" | "west" | "south" | "north";
  u: [number, number];
  y: [number, number];
  fill?: string;
  // repaint the drawn glazing there with the wall beside it (as under the 3D
  // windows) instead of clearing or filling flat
  repaint?: boolean;
};
export const DRAWING_ERASES: DrawingErase[] = [
  // the drawn doors 350 and ST4-3B and the window between, on the New Precast
  // Structure's north face: 3D now (NORTH_PRECAST_DOORS; Collin
  // 2026-11-30). In the sheet's own z (the 3D ones sit 0.4 west of it).
  { name: "north precast, door 350 and window", sheet: "north", u: [-55.2, -46.3], y: [H.l3, 35.7] },
  { name: "north precast, door ST4-3B", sheet: "north", u: [-60.95, -57.2], y: [H.l3, 35.7] },
  // the wing's west wall, now 3D brick and CMU to the parapet cap
  // (WING_WEST_BRICK; Collin 2026-11-29)
  { name: "wing west wall", sheet: "west", u: [GX.g9, GX.g13], y: [GRADE, WING_ROOF.cap] },
  // and its north wall (WING_NORTH_BRICK)
  { name: "wing north wall", sheet: "north", u: [WING_WEST.z13, WING_EAST.z13], y: [GRADE, WING_ROOF.cap] },
  // and its east wall (WING_EAST_BRICK)
  { name: "wing east wall", sheet: "east", u: [GX.g10, GX.g13], y: [GRADE, WING_ROOF.cap] },
  // the strip window the south sheet draws above the entry vestibule's roof,
  // where it lands on the stair tower's south side: not there (Collin 2026-11-27)
  { name: "tower south, above the vestibule roof", sheet: "south", u: [GZ.B + 0.05, 0.4], y: [9.5, 12.5] },
  // and the sidelite it draws there below the roof: doesn't exist (Collin 2026-11-27)
  { name: "tower south, inside the vestibule", sheet: "south", u: [GZ.B + 0.05, -2.5], y: [GRADE, 9.5] },
  // the vestibule drawn on the building's wall behind it: now the 3D inner
  // storefront (ENTRY_INNER)
  { name: "east, inner storefront", sheet: "east", u: ENTRY_INNER.x, y: [GRADE, ENTRY_INNER.head] },
  // the corner line both sheets draw down the stair tower's west edge, where it
  // meets the building: it showed as a black line beside the 3D brick
  // (Collin 2026-11-27); only siding there, no windows
  { name: "tower north, corner line at the building", sheet: "north", u: [GZ.B + 0.05, GZ.B + 0.55], y: [GRADE, TOWER.eave] },
  { name: "tower south, corner line at the building", sheet: "south", u: [GZ.B + 0.05, GZ.B + 0.55], y: [GRADE, TOWER.eave] },
  // the stair tower's corner line drawn across the end of the gray band:
  // painted the band's gray (Collin 2026-11-27)
  { name: "gray band, tower corner line", sheet: "east", u: [68.8, TOWER.x0 + 0.05], y: EAST_GRAY_BAND.y, fill: "rgb(190,189,184)" },
  // the Level 6 South Deck's parapet, now 3D brick (DECK_PARAPET)
  { name: "deck parapet, east face", sheet: "east", u: [GX.g2 - 0.2, SOUTH_DECK.x[1]], y: [SOUTH_DECK_EDGE.y[1], DECK_CURB_TOP] },
  { name: "deck parapet, south face", sheet: "south", u: [SOUTH_DECK.z[0], GZ.B + 0.2], y: [SOUTH_DECK_EDGE.y[1], DECK_CURB_TOP] },
  // grid B between grids 9 and 10, now 3D brick to the parapet cap
  // (WING_GRID_B_BRICK; Collin 2026-11-30)
  { name: "wing grid B, grids 9-10", sheet: "east", u: [118.5, GX.g10], y: [GRADE, WING_ROOF.guardTop] },
  // the west concrete band, now 3D (WEST_CONCRETE)
  {
    name: "west concrete band",
    sheet: "west",
    u: [WEST_CONCRETE.bays[0][0], WEST_CONCRETE.bays[2][1]],
    y: WEST_CONCRETE.y,
  },
];
