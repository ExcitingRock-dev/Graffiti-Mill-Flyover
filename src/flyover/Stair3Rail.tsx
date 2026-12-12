import { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GRID9_L2, H, MAIN_L1, ST13, STAIR3_RAIL as R, TUBE_GUARD as G, type MainFlight } from "./plan";
import { Tube, TubeGuard, type V3 } from "./TubeGuard";

// Stairwell 3's gray railing (STAIR3_RAIL): the stair guard up the ST1-3
// stair's two flights, the Level 2 platform's guard round its opening, each
// post surface mounted (base plate, anchors, weld), and the wall handrail on
// the masonry beside the second flight.

const UP = MAIN_L1.stairs.find((f) => f.to === ST13.turn)!; // up east to the landing
const BACK = MAIN_L1.stairs.find((f) => f.from === ST13.turn)!; // and back west to Level 2

// a flight's steps as MainInterior's Flight lays them: tread i (from the
// foot) spans [from + run*i, from + run*(i+1)] along x, its top y0 + rise*(i+1)
const steps = (f: MainFlight) => {
  const n = Math.max(1, Math.round(Math.abs(f.y[1] - f.y[0]) / MAIN_L1.riser));
  const rise = (f.y[1] - f.y[0]) / n;
  const run = (f.to - f.from) / n;
  return {
    n,
    rise,
    run,
    // the nosing line's height over x (through every tread's front edge)
    lineY: (x: number) => f.y[0] + rise * (1 + (x - f.from) / run),
    // mid-tread, and the tread's top there
    mid: (i: number) => f.from + run * (i + 0.5),
    top: (i: number) => f.y[0] + rise * (i + 1),
    // the top tread's front edge (the last riser)
    topNosing: f.from + run * (n - 1),
  };
};

type Post = { at: V3; foot: number; dir: [number, number] };
type Run = { base: V3[]; posts: number[]; postFoot: number[] };

const build = () => {
  const a = steps(UP);
  const b = steps(BACK);
  // the flights share their inside edge; each guard stands inset onto its own flight
  const edge = UP.side.find((z) => BACK.side.includes(z))!;
  const zA = edge + Math.sign(UP.side[0] + UP.side[1] - 2 * edge) * R.inset;
  const zB = edge + Math.sign(BACK.side[0] + BACK.side[1] - 2 * edge) * R.inset;
  // the turn: where the second flight's nosing line meets the landing
  const xT = BACK.from - b.run;

  // ---- the stair guard, one polyline in walking order
  const pts: { p: V3; foot?: number }[] = [];
  for (const i of R.postTreads.up) pts.push({ p: [a.mid(i), a.lineY(a.mid(i)), zA], foot: a.lineY(a.mid(i)) - a.top(i) });
  pts.push({ p: [a.topNosing, UP.y[1], zA] }); // onto the landing
  pts.push({ p: [xT, UP.y[1], zA], foot: 0 }, { p: [xT, BACK.y[0], zB], foot: 0 }); // round the turn
  for (const i of R.postTreads.back) pts.push({ p: [b.mid(i), b.lineY(b.mid(i)), zB], foot: b.lineY(b.mid(i)) - b.top(i) });
  pts.push({ p: [b.topNosing, BACK.y[1], zB] }); // onto Level 2
  pts.push({ p: [b.topNosing + Math.sign(b.run) * R.topExt, BACK.y[1], zB], foot: 0 });
  const stair: Run = { base: pts.map((q) => q.p), posts: [], postFoot: [] };
  pts.forEach((q, i) => {
    if (q.foot === undefined) return;
    stair.posts.push(i);
    stair.postFoot.push(q.foot);
  });

  // ---- the Level 2 platform's guard round its edge over the flights
  const P = GRID9_L2.platform;
  const top = H.l2 + P.h;
  const [along, across] = P.guard as unknown as [{ x: [number, number]; z: number }, { x: number; z: [number, number] }];
  const pz = along.z + R.inset; // onto the platform (it lies south and east of the edge)
  const px = across.x + R.inset;
  // its north end a post's width off the masonry (the Level 2 wall's face)
  const zEnd = -13.7 + G.wallGap + G.d / 2;
  const x0 = along.x[0] + R.inset;
  const plat: Run = {
    base: [
      [x0, top, pz],
      [(x0 + px) / 2, top, pz],
      [px, top, pz],
      [px, top, zEnd],
    ],
    posts: [0, 1, 2, 3],
    postFoot: [0, 0, 0, 0],
  };

  // each post's foot, and the run's direction there (the plate squares to it)
  const posts: Post[] = [stair, plat].flatMap((r) =>
    r.posts.map((i, k) => {
      const p = r.base[i];
      const q = r.base[i + 1] ?? r.base[i - 1];
      const d = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1;
      return { at: [p[0], p[1] - r.postFoot[k], p[2]] as V3, foot: r.postFoot[k], dir: [(q[0] - p[0]) / d, (q[2] - p[2]) / d] as [number, number] };
    }),
  );

  // ---- the wall handrail along the second flight, on the masonry
  const W = R.wall;
  const wallZ = BACK.side.find((z) => z !== edge)!; // the flight's wall side
  const out = Math.sign(edge - wallZ); // off the wall, into the stair
  const zr = wallZ + out * (W.clear + W.d / 2);
  const xBot = BACK.from - b.run; // one tread on past the bottom riser, on the slope
  const xTop = b.topNosing; // the top riser, then level 12" on
  const xEnd = xTop + Math.sign(b.run) * R.topExt;
  const yBot = b.lineY(xBot) + W.h;
  const yTop = BACK.y[1] + W.h;
  // returned into the wall at both ends (the Level 2 wall's face 1.2" farther back)
  const wallZ2 = -13.7;
  const hand: V3[] = [
    [xBot, yBot, wallZ],
    [xBot, yBot, zr],
    [xTop, yTop, zr],
    [xEnd, yTop, zr],
    [xEnd, yTop, wallZ2],
  ];
  // brackets: evenly along the slope, none at the ends' returns
  const slope = Math.abs(xTop - xBot);
  const nb = Math.max(2, Math.ceil(slope / W.bracketEvery) + 1);
  const brackets = Array.from({ length: nb }, (_, k) => {
    const x = xBot + (xTop - xBot) * (0.08 + (0.84 * k) / (nb - 1));
    const y = b.lineY(x) + W.h;
    // on the Level 2 wall once the flange clears the slab
    return { x, y, wz: y - W.drop - W.flange / 2 > H.l2 ? wallZ2 : wallZ };
  });
  return { stair, plat, posts, hand, brackets, zr, out };
};

// the surface mounts' steel, merged into one mesh: a base plate under each
// post, four anchor bolts (washer, hex nut, the rod's end) and the post's
// fillet weld
const mountsGeometry = (posts: Post[]) => {
  const B = R.bolt;
  const parts: THREE.BufferGeometry[] = [];
  for (const { at, dir } of posts) {
    const ang = Math.atan2(-dir[1], dir[0]);
    const y0 = at[1] + 0.002; // a hair off the concrete
    const place = (g: THREE.BufferGeometry, x: number, y: number, z: number) =>
      parts.push(g.translate(x, y, z).rotateY(ang).translate(at[0], 0, at[2]));
    place(new THREE.BoxGeometry(R.plate.w, R.plate.t, R.plate.w), 0, y0 + R.plate.t / 2, 0);
    const yp = y0 + R.plate.t;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const [bx, bz] = [sx * B.at, sz * B.at];
        place(new THREE.CylinderGeometry(B.washer / 2, B.washer / 2, B.washerT, 16), bx, yp + B.washerT / 2, bz);
        // hex: six sides, its corners on a circle 1/cos30 past the flats
        place(new THREE.CylinderGeometry(B.nut / 2 / Math.cos(Math.PI / 6), B.nut / 2 / Math.cos(Math.PI / 6), B.nutH, 6), bx, yp + B.washerT + B.nutH / 2, bz);
        place(new THREE.CylinderGeometry(B.d / 2, B.d / 2, B.stick, 10), bx, yp + B.washerT + B.nutH + B.stick / 2, bz);
      }
    // the weld bead, a ring round the post where it meets the plate
    place(new THREE.TorusGeometry(G.d / 2 + R.weld * 0.35, R.weld / 2, 6, 20).rotateX(Math.PI / 2), 0, yp + R.weld * 0.35, 0);
  }
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
};

// the wall handrail's brackets: a round flange screwed to the wall, an arm out
// from it under the rail, and a saddle up into the rail
const bracketsGeometry = (brackets: { x: number; y: number; wz: number }[], zr: number, out: number) => {
  const W = R.wall;
  const parts: THREE.BufferGeometry[] = [];
  for (const { x, y, wz } of brackets) {
    const ya = y - W.drop;
    // the flange, its face against the wall
    parts.push(new THREE.CylinderGeometry(W.flange / 2, W.flange / 2, W.flangeT, 20).rotateX(Math.PI / 2).translate(x, ya, wz + (out * W.flangeT) / 2));
    // three screw heads on it
    for (let k = 0; k < 3; k++) {
      const t = (k * 2 * Math.PI) / 3 + Math.PI / 2;
      const r = W.flange * 0.32;
      parts.push(new THREE.SphereGeometry(0.18 / 12, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX((out * Math.PI) / 2).translate(x + Math.cos(t) * r, ya + Math.sin(t) * r, wz + out * W.flangeT));
    }
    // the arm out to under the rail, and the saddle up to it
    const zMid = (wz + zr) / 2;
    parts.push(new THREE.CylinderGeometry(W.arm / 2, W.arm / 2, Math.abs(zr - wz), 10).rotateX(Math.PI / 2).translate(x, ya, zMid));
    parts.push(new THREE.SphereGeometry(W.arm / 2, 10, 6).translate(x, ya, zr));
    parts.push(new THREE.CylinderGeometry(W.arm / 2, W.arm / 2, W.drop - W.d / 2 + 0.01, 10).translate(x, ya + (W.drop - W.d / 2) / 2, zr));
    // the cupped saddle under the rail
    parts.push(new THREE.BoxGeometry(W.d * 0.9, 0.06 / 12 + 0.02, W.d * 0.7).translate(x, y - W.d / 2 + 0.005, zr));
  }
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
};

export const Stair3Rail: React.FC = () => {
  const { stair, plat, posts, hand, brackets, zr, out } = useMemo(build, []);
  const mounts = useMemo(() => mountsGeometry(posts), [posts]);
  const brk = useMemo(() => bracketsGeometry(brackets, zr, out), [brackets, zr, out]);
  const W = R.wall;
  return (
    <group name="Stair3Rail">
      <TubeGuard {...stair} color={R.color} />
      <TubeGuard {...plat} color={R.color} />
      <mesh geometry={mounts}>
        <meshLambertMaterial color={R.color} />
      </mesh>
      {/* the wall handrail: straight lengths, bent round at each turn */}
      {hand.slice(1).map((p, i) => (
        <Tube key={"h" + i} a={hand[i]} b={p} d={W.d} color={R.color} />
      ))}
      {hand.slice(1, -1).map((p, i) => (
        <mesh key={"k" + i} position={p}>
          <sphereGeometry args={[W.d / 2, 12, 8]} />
          <meshLambertMaterial color={R.color} />
        </mesh>
      ))}
      {/* the returns' wall flanges */}
      {[hand[0], hand[hand.length - 1]].map((p, i) => (
        <mesh key={"f" + i} position={[p[0], p[1], p[2] + (out * W.flangeT) / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[W.flange / 2, W.flange / 2, W.flangeT, 20]} />
          <meshLambertMaterial color={R.color} />
        </mesh>
      ))}
      <mesh geometry={brk}>
        <meshLambertMaterial color={R.color} />
      </mesh>
    </group>
  );
};
