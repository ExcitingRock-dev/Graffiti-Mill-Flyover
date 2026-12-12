// Stair 1 inside the tower (TOWER_STAIR; Collin 2026-12-05): a square steel
// stair around an open well. Each side has a run of steel treads between two
// C-channel stringers; the corners are landings. Guards are a top rail over a
// see-through panel on the well side; up to Level 2 they are gray steel tube
// railings instead (STAIR1_RAIL).
import { useMemo } from "react";
import { STAIR1_RAIL, STEEL_STAIR, TOWER_STAIR as S, TUBE_GUARD } from "./plan";
import { TubeGuard } from "./TubeGuard";

type R2 = [number, number];
type Corner = "SW" | "SE" | "NE" | "NW";
const RING: Corner[] = ["SW", "SE", "NE", "NW"];
const [X0, X1] = S.x;
const [Z0, Z1] = S.z;
const [wx0, wx1] = S.well.x;
const [wz0, wz1] = S.well.z;
const SQUARE: Record<Corner, { x: R2; z: R2 }> = {
  SW: { x: [X0, wx0], z: [Z0, wz0] },
  SE: { x: [X0, wx0], z: [wz1, Z1] },
  NE: { x: [wx1, X1], z: [wz1, Z1] },
  NW: { x: [wx1, X1], z: [Z0, wz0] },
};
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

type Box = { x: R2; y: R2; z: R2 };
// a straight run between two corners, climbing along `axis`
type Run = {
  axis: "x" | "z";
  across: R2; // its width, on the other axis
  wellSide: number; // the across edge next to the well
  start: number; // the first riser, at the corner it leaves
  dir: 1 | -1;
  n: number;
  y0: number;
  r: number;
};

const runBetween = (a: Corner, b: Corner, n: number, y0: number, r: number): Run => {
  const A = SQUARE[a];
  const B = SQUARE[b];
  if (near(A.x[0], B.x[0])) {
    const up = B.z[0] > A.z[0];
    return { axis: "z", across: A.x, wellSide: near(A.x[0], X0) ? wx0 : wx1, start: up ? A.z[1] : A.z[0], dir: up ? 1 : -1, n, y0, r };
  }
  const up = B.x[0] > A.x[0];
  return { axis: "x", across: A.z, wellSide: near(A.z[0], Z0) ? wz0 : wz1, start: up ? A.x[1] : A.x[0], dir: up ? 1 : -1, n, y0, r };
};

// a box from along / across ranges on a run's axis
const boxOn = (axis: "x" | "z", along: R2, across: R2, y: R2): Box => {
  const a: R2 = [Math.min(...along), Math.max(...along)];
  return axis === "x" ? { x: a, y, z: across } : { x: across, y, z: a };
};

const t = S.tread;
const PLATE = STEEL_STAIR.tread.t;

// everything the stair is made of, as plain boxes plus sloped members
const build = () => {
  const treads: Box[] = [];
  const landings: Box[] = [];
  const sloped: { runs: Run[] } = { runs: [] };
  const flatGuards: { y: number; from: R2; to: R2 }[] = [...S.guards];
  for (const st of S.stories) {
    const total = st.runs.reduce((s, n) => s + n, 0);
    const r = (st.y[1] - st.y[0]) / total;
    let i = RING.indexOf(st.start);
    let y = st.y[0];
    for (const n of st.runs) {
      const j = (i + st.dir + 4) % 4;
      const run = runBetween(RING[i], RING[j], n, y, r);
      sloped.runs.push(run);
      for (let k = 0; k < n - 1; k++) {
        const a = run.start + run.dir * k * t;
        const top = y + (k + 1) * r;
        treads.push(boxOn(run.axis, [a, a + run.dir * t], run.across, [top - PLATE, top]));
      }
      // the landing it arrives on: the far corner plus what is left of the
      // side past the last riser
      y += n * r;
      const last = run.start + run.dir * (n - 1) * t;
      const B = SQUARE[RING[j]];
      const far = run.axis === "x" ? (run.dir > 0 ? B.x[1] : B.x[0]) : run.dir > 0 ? B.z[1] : B.z[0];
      landings.push(boxOn(run.axis, [last, far], run.across, [y - S.depth, y]));
      // guard on the well side of the landing's leftover strip
      const wellEnd = run.axis === "x" ? (run.dir > 0 ? wx1 : wx0) : run.dir > 0 ? wz1 : wz0;
      if (run.dir * (wellEnd - last) > 0.05) {
        const p = (u: number): R2 => (run.axis === "x" ? [u, run.wellSide] : [run.wellSide, u]);
        flatGuards.push({ y, from: p(last), to: p(wellEnd) });
      }
      i = j;
    }
  }
  for (const f of S.floors) landings.push({ x: f.x, y: [f.y - S.depth, f.y], z: f.z });
  return { treads, landings, runs: sloped.runs, flatGuards };
};

const Block: React.FC<{ b: Box; color: string }> = ({ b, color }) => (
  <mesh position={[(b.x[0] + b.x[1]) / 2, (b.y[0] + b.y[1]) / 2, (b.z[0] + b.z[1]) / 2]}>
    <boxGeometry args={[b.x[1] - b.x[0], b.y[1] - b.y[0], b.z[1] - b.z[0]]} />
    <meshLambertMaterial color={color} />
  </mesh>
);

// a straight member from p to q (centerline), `h` deep (vertical-ish) and `w`
// wide; its cross-section stays square to the run's vertical plane
const Member: React.FC<{ p: [number, number, number]; q: [number, number, number]; h: number; w: number; color: string; opacity?: number }> = ({
  p,
  q,
  h,
  w,
  color,
  opacity,
}) => {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const dz = q[2] - p[2];
  const alongX = Math.abs(dx) > Math.abs(dz);
  const len = Math.hypot(dx, dy, dz);
  const pos: [number, number, number] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  // along x: box length on local x, turned about z. Along z: length on local
  // z, turned about x (local +z goes to (0, -sin, cos))
  const rot: [number, number, number] = alongX ? [0, 0, Math.atan2(dy, dx)] : [Math.atan2(-dy, dz), 0, 0];
  const args: [number, number, number] = alongX ? [len, h, w] : [w, h, len];
  return (
    <mesh position={pos} rotation={rot}>
      <boxGeometry args={args} />
      <meshLambertMaterial color={color} transparent={opacity !== undefined} opacity={opacity ?? 1} depthWrite={opacity === undefined} />
    </mesh>
  );
};

const GUARD_H = TUBE_GUARD.h;
const RAIL = TUBE_GUARD.d;
const PANEL = { opacity: 0.35, color: "#6d6b67" };

// a guard from a to b, its bottom edge on the walking line (y at each end)
const Guard: React.FC<{ a: [number, number, number]; b: [number, number, number] }> = ({ a, b }) => {
  const up = (p: [number, number, number], d: number): [number, number, number] => [p[0], p[1] + d, p[2]];
  return (
    <group>
      <Member p={up(a, GUARD_H - RAIL / 2)} q={up(b, GUARD_H - RAIL / 2)} h={RAIL} w={RAIL} color={TUBE_GUARD.color} />
      <Member p={up(a, (GUARD_H - RAIL) / 2)} q={up(b, (GUARD_H - RAIL) / 2)} h={GUARD_H - RAIL} w={0.03} color={PANEL.color} opacity={PANEL.opacity} />
    </group>
  );
};

// up to Level 2 (both ends at or under STAIR1_RAIL.upTo) the guards are the
// gray steel tube railing; above, the rail-and-panel guard
type P3 = [number, number, number];
const isGray = (a: P3, b: P3) => Math.max(a[1], b[1]) <= STAIR1_RAIL.upTo + 1e-6;
const StairGuard: React.FC<{ a: P3; b: P3 }> = ({ a, b }) => (isGray(a, b) ? null : <Guard a={a} b={b} />);

// the gray railing's pieces joined up (Collin 2026-12-09: one post at each
// corner): pieces meeting end to end become one polyline (its rails mitered);
// where railings still meet at a corner (a landing's level rail and the next
// run's sloped one, a riser apart), the higher one keeps the post, run down to
// the lower one's walking line, and the lower one's rails die into it
type GrayRun = { base: P3[]; posts: number[]; postFoot: number[]; joinStart?: "post"; joinEnd?: "post" };
const grayRailings = (segs: [P3, P3][]): GrayRun[] => {
  const same = (p: P3, q: P3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-3;
  const left = segs.slice();
  const lines: P3[][] = [];
  while (left.length) {
    const line = [...left.shift()!];
    for (let grew = true; grew; ) {
      grew = false;
      for (let k = 0; k < left.length; k++) {
        const [a, b] = left[k];
        const end = line[line.length - 1], start = line[0];
        if (same(a, end)) line.push(b);
        else if (same(b, end)) line.push(a);
        else if (same(b, start)) line.unshift(a);
        else if (same(a, start)) line.unshift(b);
        else continue;
        left.splice(k, 1);
        grew = true;
        break;
      }
    }
    lines.push(line);
  }
  // every vertex is a post, unless another railing's post stands at the
  // same spot in plan (within 4") and higher, by no more than about a riser
  const all = lines.flatMap((l, li) => l.map((p, vi) => ({ p, li, vi })));
  const near = (p: P3, q: P3) => Math.hypot(p[0] - q[0], p[2] - q[2]) < 0.35 && Math.abs(p[1] - q[1]) < 1;
  return lines.map((base, li) => {
    const r: GrayRun = { base, posts: [], postFoot: [] };
    base.forEach((p, vi) => {
      const group = all.filter((o) => near(o.p, p));
      const owner = group.reduce((m, o) => (o.p[1] > m.p[1] + 1e-6 || (Math.abs(o.p[1] - m.p[1]) < 1e-6 && o.li < m.li) ? o : m));
      if (owner.li === li && owner.vi === vi) {
        r.posts.push(vi);
        r.postFoot.push(p[1] - Math.min(...group.map((o) => o.p[1])));
      } else if (vi === 0) r.joinStart = "post";
      else if (vi === base.length - 1) r.joinEnd = "post";
    });
    return r;
  });
};

export const TowerStair: React.FC = () => {
  const { treads, landings, runs, flatGuards } = useMemo(build, []);
  const C = STEEL_STAIR.color;
  const gray = useMemo(() => {
    const segs: [P3, P3][] = [];
    for (const run of runs) {
      const at = (u: number, y: number): P3 => (run.axis === "x" ? [u, y, run.wellSide] : [run.wellSide, y, u]);
      const a = at(run.start, run.y0 + run.r);
      const b = at(run.start + run.dir * (run.n - 1) * t, run.y0 + run.n * run.r);
      if (isGray(a, b)) segs.push([a, b]);
    }
    for (const g of flatGuards) {
      const a: P3 = [g.from[0], g.y, g.from[1]], b: P3 = [g.to[0], g.y, g.to[1]];
      if (isGray(a, b)) segs.push([a, b]);
    }
    return grayRailings(segs);
  }, [runs, flatGuards]);
  return (
    <group>
      {treads.map((b, i) => (
        <Block key={"t" + i} b={b} color={C} />
      ))}
      {landings.map((b, i) => (
        <Block key={"l" + i} b={b} color={C} />
      ))}
      {runs.map((run, i) => {
        // nosing line: the first riser's top to the arrival landing
        const a = run.start;
        const b = run.start + run.dir * (run.n - 1) * t;
        const ya = run.y0 + run.r;
        const yb = run.y0 + run.n * run.r;
        const at = (u: number, y: number, c: number): [number, number, number] => (run.axis === "x" ? [u, y, c] : [c, y, u]);
        const ch = STEEL_STAIR.channel;
        // stringers: a C10 each side, its top a little over the nosings,
        // reaching back to the riser below the first tread
        const drop = ch.d / 2 - 0.1;
        const a0 = a - run.dir * t;
        const ya0 = ya - run.r;
        const sides = [run.across[0] + ch.bf / 2, run.across[1] - ch.bf / 2];
        return (
          <group key={"r" + i}>
            {sides.map((c) => (
              <Member key={c} p={at(a0, ya0 - drop, c)} q={at(b, yb - drop, c)} h={ch.d} w={ch.bf} color={C} />
            ))}
            <StairGuard a={at(a, ya, run.wellSide)} b={at(b, yb, run.wellSide)} />
          </group>
        );
      })}
      {flatGuards.map((g, i) => (
        <StairGuard key={"g" + i} a={[g.from[0], g.y, g.from[1]]} b={[g.to[0], g.y, g.to[1]]} />
      ))}
      {gray.map((g, i) => (
        <TubeGuard key={"gr" + i} {...g} color={STAIR1_RAIL.color} />
      ))}
    </group>
  );
};
