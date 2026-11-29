import { useMemo } from "react";
import * as THREE from "three";
import { concreteBumpTexture, concreteTexture } from "./concrete";
import { GZ, WEST_CONCRETE, WINDOWS } from "./plan";
import { DRAWING_PROUD, outline, toWorld } from "./windowGeometry";

// A401 Level 5 to E6 (WEST_CONCRETE): the cast concrete band between the
// columns, its face 2" behind the brick's, in from there to the core; W5 and
// the round W22s (wall "WC", Windows.tsx) through it.
const FACE = GZ.K - DRAWING_PROUD + WEST_CONCRETE.recess; // world z
const BACK = GZ.K + 0.3; // the main core's west face (Massing.tsx)
const C = WEST_CONCRETE;
// the openings a little wider than the windows: their own returns (Windows.tsx)
// line them, and the two would otherwise share those faces and flicker
const HOLE_PAD = 0.02;
const EDGE = "#d8d7d1"; // the texture's average, for the panel's edges

const bayShape = ([u0, u1]: [number, number]) => {
  const [y0, y1] = C.y;
  const s = new THREE.Shape();
  s.moveTo(u0, y0);
  s.lineTo(u1, y0);
  s.lineTo(u1, y1);
  s.lineTo(u0, y1);
  s.closePath();
  for (const w of WINDOWS.filter((w) => w.wall === "WC")) {
    const o = outline(w);
    if (o.kind === "rect") {
      const xs = o.a.map((a) => toWorld(w, a, 0, 0)[0]).sort((p, q) => p - q);
      if (xs[1] <= u0 || xs[0] >= u1) continue;
      const h = new THREE.Path();
      const [x0, x1] = [xs[0] - HOLE_PAD, xs[1] + HOLE_PAD];
      const [y0, y1] = [o.y[0] - HOLE_PAD, o.y[1] + HOLE_PAD];
      h.moveTo(x0, y0);
      h.lineTo(x0, y1);
      h.lineTo(x1, y1);
      h.lineTo(x1, y0);
      h.closePath();
      s.holes.push(h);
    } else if (o.kind === "round") {
      const cx = toWorld(w, o.c[0], 0, 0)[0];
      if (cx <= u0 || cx >= u1) continue;
      const h = new THREE.Path();
      h.absarc(cx, o.c[1], o.r + HOLE_PAD, 0, Math.PI * 2, true);
      s.holes.push(h);
    }
  }
  return s;
};

export const WestConcrete: React.FC = () => {
  const { geos, map, bump } = useMemo(
    () => ({
      geos: C.bays.map((u) => {
        // extruded toward +z (in) from the face; its z = 0 cap faces out
        const g = new THREE.ExtrudeGeometry(bayShape(u), { depth: BACK - FACE, bevelEnabled: false, curveSegments: 48 });
        g.translate(0, 0, FACE);
        return g;
      }),
      map: concreteTexture("westBand"),
      bump: concreteBumpTexture("westBand"),
    }),
    [],
  );
  return (
    <group>
      {geos.map((g, i) => (
        // the faces textured; the edges (window openings' sides, ends) plain,
        // as the extrusion's side UVs streak the texture
        <mesh key={i} geometry={g}>
          <meshLambertMaterial attach="material-0" map={map} bumpMap={bump} bumpScale={3} />
          <meshLambertMaterial attach="material-1" color={EDGE} />
        </mesh>
      ))}
    </group>
  );
};
