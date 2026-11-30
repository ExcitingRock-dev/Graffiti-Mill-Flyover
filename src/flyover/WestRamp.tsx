import { useMemo } from "react";
import * as THREE from "three";
import { concreteBumpTexture, concreteTexture } from "./concrete";
import { C, Solid } from "./Massing";
import { TubeGuard } from "./TubeGuard";
import { DRAWING_PROUD } from "./windowGeometry";
import { EAST_DECK_STEPS, FINISH_GRADE, GX, GZ, SW_DECK_STEPS, WEST_RAMP, WEST_RAMP_RAIL, WING_WEST, wingWestZ } from "./plan";

// The poured concrete ramp along the wing's west wall (WEST_RAMP, 1/A100):
// a solid slab on the parking lot, its top level at 100'-0" from Stair 4 to
// xTop, then sloping down to the lot at xFoot. Its inner edge runs into the
// wall line (behind the drawings); its outer edge stands 6'-0" out.
type V = [number, number, number];
const R = WEST_RAMP;
const DIR_X = (GX.g13 - GX.g9) / Math.hypot(GX.g13 - GX.g9, WING_WEST.z13 - WING_WEST.z9);
const topAt = (x: number) =>
  x <= R.xTop ? R.top : R.top + ((x - R.xTop) / (R.xFoot - R.xTop)) * (FINISH_GRADE - R.top);
// past grid 9 the wall is Stair 4's, straight on GZ.K (= WING_WEST.z9)
const innerZ = (x: number) => (x <= GX.g9 ? WING_WEST.z9 : wingWestZ(x));
const outerZ = (x: number) => wingWestZ(x) - R.width / DIR_X;

export const WestRamp: React.FC = () => {
  const { geo, map, bump } = useMemo(() => {
    const pos: number[] = [];
    const uv: number[] = [];
    // a quad as two triangles, wound so its normal points along `want`;
    // uvOf maps a corner to its texture coordinates (feet)
    const quad = (q: [V, V, V, V], want: V, uvOf: (p: V) => [number, number]) => {
      const a = new THREE.Vector3(...q[0]);
      const n = new THREE.Vector3()
        .subVectors(new THREE.Vector3(...q[1]), a)
        .cross(new THREE.Vector3().subVectors(new THREE.Vector3(...q[2]), a));
      const order = n.dot(new THREE.Vector3(...want)) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const i of order) {
        pos.push(...q[i]);
        uv.push(...uvOf(q[i]));
      }
    };
    const xs = [R.xLandingEnd, GX.g9, R.xTop, R.xFoot];
    const B = FINISH_GRADE;
    for (let i = 0; i < xs.length - 1; i++) {
      const [x0, x1] = [xs[i], xs[i + 1]];
      // top
      quad(
        [
          [x0, topAt(x0), innerZ(x0)],
          [x0, topAt(x0), outerZ(x0)],
          [x1, topAt(x1), outerZ(x1)],
          [x1, topAt(x1), innerZ(x1)],
        ],
        [0, 1, 0],
        (p) => [p[0], p[2]],
      );
      // outer side, down to the lot
      if (topAt(x0) > B + 1e-4 || topAt(x1) > B + 1e-4)
        quad(
          [
            [x0, B, outerZ(x0)],
            [x0, topAt(x0), outerZ(x0)],
            [x1, topAt(x1), outerZ(x1)],
            [x1, B, outerZ(x1)],
          ],
          [0, 0, -1],
          (p) => [p[0], p[1]],
        );
    }
    // the landing's north end
    const x = R.xLandingEnd;
    quad(
      [
        [x, B, innerZ(x)],
        [x, topAt(x), innerZ(x)],
        [x, topAt(x), outerZ(x)],
        [x, B, outerZ(x)],
      ],
      [-1, 0, 0],
      (p) => [p[2], p[1]],
    );
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return { geo: g, map: concreteTexture("ramp"), bump: concreteBumpTexture("ramp") };
  }, []);
  return (
    <group>
      <mesh geometry={geo}>
        <meshLambertMaterial map={map} bumpMap={bump} bumpScale={1.5} />
      </mesh>
      <RampRail />
      {/* off the south deck: down +x, the guard on its z[0] side */}
      <DeckSteps
        spec={SW_DECK_STEPS}
        width={SW_DECK_STEPS.z[1] - SW_DECK_STEPS.z[0]}
        corner={0}
        position={[SW_DECK_STEPS.x0, 0, SW_DECK_STEPS.z[0]]}
        rotY={0}
      />
      {/* off the east deck: down +z, the guard on its north (x[1]) side */}
      <DeckSteps
        spec={EAST_DECK_STEPS}
        width={EAST_DECK_STEPS.x[1] - EAST_DECK_STEPS.x[0]}
        corner={1}
        position={[EAST_DECK_STEPS.x[1], 0, EAST_DECK_STEPS.z0]}
        rotY={-Math.PI / 2}
      />
    </group>
  );
};

// a round pipe from a to b
const Pipe: React.FC<{ a: V; b: V; d: number }> = ({ a, b, d }) => {
  const { pos, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const len = dir.length();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return { pos: va.add(vb).multiplyScalar(0.5), quat, len };
  }, [a, b]);
  return (
    <mesh position={pos} quaternion={quat}>
      <cylinderGeometry args={[d / 2, d / 2, len, 12]} />
      <meshLambertMaterial color={C.rail} />
    </mesh>
  );
};

// WEST_RAMP_RAIL: up the outer edge, then in to Stair 4's wall at xTurn
const RR = WEST_RAMP_RAIL;
const RampRail: React.FC = () => {
  const parts = useMemo(() => {
    const edgeZ = (x: number) => outerZ(x) + RR.inset;
    const wallZ = GZ.K - DRAWING_PROUD; // Stair 4's drawn face
    // plan path: along the edge (with a point where the slope meets the
    // landing, so the rail bends there), then the turn in to the wall
    const path: [number, number][] = [
      [RR.xStart, edgeZ(RR.xStart)],
      [R.xTop, edgeZ(R.xTop)],
      [RR.xTurn, edgeZ(RR.xTurn)],
      [RR.xTurn, wallZ],
    ];
    const at = (p: [number, number], dy: number): V => [p[0], topAt(p[0]) + dy, p[1]];
    const rails: [V, V][] = [];
    const posts: [V, V][] = [];
    for (let i = 0; i < path.length - 1; i++) {
      const p = path[i], q = path[i + 1];
      for (const dy of [RR.h, RR.mid]) rails.push([at(p, dy), at(q, dy)]);
      // posts along the segment, the last one stopping short of the wall
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const n = Math.max(1, Math.round(L / RR.postEvery));
      const last = i === path.length - 2;
      for (let k = 0; k <= n; k++) {
        if (k === n && !last) continue; // the next segment's first post
        const t = last && k === n ? (L - 0.5) / L : k / n;
        const pt: [number, number] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        posts.push([at(pt, 0), at(pt, RR.h)]);
      }
    }
    return { rails, posts };
  }, []);
  return (
    <group>
      {parts.rails.map(([a, b], i) => (
        <Pipe key={'r' + i} a={a} b={b} d={RR.pipe} />
      ))}
      {parts.posts.map(([a, b], i) => (
        <Pipe key={'p' + i} a={a} b={b} d={RR.pipe} />
      ))}
    </group>
  );
};

// SW_DECK_STEPS / EAST_DECK_STEPS: concrete steps off the L1 deck, and their
// handrail. Built in a local frame: down +x from the top nosing at x 0, across
// z 0 to width, the guard on z 0; the group places and turns it.
type StepSpec = { risers: number; tread: number; rail: { ext: number; landPost: number } };
const DeckSteps: React.FC<{
  spec: StepSpec;
  width: number;
  corner: 0 | 1; // the side (z 0 or width) where the deck's corner stands above the top tread
  position: V;
  rotY: number;
}> = ({ spec, width, corner, position, rotY }) => {
  const DS = { ...spec, x0: 0, z: [0, width] as [number, number] };
  const r = -FINISH_GRADE / DS.risers;
  // one solid stepped block (its side profile extruded across the width),
  // so no seams show between the treads (Collin 2026-11-29)
  const stepsGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(DS.x0, FINISH_GRADE);
    for (let i = 0; i < DS.risers - 1; i++) {
      s.lineTo(DS.x0 + i * DS.tread, -(i + 1) * r);
      s.lineTo(DS.x0 + (i + 1) * DS.tread, -(i + 1) * r);
    }
    s.lineTo(DS.x0 + (DS.risers - 1) * DS.tread, FINISH_GRADE);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: DS.z[1] - DS.z[0], bevelEnabled: false });
  }, [r, DS.risers, DS.tread, width]);
  // the steps' back edges against the deck's face (a flush seam)
  const backSeam = (a: THREE.Vector3, b: THREE.Vector3) =>
    Math.abs(a.x - DS.x0) < 1e-3 && Math.abs(b.x - DS.x0) < 1e-3 && Math.abs(a.y - b.y) > 1e-3;
  const z = DS.z[0]; // on the deck edge's line, like the deck guard
  const xBot = DS.x0 + (DS.risers - 1) * DS.tread; // the bottom riser
  const yBot = -(DS.risers - 1) * r; // the bottom tread
  // the guard over the nosing line from the deck's corner post (the deck
  // guard's) down past the bottom riser to a post 3" off its toe, then level
  // on to the end post (Collin 2026-11-29)
  const xLand = xBot + DS.rail.landPost;
  const yLand = yBot - (DS.rail.landPost * r) / DS.tread;
  const base: V[] = [
    [DS.x0, 0, z],
    [xLand, yLand, z],
    [xBot + DS.rail.ext, yLand, z],
  ];
  const zc = DS.z[corner];
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <Solid geometry={stepsGeo} color={C.deck} position={[0, 0, DS.z[0]]} omitEdge={backSeam} />
      {/* the deck's real corner, above the top tread (the seam below is left out) */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[new Float32Array([DS.x0, -r, zc, DS.x0, 0, zc]), 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={C.line} />
      </lineSegments>
      <TubeGuard base={base} posts={[1, 2]} postFoot={[yLand - FINISH_GRADE, yLand - FINISH_GRADE]} />
    </group>
  );
};
