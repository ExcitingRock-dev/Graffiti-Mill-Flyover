import { useMemo } from "react";
import * as THREE from "three";
import { CONCRETE_BRICK as CB, WINDOWS, isConcreteBrickBay } from "./plan";
import { WINDOW_WALLS, doorSpan, outline, wallFrame, windowDepths } from "./windowGeometry";
import { sharedConcrete } from "./concrete";
import { worldUV } from "./uv";

type Range = [number, number];
// the wash under the window's flashing (Windows.tsx REVEAL_W.brick)
const WASH = 0.25;
const EPS = 0.003;

// The asset library's Concrete-Brick wall (CONCRETE_BRICK) under its windows:
// the 3D brick is the facade's own (BrickFacades.tsx); here the 10" of
// smooth concrete behind it and its mortar bed, beside the door (square
// jambs) and from pier to pier, up under the window: the full depth up to
// the wash under the flashing, then on the room side to the window's sill
const pieces = () =>
  WINDOWS.filter(isConcreteBrickBay).flatMap((w) => {
    const o = outline(w);
    if (o.kind !== "rect") return [];
    const door = doorSpan(w);
    const f = wallFrame(w);
    const dep = windowDepths(w);
    const face = WINDOW_WALLS[w.wall].face;
    const dB = face - CB.brick - CB.bed; // the concrete's back
    const conc: Range = [dB - CB.concrete, dB];
    const bed: Range = [dB, face - CB.brick];
    const y0 = (door?.y0 ?? o.y[0]) - CB.below;
    const runs: Range[] = door
      ? [
          [o.a[0] + EPS, door.out[0]],
          [door.out[1], o.a[1] - EPS],
        ]
      : [[o.a[0] + EPS, o.a[1] - EPS]];
    // local (a along, y, d out) to a world box
    const box = (a: Range, y: Range, d: Range) => {
      const xs = [a[0], a[1]].flatMap((aa) => [d[0], d[1]].map((dd) => f.x + f.right[0] * aa + f.out[0] * dd));
      const zs = [a[0], a[1]].flatMap((aa) => [d[0], d[1]].map((dd) => f.z + f.right[1] * aa + f.out[1] * dd));
      return { x: [Math.min(...xs), Math.max(...xs)] as Range, y, z: [Math.min(...zs), Math.max(...zs)] as Range };
    };
    // the opening's bottom under the door: the wall's concrete from the room
    // face to the frame, a hair under the floor's top (the slab stops short
    // of the frame; the threshold sits on this)
    const sill = door ? [{ b: box(door.out, [y0 - 1, y0 - CB.sillBelow], [conc[0], dep.back]), kind: "concrete" as const }] : [];
    return [...sill, ...runs.flatMap((a) => [
      { b: box(a, [y0, o.y[0] - WASH], conc), kind: "concrete" as const },
      { b: box(a, [o.y[0] - WASH, o.y[0]], [conc[0], dep.back]), kind: "concrete" as const },
      { b: box(a, [y0, o.y[0] - WASH], bed), kind: "bed" as const },
    ])];
  });

export const ConcreteBrickWalls: React.FC = () => {
  const geos = useMemo(() => {
    const g = (b: { x: Range; y: Range; z: Range }) =>
      worldUV(new THREE.BoxGeometry(b.x[1] - b.x[0], b.y[1] - b.y[0], b.z[1] - b.z[0]).translate((b.x[0] + b.x[1]) / 2, (b.y[0] + b.y[1]) / 2, (b.z[0] + b.z[1]) / 2));
    const ps = pieces();
    return { conc: ps.filter((p) => p.kind === "concrete").map((p) => g(p.b)), bed: ps.filter((p) => p.kind === "bed").map((p) => g(p.b)) };
  }, []);
  const wall = sharedConcrete("interior");
  return (
    <group name="ConcreteBrickWalls">
      {geos.conc.map((g, i) => (
        <mesh key={"c" + i} geometry={g}>
          <meshLambertMaterial map={wall.map} bumpMap={wall.bump} bumpScale={1.5} />
        </mesh>
      ))}
      {geos.bed.map((g, i) => (
        <mesh key={"m" + i} geometry={g}>
          <meshLambertMaterial color="#b5b1a7" />
        </mesh>
      ))}
    </group>
  );
};
