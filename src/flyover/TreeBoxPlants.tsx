import { useMemo } from "react";
import * as THREE from "three";
import { TREE_BOX } from "./plan";

// The Tree Box's paper birch (TREE_BOX.birch; Collin 2026-12-12): the 3D asset
// library's Paper Birch, regrown in Blender to clear the grate and the roof
// guard (blender/treebox_birch.py, tools/build-birch.mjs). Its files in public/
// hold the branches (with each point's place on its limb unbent into a post,
// and the limb's girth there), one leaf and every leaf's placement. Here: the
// branches in a birch bark drawn on those coordinates (chalk white, shaded,
// dark lenticels around the stem, red-brown young wood and
// twigs), and the leaves as one instanced mesh in the library's leaf baked to
// a texture, paler beneath, each a little lighter or darker.

const B = TREE_BOX.birch;
const PL = TREE_BOX.plants;
type Kind = keyof typeof PL.kinds;

type Part = { offset: number; length: number; type: "float32" | "uint32" };
type FloraData = { branches: THREE.BufferGeometry; leaf: THREE.BufferGeometry; leaves: THREE.Matrix4[]; leafMap: THREE.Texture };

let birch: FloraData | null = null;
const shrubs: Partial<Record<Kind, FloraData>> = {};

// Load the files (before the canvas mounts, with the facade drawings:
// useFacadeTextures.ts); `url` turns a public file name into a URL
export const loadTreeBoxPlants = async (url: (file: string) => string) => {
  const kinds = Object.keys(PL.kinds) as Kind[];
  const [b, ...rest] = await Promise.all([loadFlora(url, B.file), ...kinds.map((k) => loadFlora(url, PL.kinds[k].file))]);
  birch = b;
  kinds.forEach((k, i) => (shrubs[k] = rest[i]));
};

// one plant grown by blender/treebox_plants.py
const loadFlora = async (url: (file: string) => string, file: string): Promise<FloraData> => {
  const [layout, bin, leafMap] = await Promise.all([
    fetch(url(file + ".json")).then((r) => r.json() as Promise<{ layout: Record<string, Part> }>),
    fetch(url(file + ".bin")).then((r) => r.arrayBuffer()),
    new THREE.TextureLoader().loadAsync(url(file + "-leaf.png")),
  ]);
  const get = (k: string) => {
    const p = layout.layout[k];
    return p.type === "uint32" ? new Uint32Array(bin, p.offset, p.length) : new Float32Array(bin, p.offset, p.length);
  };
  const branches = new THREE.BufferGeometry();
  branches.setAttribute("position", new THREE.BufferAttribute(get("pos"), 3));
  branches.setAttribute("normal", new THREE.BufferAttribute(get("normal"), 3));
  branches.setAttribute("barkCo", new THREE.BufferAttribute(get("bark"), 3));
  branches.setAttribute("girth", new THREE.BufferAttribute(get("girth"), 1));
  branches.setIndex(new THREE.BufferAttribute(get("index"), 1));
  branches.computeBoundingSphere();
  const leaf = new THREE.BufferGeometry();
  leaf.setAttribute("position", new THREE.BufferAttribute(get("leafPos"), 3));
  leaf.setAttribute("normal", new THREE.BufferAttribute(get("leafNormal"), 3));
  leaf.setAttribute("uv", new THREE.BufferAttribute(get("leafUv"), 2));
  const m = get("leaves");
  const leaves: THREE.Matrix4[] = [];
  for (let i = 0; i < m.length; i += 12)
    leaves.push(new THREE.Matrix4().set(m[i], m[i + 1], m[i + 2], m[i + 3], m[i + 4], m[i + 5], m[i + 6], m[i + 7], m[i + 8], m[i + 9], m[i + 10], m[i + 11], 0, 0, 0, 1));
  leafMap.colorSpace = THREE.SRGBColorSpace;
  leafMap.anisotropy = 8;
  return { branches, leaf, leaves, leafMap };
};

const v3 = (hex: string) => {
  const c = new THREE.Color(hex);
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
};

// value noise in 3D, smooth
const NOISE = /* glsl */ `
varying vec3 vBarkCo;
varying float vGirth;
float bHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(bHash(i), bHash(i + vec3(1,0,0)), f.x), mix(bHash(i + vec3(0,1,0)), bHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(bHash(i + vec3(0,0,1)), bHash(i + vec3(1,0,1)), f.x), mix(bHash(i + vec3(0,1,1)), bHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`;

const barkMaterial = () => {
  const m = new THREE.MeshLambertMaterial({ color: "#ffffff" });
  const K = B.bark;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 barkCo;\nattribute float girth;\nvarying vec3 vBarkCo;\nvarying float vGirth;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBarkCo = barkCo;\nvGirth = girth;");
    // bark coordinates in metres: x, y across the limb, z along it
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + NOISE).replace(
      "#include <map_fragment>",
      /* glsl */ `
      vec3 bc = vBarkCo;
      float blot = bNoise(vec3(bc.xy * 7.0, bc.z * 5.0)) * 0.6 + bNoise(vec3(bc.xy * 23.0, bc.z * 17.0)) * 0.4;
      vec3 col = mix(${v3(K.shade)}, ${v3(K.white)}, smoothstep(0.3, 0.75, blot));
      // lenticels: short dark dashes running round the stem
      float len = bNoise(vec3(bc.xy * 14.0, bc.z * 110.0)) * bNoise(vec3(bc.xy * 5.0 + 9.1, bc.z * 40.0));
      col = mix(col, ${v3(K.mark)}, smoothstep(0.42, 0.55, len) * 0.9);
      // (no black scars: on the trunk they read as big blotches; Collin 2026-12-12)
      // young wood, red-brown, and the twigs darker still
      float young = 1.0 - smoothstep(${K.youngGirth[1].toFixed(4)}, ${K.youngGirth[0].toFixed(4)}, vGirth);
      col = mix(col, ${v3(K.young)} * (0.85 + 0.3 * blot), young);
      col = mix(col, ${v3(K.twig)}, 1.0 - smoothstep(0.004, 0.012, vGirth));
      diffuseColor.rgb *= col;
      `,
    );
  };
  return m;
};

const leafMaterial = (map: THREE.Texture) => {
  const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide });
  const [r, g, b] = B.leafBack;
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <map_fragment>",
      `#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb *= vec3(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)});`,
    );
  };
  return m;
};

// at the trunk's foot: the soil's top at the grate opening's center
export const TreeBoxBirch: React.FC<{ at: [number, number, number] }> = ({ at }) => {
  const parts = useMemo(() => {
    if (!birch) return null;
    const leaves = new THREE.InstancedMesh(birch.leaf, leafMaterial(birch.leafMap), birch.leaves.length);
    const tint = new THREE.Color();
    birch.leaves.forEach((mx, i) => {
      leaves.setMatrixAt(i, mx);
      const h = ((i * 2654435761) >>> 0) / 4294967296;
      tint.setRGB(0.82 + h * 0.3, 0.86 + h * 0.24, 0.8 + h * 0.2);
      leaves.setColorAt(i, tint);
    });
    leaves.instanceMatrix.needsUpdate = true;
    leaves.computeBoundingSphere();
    return { branches: new THREE.Mesh(birch.branches, barkMaterial()), leaves };
  }, []);
  if (!parts) return null;
  return (
    <group name="TreeBoxBirch" position={at}>
      <primitive object={parts.branches} />
      <primitive object={parts.leaves} />
    </group>
  );
};

// ---- under the birch: the library's shrubs, grass, the soil -----------------

type XZ = [number, number];
const rand = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const inPoly = (p: XZ, poly: XZ[]) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > p[1] !== zj > p[1] && p[0] < ((xj - xi) * (p[1] - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
};
const edgeDist = (p: XZ, poly: XZ[]) =>
  Math.min(
    ...poly.map((a, i) => {
      const b = poly[(i + 1) % poly.length];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
    }),
  );
// a plant's reach on the soil (ft)
const reach = (p: (typeof PL.at)[number]) => (PL.kinds[p.kind].spread / 2) * p.scale * 0.85;

// The shrubs (TREE_BOX.plants.at): each kind's stems shared, its leaves (or
// needle sprays) for every placement in one instanced mesh
export const TreeBoxShrubs: React.FC<{ soilTop: number }> = ({ soilTop }) => {
  const parts = useMemo(() => {
    const out: THREE.Object3D[] = [];
    for (const k of Object.keys(PL.kinds) as Kind[]) {
      const d = shrubs[k];
      if (!d) continue;
      const K = PL.kinds[k] as (typeof PL.kinds)[Kind] & { needles?: string };
      const places = PL.at.filter((p) => p.kind === k);
      const stem = new THREE.MeshLambertMaterial({ color: K.stem });
      const mats = places.map((p) =>
        new THREE.Matrix4().compose(
          new THREE.Vector3(p.x, soilTop, p.z),
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (p.turn * Math.PI) / 180),
          new THREE.Vector3(p.scale, p.scale, p.scale),
        ),
      );
      for (const m of mats) {
        const s = new THREE.Mesh(d.branches, stem);
        s.applyMatrix4(m);
        out.push(s);
      }
      const leafMat = K.needles ? new THREE.MeshLambertMaterial({ color: K.needles, side: THREE.DoubleSide }) : leafMaterial(d.leafMap);
      const leaves = new THREE.InstancedMesh(d.leaf, leafMat, d.leaves.length * mats.length);
      const tint = new THREE.Color();
      const mx = new THREE.Matrix4();
      let n = 0;
      for (const m of mats)
        for (const l of d.leaves) {
          leaves.setMatrixAt(n, mx.multiplyMatrices(m, l));
          const h = ((n * 2654435761) >>> 0) / 4294967296;
          tint.setRGB(0.8 + h * 0.32, 0.84 + h * 0.26, 0.8 + h * 0.22);
          leaves.setColorAt(n++, tint);
        }
      leaves.instanceMatrix.needsUpdate = true;
      leaves.computeBoundingSphere();
      out.push(leaves);
    }
    return out;
  }, [soilTop]);
  return (
    <group name="TreeBoxShrubs">
      {parts.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
    </group>
  );
};

// one blade: a tapered strip bending over, base at the origin, along +y,
// leaning toward +z; vertex colors darker at the base
const bladeGeo = (bend: number, segs = 5) => {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const y = t * Math.cos(bend * t * 0.8);
    const z = bend * t * t * 0.6;
    const w = 0.5 * (1 - t * 0.92);
    pos.push(-w, y, z, w, y, z);
    const c = 0.55 + 0.45 * t;
    col.push(c, c, c, c, c, c);
    if (i < segs) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

// Grass (TREE_BOX.plants.grass): tufts of fine blades scattered over the soil,
// clear of the shrubs, the trunk and the basin's edges; three bends of blade
export const TreeBoxGrass: React.FC<{ soil: XZ[]; soilTop: number; trunk: XZ }> = ({ soil, soilTop, trunk }) => {
  const meshes = useMemo(() => {
    const G = PL.grass;
    const r = rand(G.seed);
    const xs = soil.map((p) => p[0]);
    const zs = soil.map((p) => p[1]);
    const tufts: XZ[] = [];
    for (let x = Math.min(...xs); x < Math.max(...xs); x += G.spacing)
      for (let z = Math.min(...zs); z < Math.max(...zs); z += G.spacing) {
        const p: XZ = [x + (r() - 0.5) * G.spacing * 2, z + (r() - 0.5) * G.spacing * 2];
        // drifts: fuller here, thinner there
        const drift = 0.5 + 0.25 * Math.sin(p[0] / G.drift + 1.3) + 0.25 * Math.sin(p[1] / (G.drift * 0.7) + p[0] / (G.drift * 1.9));
        if (r() > 0.25 + drift * 0.75) continue;
        if (!inPoly(p, soil) || edgeDist(p, soil) < G.clear.edge) continue;
        if (Math.hypot(p[0] - trunk[0], p[1] - trunk[1]) < G.clear.trunk) continue;
        if (PL.at.some((s) => Math.hypot(p[0] - s.x, p[1] - s.z) < reach(s) + G.clear.plant)) continue;
        tufts.push(p);
      }
    const variants = [0.35, 0.8, 1.3].map((b) => ({ geo: bladeGeo(b), mats: [] as THREE.Matrix4[], cols: [] as THREE.Color[] }));
    const palette = G.colors.map((c) => new THREE.Color(c));
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    for (const [tx, tz] of tufts) {
      const n = Math.round(G.blades[0] + r() * (G.blades[1] - G.blades[0]));
      const tall = 0.75 + r() * 0.5; // the tuft's own vigour
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2;
        const rr = Math.sqrt(r()) * 0.09;
        const len = (G.height[0] + r() * (G.height[1] - G.height[0])) * tall;
        // turned to face outward from the tuft's middle, leaning out
        e.set(0, a, 0, "YXZ");
        q.setFromEuler(e);
        const lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.08 + r() * 0.35);
        q.multiply(lean);
        const v = variants[Math.floor(r() * 3)];
        v.mats.push(
          new THREE.Matrix4().compose(
            new THREE.Vector3(tx + Math.sin(a) * rr, soilTop - 0.02, tz + Math.cos(a) * rr),
            q.clone(),
            new THREE.Vector3(G.width * (0.7 + r() * 0.6), len, len),
          ),
        );
        const c = palette[Math.floor(r() * palette.length)].clone().multiplyScalar(0.85 + r() * 0.3);
        v.cols.push(c);
      }
    }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    return variants.map((v) => {
      const m = new THREE.InstancedMesh(v.geo, mat, v.mats.length);
      v.mats.forEach((mx, i) => {
        m.setMatrixAt(i, mx);
        m.setColorAt(i, v.cols[i]);
      });
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
      return m;
    });
  }, [soil, soilTop, trunk]);
  return (
    <group name="TreeBoxGrass">
      {meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </group>
  );
};

// The soil's top (TREE_BOX.plants.soil): dark loam, mottled, with shreds of
// bark mulch and small stones, and a bump map from the same marks. UVs in
// feet (the soil prism's shape coordinates)
let soilMaps: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } | null = null;
export const soilMaterial = () => {
  const S = PL.soil;
  if (!soilMaps) {
    const N = 1024;
    const mk = () => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = N;
      return [cv, cv.getContext("2d")!] as const;
    };
    const [cv, g] = mk();
    const [bv, b] = mk();
    const r = rand(31);
    g.fillStyle = S.base;
    g.fillRect(0, 0, N, N);
    b.fillStyle = "#6a6a6a";
    b.fillRect(0, 0, N, N);
    // wrap every mark round the tile's edges so it repeats seamlessly
    const wrap = (f: (dx: number, dy: number) => void) => {
      for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) f(dx, dy);
    };
    // mottling: dark and lighter patches
    for (let i = 0; i < 900; i++) {
      const x = r() * N;
      const y = r() * N;
      const rad = 6 + r() * 40;
      const dark = r() < 0.6;
      g.fillStyle = dark ? S.dark : "#5d4835";
      g.globalAlpha = 0.08 + r() * 0.18;
      wrap((dx, dy) => {
        g.beginPath();
        g.arc(x + dx, y + dy, rad, 0, Math.PI * 2);
        g.fill();
      });
    }
    // crumbs and clods, lit from above
    for (let i = 0; i < 5000; i++) {
      const x = r() * N;
      const y = r() * N;
      const rad = 1 + r() * 3.5;
      g.globalAlpha = 0.5 + r() * 0.4;
      g.fillStyle = r() < 0.5 ? "#3a2b1f" : "#5c4632";
      b.globalAlpha = 0.6;
      b.fillStyle = r() < 0.5 ? "#8a8a8a" : "#9a9a9a";
      wrap((dx, dy) => {
        g.beginPath();
        g.arc(x + dx, y + dy, rad, 0, Math.PI * 2);
        g.fill();
        b.beginPath();
        b.arc(x + dx, y + dy, rad, 0, Math.PI * 2);
        b.fill();
      });
    }
    // shredded bark: thin slivers, every which way
    for (let i = 0; i < 1400; i++) {
      const x = r() * N;
      const y = r() * N;
      const len = 8 + r() * 30;
      const w = 1.5 + r() * 4;
      const a = r() * Math.PI;
      g.globalAlpha = 0.85;
      g.fillStyle = S.bark[Math.floor(r() * S.bark.length)];
      b.globalAlpha = 0.9;
      b.fillStyle = "#b4b4b4";
      wrap((dx, dy) => {
        for (const [c, fill] of [[g, true], [b, false]] as const) {
          c.save();
          c.translate(x + dx, y + dy);
          c.rotate(a);
          c.fillRect(-len / 2, -w / 2, len, w);
          if (fill) {
            c.globalAlpha = 0.35;
            c.fillStyle = "#2a1d14";
            c.fillRect(-len / 2, w / 4, len, w / 4);
          }
          c.restore();
        }
      });
    }
    // small stones, with a highlight
    for (let i = 0; i < 160; i++) {
      const x = r() * N;
      const y = r() * N;
      const rx = 2 + r() * 6;
      const ry = rx * (0.6 + r() * 0.4);
      const a = r() * Math.PI;
      const col = S.stone[Math.floor(r() * S.stone.length)];
      wrap((dx, dy) => {
        g.globalAlpha = 1;
        g.fillStyle = col;
        g.beginPath();
        g.ellipse(x + dx, y + dy, rx, ry, a, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = 0.15;
        g.fillStyle = "#ffffff";
        g.beginPath();
        g.ellipse(x + dx - rx * 0.25, y + dy - ry * 0.25, rx * 0.4, ry * 0.35, a, 0, Math.PI * 2);
        g.fill();
        b.globalAlpha = 1;
        b.fillStyle = "#e0e0e0";
        b.beginPath();
        b.ellipse(x + dx, y + dy, rx, ry, a, 0, Math.PI * 2);
        b.fill();
      });
    }
    const tex = (c: HTMLCanvasElement, color: boolean) => {
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1 / S.tile, 1 / S.tile);
      t.anisotropy = 8;
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    soilMaps = { map: tex(cv, true), bump: tex(bv, false) };
  }
  return new THREE.MeshLambertMaterial({ map: soilMaps.map, bumpMap: soilMaps.bump, bumpScale: 2 });
};
