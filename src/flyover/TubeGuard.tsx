import { useMemo } from "react";
import * as THREE from "three";
import { TUBE_GUARD } from "./plan";

// The Level 1 guards (TUBE_GUARD, Collin 2026-11-29): a 2" round tube frame
// (top rail, posts, a bottom rail 3" off the walking surface, open beneath)
// with small horizontal steel slats between, 1 1/4" apart. A guard follows a
// polyline of points on the walking surface; sloped runs (stairs) keep the
// same offsets above it.
export type V3 = [number, number, number];
const G = TUBE_GUARD;

// a round tube from a to b
export const Tube: React.FC<{ a: V3; b: V3; d?: number; color?: string }> = ({ a, b, d = G.d, color = G.color }) => {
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
      <meshLambertMaterial color={color} />
    </mesh>
  );
};

// a round tube from a to b with its ends cut on planes through a and b
// (normals na, nb; none = a square cut): two of these with the plane of the
// corner's bisector meet in a mitered joint (Collin 2026-11-29)
type N3 = V3 | undefined;
const MiterTube: React.FC<{ a: V3; b: V3; na?: N3; nb?: N3; color?: string }> = ({ a, b, na, nb, color = G.color }) => {
  const geo = useMemo(() => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const ax = B.clone().sub(A).normalize();
    const e1 = new THREE.Vector3().crossVectors(ax, Math.abs(ax.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize();
    // right-handed (cylinder x, y, z -> e1, ax, e2), so the faces wind
    // outward; mirrored, the rail showed its far inner wall
    const e2 = new THREE.Vector3().crossVectors(e1, ax);
    const g = new THREE.CylinderGeometry(G.d / 2, G.d / 2, 1, 16, 1);
    const p = g.getAttribute("position"), n = g.getAttribute("normal");
    const NA = na && new THREE.Vector3(...na), NB = nb && new THREE.Vector3(...nb);
    const v = new THREE.Vector3(), q = new THREE.Vector3(), nn = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const top = p.getY(i) > 0;
      // the cylinder's local x/z become e1/e2, its y the tube's axis
      v.copy(e1).multiplyScalar(p.getX(i)).addScaledVector(e2, p.getZ(i));
      const end = top ? B : A, pl = top ? NB : NA;
      const t = pl ? -v.dot(pl) / ax.dot(pl) : 0;
      q.copy(end).add(v).addScaledVector(ax, t);
      p.setXYZ(i, q.x, q.y, q.z);
      nn.copy(e1).multiplyScalar(n.getX(i)).addScaledVector(e2, n.getZ(i)).addScaledVector(ax, n.getY(i));
      n.setXYZ(i, nn.x, nn.y, nn.z);
    }
    return g;
  }, [a, b, na, nb]);
  return (
    <mesh geometry={geo}>
      <meshLambertMaterial color={color} />
    </mesh>
  );
};

// a flat bar from a to b: G.slat.h tall (in the vertical plane through a-b),
// G.slat.t thick
const Bar: React.FC<{ a: V3; b: V3; color?: string }> = ({ a, b, color = G.color }) => {
  const { m, len } = useMemo(() => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const x = vb.clone().sub(va);
    const len = x.length();
    x.normalize();
    const z = new THREE.Vector3().crossVectors(x, new THREE.Vector3(0, 1, 0)).normalize();
    const y = new THREE.Vector3().crossVectors(z, x);
    const m = new THREE.Matrix4().makeBasis(x, y, z).setPosition(va.add(vb).multiplyScalar(0.5));
    return { m, len };
  }, [a, b]);
  return (
    <mesh matrix={m} matrixAutoUpdate={false}>
      <boxGeometry args={[len, G.slat.h, G.slat.t]} />
      <meshLambertMaterial color={color} />
    </mesh>
  );
};

const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];

// Plan rectangles a guard must stop short of (walls, piers, columns):
// [[x0, x1], [z0, z1]]
export type Rect = [[number, number], [number, number]];
type XZ = [number, number];
// Cut a guard's plan path where it runs into any of the rects, so each piece
// ends in a post whose face stands G.wallGap off the wall or pier (the post's
// center d/2 farther; its rails stop at the post's far side). Pieces too short
// to stand are dropped.
export const splitAround = (path: XZ[], rects: Rect[]): XZ[][] => {
  const grow = G.wallGap + G.d / 2;
  const runs: XZ[][] = [];
  let cur: XZ[] = [];
  const flush = () => {
    if (cur.length > 1) {
      let L = 0;
      for (let i = 1; i < cur.length; i++) L += Math.hypot(cur[i][0] - cur[i - 1][0], cur[i][1] - cur[i - 1][1]);
      if (L > 0.5) runs.push(cur);
    }
    cur = [];
  };
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i], [bx, bz] = path[i + 1];
    const dx = bx - ax, dz = bz - az;
    // parameter spans of the segment inside each grown rect (Liang-Barsky)
    const cuts: [number, number][] = [];
    for (const [[x0, x1], [z0, z1]] of rects) {
      let t0 = 0, t1 = 1;
      const clip = (p: number, q: number) => {
        if (Math.abs(p) < 1e-9) return q >= 0;
        const r = q / p;
        if (p < 0) t0 = Math.max(t0, r);
        else t1 = Math.min(t1, r);
        return t0 <= t1;
      };
      if (
        clip(-dx, ax - (x0 - grow)) && clip(dx, x1 + grow - ax) &&
        clip(-dz, az - (z0 - grow)) && clip(dz, z1 + grow - az) && t1 - t0 > 1e-6
      )
        cuts.push([t0, t1]);
    }
    cuts.sort((p, q) => p[0] - q[0]);
    const at = (t: number): XZ => [ax + dx * t, az + dz * t];
    let t = 0;
    if (!cur.length) cur.push(at(0));
    for (const [c0, c1] of cuts) {
      if (c0 > t) {
        if (!cur.length) cur.push(at(t));
        cur.push(at(c0));
      }
      flush();
      t = Math.max(t, c1);
    }
    if (t < 1) {
      if (!cur.length) cur.push(at(t));
      cur.push(at(1));
    }
  }
  flush();
  return runs;
};

// base: points on the walking surface under the guard; posts: indices of base
// points that get a post (default: every vertex, plus extra posts splitting
// level runs into panels of at most G.postEvery); postFoot: per post, how far
// below its base point it runs (to the ground at a stair's foot); foot: the
// same for every post not given one (down to the framing under a landing).
// joinStart / joinEnd: where an end meets another guard on a shared post
// (Collin 2026-11-29: one clean seam at the miter, the post cut to fit):
// a point along the other guard (its top rail at the same height) and the
// top rails miter on the corner's bisector; "post" when the other guard's
// post stands taller and this rail dies into it. Bottom rails at a join die
// into the post either way.
export type Join = XZ | "post" | undefined;
export const TubeGuard: React.FC<{
  base: V3[];
  h?: number;
  posts?: number[];
  postFoot?: number[];
  foot?: number;
  joinStart?: Join;
  joinEnd?: Join;
  // the steel's color (default: TUBE_GUARD's lifted black)
  color?: string;
}> = ({ base, h = G.h, posts, postFoot, foot = 0, joinStart, joinEnd, color = G.color }) => {
  const parts = useMemo(() => {
    const pts = base;
    const topY = h - G.d / 2;
    const rails: [V3, V3, N3, N3][] = [];
    // the bisector plane's normal at each inner vertex (the rails miter there)
    const unit = (p: V3, q: V3): V3 => {
      const v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
      const l = Math.hypot(v[0], v[1], v[2]);
      return [v[0] / l, v[1] / l, v[2] / l];
    };
    const last = pts.length - 1;
    const miter = (i: number): N3 => {
      let prev = pts[i - 1], next = pts[i + 1];
      if (i === 0 && Array.isArray(joinStart)) prev = [joinStart[0], pts[0][1], joinStart[1]];
      if (i === last && Array.isArray(joinEnd)) next = [joinEnd[0], pts[last][1], joinEnd[1]];
      if (!prev || !next) return undefined;
      const u = unit(prev, pts[i]), w = unit(pts[i], next);
      const m = [u[0] + w[0], u[1] + w[1], u[2] + w[2]];
      const l = Math.hypot(m[0], m[1], m[2]);
      return [m[0] / l, m[1] / l, m[2] / l];
    };
    const slats: [V3, V3][] = [];
    const postLines: [V3, V3][] = [];
    const ext = G.d / 2; // run the rails into the corner posts
    const pitch = G.slat.h + G.slat.gap;
    // slats hung from the top rail at the slat gap; the bottom rail one gap
    // under the lowest slat that still leaves it G.bottom or more off the
    // surface (Collin 2026-11-29: the gaps all equal)
    // a guard too short for that (one standing on a beam, under a guard
    // height set from a lower floor) lets its bottom rail come down to the
    // surface instead
    const hang = (minBottom: number) => {
      const ys: number[] = [];
      for (let y = topY - G.d / 2 - G.slat.gap - G.slat.h / 2; y - G.slat.h / 2 - G.slat.gap - G.d >= minBottom - 1e-6; y -= pitch)
        ys.push(y);
      return ys;
    };
    let slatYs = hang(G.bottom);
    if (!slatYs.length) slatYs = hang(0);
    const botY = slatYs.length ? slatYs[slatYs.length - 1] - G.slat.h / 2 - G.slat.gap - G.d / 2 : G.d / 2;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L, uy = (b[1] - a[1]) / L;
      // inner vertices miter; the free ends run on to the end post's far side
      const ma = miter(i), mb = miter(i + 1);
      // a joined end runs to the shared post's center
      const ja = i === 0 && joinStart !== undefined, jb = i + 1 === last && joinEnd !== undefined;
      const ea = ma || ja ? 0 : ext, eb = mb || jb ? 0 : ext;
      const a2: V3 = [a[0] - ux * ea, a[1] - uy * ea, a[2] - uz * ea];
      const b2: V3 = [b[0] + ux * eb, b[1] + uy * eb, b[2] + uz * eb];
      rails.push(
        [up(a2, topY), up(b2, topY), ma, mb],
        [up(a2, botY), up(b2, botY), ja ? undefined : ma, jb ? undefined : mb],
      );
      for (const y of slatYs) slats.push([up(a, y), up(b, y)]);
      // intermediate posts on level runs when no posts were given
      if (!posts && Math.abs(b[1] - a[1]) < 1e-6) {
        const n = Math.ceil(L / G.postEvery);
        for (let k = 1; k < n; k++) {
          const t = k / n;
          const p: V3 = [a[0] + (b[0] - a[0]) * t, a[1], a[2] + (b[2] - a[2]) * t];
          postLines.push([up(p, -foot), up(p, topY)]);
        }
      }
    }
    const at = posts ?? pts.map((_, i) => i);
    // posts coped to the top rail (Collin 2026-11-29): run up to the rail's
    // centerline; the rail hides the part inside it, so what shows is the
    // saddle cut nesting the tube
    at.forEach((i, k) => postLines.push([up(pts[i], -(postFoot?.[k] ?? foot)), up(pts[i], topY)]));
    return { rails, slats, postLines };
  }, [base, h, posts, postFoot, foot, joinStart, joinEnd]);
  return (
    <group>
      {parts.rails.map(([a, b, na, nb], i) => (
        <MiterTube key={"r" + i} a={a} b={b} na={na} nb={nb} color={color} />
      ))}
      {parts.postLines.map(([a, b], i) => (
        <Tube key={"p" + i} a={a} b={b} color={color} />
      ))}
      {parts.slats.map(([a, b], i) => (
        <Bar key={"s" + i} a={a} b={b} color={color} />
      ))}
    </group>
  );
};
