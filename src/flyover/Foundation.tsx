import { useMemo } from "react";
import * as THREE from "three";
import { concreteBumpTexture, concreteTexture } from "./concrete";
import type { Panel } from "./geometry";
import { PANELS, PX_PER_FT } from "./geometry";
import { FINISH_GRADE } from "./plan";

// The concrete foundation below the facade drawings (Collin 2026-11-28): the
// drawings stop at DRAWN_GRADE; the finished ground is lower (FINISH_GRADE),
// so under every drawing that reaches the drawn grade a 3D concrete band runs
// down to it, in the drawing's plane, back into the building.
const DRAWN_GRADE = -1.2; // geometry.ts GRADE
const PROUD = 0.15; // the drawings' offset (Building.tsx)
const DEPTH = 1.0; // back into the building
const EDGE = "#d8d7d1"; // westBand's average, for the ends
// outward direction of each face (as Building.tsx)
const FACE_OUT: Record<Panel["face"], [number, number]> = { east: [0, 1], west: [0, -1], north: [1, 0], south: [-1, 0] };

export const Foundation: React.FC = () => {
  const { geos, map, bump } = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    for (const p of PANELS) {
      const yBot = p.y?.[1] ?? (p.l1 - p.sy[1]) / PX_PER_FT;
      if (Math.abs(yBot - DRAWN_GRADE) > 0.05) continue;
      const [ax, az] = p.a;
      const [bx, bz] = p.b;
      const len = Math.hypot(bx - ax, bz - az);
      let nx = (bz - az) / len;
      let nz = -(bx - ax) / len;
      const [fx, fz] = FACE_OUT[p.face];
      if (nx * fx + nz * fz < 0) {
        nx = -nx;
        nz = -nz;
      }
      const h = DRAWN_GRADE - FINISH_GRADE;
      const g = new THREE.BoxGeometry(len, h, PROUD + DEPTH);
      // UVs in feet on the front and back faces (u along the wall, v up)
      const uv = g.getAttribute("uv") as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len, uv.getY(i) * h);
      // box: x along the wall, z out; set it so its front is PROUD out
      const m = new THREE.Matrix4()
        .makeRotationY(Math.atan2(-(bz - az), bx - ax))
        .setPosition((ax + bx) / 2 + nx * (PROUD - (PROUD + DEPTH) / 2), (DRAWN_GRADE + FINISH_GRADE) / 2, (az + bz) / 2 + nz * (PROUD - (PROUD + DEPTH) / 2));
      g.applyMatrix4(m);
      geos.push(g);
    }
    return { geos, map: concreteTexture("westBand"), bump: concreteBumpTexture("westBand") };
  }, []);
  return (
    <group>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g}>
          {/* BoxGeometry groups: +x, -x, +y, -y, +z, -z */}
          <meshLambertMaterial attach="material-0" color={EDGE} />
          <meshLambertMaterial attach="material-1" color={EDGE} />
          <meshLambertMaterial attach="material-2" color={EDGE} />
          <meshLambertMaterial attach="material-3" color={EDGE} />
          <meshLambertMaterial attach="material-4" map={map} bumpMap={bump} bumpScale={3} />
          <meshLambertMaterial attach="material-5" map={map} bumpMap={bump} bumpScale={3} />
        </mesh>
      ))}
    </group>
  );
};
