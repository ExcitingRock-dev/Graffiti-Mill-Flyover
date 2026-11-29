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

// a flat bar from a to b: G.slat.h tall (in the vertical plane through a-b),
// G.slat.t thick
const Bar: React.FC<{ a: V3; b: V3 }> = ({ a, b }) => {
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
      <meshLambertMaterial color={G.color} />
    </mesh>
  );
};

const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];

// base: points on the walking surface under the guard; posts: indices of base
// points that get a post (default: every vertex, plus extra posts splitting
// level runs into panels of at most G.postEvery); postFoot: per post, how far
// below its base point it runs (to the ground at a stair's foot)
export const TubeGuard: React.FC<{ base: V3[]; h?: number; posts?: number[]; postFoot?: number[] }> = ({
  base,
  h = G.h,
  posts,
  postFoot,
}) => {
  const parts = useMemo(() => {
    const pts = base;
    const topY = h - G.d / 2;
    const rails: [V3, V3][] = [];
    const slats: [V3, V3][] = [];
    const postLines: [V3, V3][] = [];
    const ext = G.d / 2; // run the rails into the corner posts
    const pitch = G.slat.h + G.slat.gap;
    // slats hung from the top rail at the slat gap; the bottom rail one gap
    // under the lowest slat that still leaves it G.bottom or more off the
    // surface (Collin 2026-11-29: the gaps all equal)
    const slatYs: number[] = [];
    for (let y = topY - G.d / 2 - G.slat.gap - G.slat.h / 2; y - G.slat.h / 2 - G.slat.gap - G.d >= G.bottom - 1e-6; y -= pitch)
      slatYs.push(y);
    const botY = slatYs[slatYs.length - 1] - G.slat.h / 2 - G.slat.gap - G.d / 2;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L, uy = (b[1] - a[1]) / L;
      const a2: V3 = [a[0] - ux * ext, a[1] - uy * ext, a[2] - uz * ext];
      const b2: V3 = [b[0] + ux * ext, b[1] + uy * ext, b[2] + uz * ext];
      rails.push([up(a2, topY), up(b2, topY)], [up(a2, botY), up(b2, botY)]);
      for (const y of slatYs) slats.push([up(a, y), up(b, y)]);
      // intermediate posts on level runs when no posts were given
      if (!posts && Math.abs(b[1] - a[1]) < 1e-6) {
        const n = Math.ceil(L / G.postEvery);
        for (let k = 1; k < n; k++) {
          const t = k / n;
          const p: V3 = [a[0] + (b[0] - a[0]) * t, a[1], a[2] + (b[2] - a[2]) * t];
          postLines.push([p, up(p, h)]);
        }
      }
    }
    const at = posts ?? pts.map((_, i) => i);
    at.forEach((i, k) => postLines.push([up(pts[i], -(postFoot?.[k] ?? 0)), up(pts[i], h)]));
    return { rails, slats, postLines };
  }, [base, h, posts, postFoot]);
  return (
    <group>
      {parts.rails.map(([a, b], i) => (
        <Tube key={"r" + i} a={a} b={b} />
      ))}
      {parts.postLines.map(([a, b], i) => (
        <Tube key={"p" + i} a={a} b={b} />
      ))}
      {parts.slats.map(([a, b], i) => (
        <Bar key={"s" + i} a={a} b={b} />
      ))}
    </group>
  );
};
