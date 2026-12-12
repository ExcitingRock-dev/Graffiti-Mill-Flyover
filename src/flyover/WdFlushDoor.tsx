import { useMemo } from "react";
import * as THREE from "three";
import { HM_NARROW_LITE as NV, WD_FLUSH_DOOR as D, type MainDoor } from "./plan";
import { boxesGeometry, type Box } from "./TanBrick";

// The asset library's "WD Flush Door" (3d-asset-library mill_pieces.py,
// _hm_a910_door(kind="F", wall="stud", leaf_kind="wd"); Collin 2026-12-08:
// "Rebuild in code"), for the A910 type F doors: a dark grey hollow metal
// frame (2" faces, a 4" head for F2) wrapping the wall with a 1/2" return each
// side, the 5/8" stop between the rabbets, a 1-3/4" wood-grain flush leaf in
// the front rabbet (shown closed), three 4-1/2" butt hinges (top 5" below the
// head rabbet, bottom 10" above the floor, one between) and a cylindrical lock
// with a Rhodes lever on each face (centreline 3'-2" up, 2-3/4" backset).
// Type NV is the asset library's "HM Narrow Lite Door" (kind="NV") on the same
// frame and hardware: a painted hollow metal leaf (the frame's dark grey) with
// the narrow vision lite near the lock edge (HM_NARROW_LITE).
// Built along the door's wall: u along it, e across it from its centreline
// (+e is the front, where the leaf and hinges are), y up from the floor.

type Range = [number, number];
// hinge: the span end the hinges are at; swing: the side the leaf opens to
// (+1 toward +x or +z), where the leaf, its rabbet and the hinges are
type Spec = { d: MainDoor; w: number; frame: "F1" | "F2"; hinge: 0 | 1; swing: 1 | -1; type?: "F" | "NV" };

// the opening (rabbet to rabbet), centred on the measured span
export const wdDoorOpening = (s: Spec): Range => {
  const m = (s.d.span[0] + s.d.span[1]) / 2;
  return [m - s.w / 2, m + s.w / 2];
};
// the frame's outside, along the wall and up
export const wdDoorOutline = (s: Spec): { u: Range; top: number } => {
  const [x0, x1] = wdDoorOpening(s);
  return { u: [x0 - D.face, x1 + D.face], top: D.height + D.head[s.frame] };
};

// local (u, e) to the world, the door built with its hinges at the low-u end
// and swinging to +e, then mirrored to its hand
const place = (s: Spec, u0: Range, y: Range, e0: Range, color: THREE.Color): Box => {
  const { d } = s;
  const m = d.span[0] + d.span[1];
  const u: Range = s.hinge === 1 ? [m - u0[1], m - u0[0]] : u0;
  const e: Range = s.swing < 0 ? [-e0[1], -e0[0]] : e0;
  return d.along === "x"
    ? { x: u, y, z: [d.plane + e[0], d.plane + e[1]], color }
    : { x: [d.plane + e[0], d.plane + e[1]], y, z: u, color };
};

// the leaf (shown closed in the front rabbet): along, up, across
const leafBox = (s: Spec) => {
  const [x0, x1] = wdDoorOpening(s);
  const half = s.d.t / 2 + D.wrap;
  return { u: [x0 + D.gap, x1 - D.gap] as Range, y: [D.under, D.height - D.gap] as Range, e: [half - 1 / 16 / 12 - D.leaf, half - 1 / 16 / 12] as Range };
};
// type NV: the vision kit (outside to outside) and the leaf's cut for it
const narrowLite = (s: Spec) => {
  const L = leafBox(s);
  const kw = NV.glass.w + 2 * NV.bezel;
  const kh = NV.glass.h + 2 * NV.bezel;
  const k1 = L.u[1] - NV.lockEdge; // the lock edge is at the high-u end
  const ku: Range = [k1 - kw, k1];
  const ky: Range = [NV.bottom - NV.bezel, NV.bottom - NV.bezel + kh];
  const gu: Range = [ku[0] + NV.bezel, ku[1] - NV.bezel];
  const gy: Range = [ky[0] + NV.bezel, ky[1] - NV.bezel];
  const cu: Range = [ku[0] + NV.inset, ku[1] - NV.inset];
  const cy: Range = [ky[0] + NV.inset, ky[1] - NV.inset];
  return { L, ku, ky, gu, gy, cu, cy };
};
// type NV's hollow metal leaf round its cut, and the kit's bezel on both faces
const nvLeafBoxes = (s: Spec, c: THREE.Color): Box[] => {
  const { L, ku, ky, gu, gy, cu, cy } = narrowLite(s);
  const be: Range = [L.e[0] - NV.proud, L.e[1] + NV.proud];
  return [
    place(s, [L.u[0], cu[0]], L.y, L.e, c),
    place(s, [cu[1], L.u[1]], L.y, L.e, c),
    place(s, cu, [L.y[0], cy[0]], L.e, c),
    place(s, cu, [cy[1], L.y[1]], L.e, c),
    place(s, [ku[0], gu[0]], ky, be, c),
    place(s, [gu[1], ku[1]], ky, be, c),
    place(s, gu, [ky[0], gy[0]], be, c),
    place(s, gu, [gy[1], ky[1]], be, c),
  ];
};

// the frame, stop, hinges and lever trim (and a type NV leaf): one
// vertex-coloured geometry
const metalBoxes = (s: Spec): Box[] => {
  const { d } = s;
  const [x0, x1] = wdDoorOpening(s);
  const Hd = D.height;
  const top = Hd + D.head[s.frame];
  const half = d.t / 2 + D.wrap; // the frame's depth, centred on the wall
  const fe: Range = [-half, half];
  const frame = new THREE.Color(D.colors.frame);
  const chrome = new THREE.Color(D.colors.chrome);
  const out: Box[] = [
    place(s, [x0 - D.face, x0], [0, top], fe, frame),
    place(s, [x1, x1 + D.face], [0, top], fe, frame),
    place(s, [x0, x1], [Hd, top], fe, frame),
  ];
  // the stop, behind the leaf's rabbet
  const se: Range = [half - D.rabbet - D.stop, half - D.rabbet];
  out.push(
    place(s, [x0, x0 + D.stop], [0, Hd], se, frame),
    place(s, [x1 - D.stop, x1], [0, Hd], se, frame),
    place(s, [x0, x1], [Hd - D.stop, Hd], se, frame),
  );
  // hinges: knuckles on the front face at the hinge jamb (span[0] side)
  const k = D.hinge;
  const lz1 = Hd - D.gap;
  const ys = [lz1 - k.top - k.h, (k.bottom + lz1 - k.top - k.h) / 2, k.bottom];
  const ke: Range = [half - 1 / 16 / 12 - k.r, half - 1 / 16 / 12 + k.r];
  for (const y of ys) out.push(place(s, [x0 - k.r, x0 + k.r], [y, y + k.h], ke, chrome));
  // the lock: a Rhodes lever on each face, pointing to the hinge side
  const L = D.lever;
  const us = x1 - D.gap - L.backset; // spindle
  const leafE: Range = [half - 1 / 16 / 12 - D.leaf, half - 1 / 16 / 12];
  for (const side of [1, -1] as const) {
    const face = side > 0 ? leafE[1] : leafE[0];
    const at = (a: number, b: number): Range => (side > 0 ? [face + a, face + b] : [face - b, face - a]);
    const r = D.rose.d / 2;
    // rose, collar, hub
    out.push(place(s, [us - r * 0.88, us + r * 0.88], [L.y - r * 0.88, L.y + r * 0.88], at(0, D.rose.t), chrome));
    out.push(place(s, [us - D.rose.collarR * 0.88, us + D.rose.collarR * 0.88], [L.y - D.rose.collarR * 0.88, L.y + D.rose.collarR * 0.88], at(D.rose.t, D.rose.t + D.rose.collarT), chrome));
    out.push(place(s, [us - 0.04, us + 0.04], [L.y - 0.04, L.y + 0.04], at(D.rose.t + D.rose.collarT, L.proj - L.t), chrome));
    // the blade, then its short return toward the door
    out.push(place(s, [us - L.length, us + 0.05], [L.y - L.h / 2, L.y + L.h / 2], at(L.proj - L.t, L.proj), chrome));
    out.push(place(s, [us - L.length, us - L.length + L.t], [L.y - L.h / 2, L.y + L.h / 2], at(L.proj - L.ret, L.proj - L.t), chrome));
  }
  if (s.type === "NV") out.push(...nvLeafBoxes(s, frame));
  return out;
};

// a clear-finished wood veneer: vertical grain, light and dark streaks
let woodTex: THREE.Texture | null = null;
const woodTexture = () => {
  if (woodTex) return woodTex;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = D.colors.woodLight;
  g.fillRect(0, 0, c.width, c.height);
  const dark = new THREE.Color(D.colors.woodDark);
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const x = rand() * c.width;
    const wv = 0.4 + rand() * 1.4;
    g.strokeStyle = `rgba(${dark.r * 255},${dark.g * 255},${dark.b * 255},${0.05 + rand() * 0.14})`;
    g.lineWidth = wv;
    g.beginPath();
    for (let y = 0; y <= c.height; y += 16) {
      const dx = Math.sin(y / 90 + i) * 3 + Math.sin(y / 23 + i * 2) * 0.8;
      if (y === 0) g.moveTo(x + dx, y);
      else g.lineTo(x + dx, y);
    }
    g.stroke();
  }
  woodTex = new THREE.CanvasTexture(c);
  woodTex.colorSpace = THREE.SRGBColorSpace;
  return woodTex;
};

export const WdFlushDoor: React.FC<Spec> = (s) => {
  const metal = useMemo(() => boxesGeometry(metalBoxes(s)), [s]);
  const leaf = useMemo(() => {
    const L = leafBox(s);
    const b = s.type === "NV"
      ? (() => {
          // the glass, centred in the leaf
          const n = narrowLite(s);
          const m = (L.e[0] + L.e[1]) / 2;
          return place(s, n.cu, n.cy, [m - NV.glass.t / 2, m + NV.glass.t / 2], new THREE.Color());
        })()
      : place(s, L.u, L.y, L.e, new THREE.Color());
    return {
      geo: new THREE.BoxGeometry(b.x[1] - b.x[0], b.y[1] - b.y[0], b.z[1] - b.z[0]),
      pos: [(b.x[0] + b.x[1]) / 2, (b.y[0] + b.y[1]) / 2, (b.z[0] + b.z[1]) / 2] as [number, number, number],
    };
  }, [s]);
  return (
    <group>
      <mesh geometry={metal}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={leaf.geo} position={leaf.pos}>
        {s.type === "NV" ? (
          <meshLambertMaterial color={NV.glass.color} transparent opacity={NV.glass.opacity} depthWrite={false} />
        ) : (
          <meshLambertMaterial map={woodTexture()} />
        )}
      </mesh>
    </group>
  );
};
