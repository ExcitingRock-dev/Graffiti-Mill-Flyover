import * as THREE from "three";

// Precast concrete for 3D faces, matched to the colorized elevations' precast
// (mean rgb 177/176/171, soft mottling, sparse dark speckle). UVs in feet.
export const CONCRETE = {
  tileFt: 16,
  pxPerFt: 32,
};
type Look = {
  base: [number, number, number];
  mottles: number;
  mottleAlpha: number;
  speckles: number;
  seed: number;
  // short dashes like the sheets' concrete hatch, as well as dots
  dashes?: number;
};
// wall = the New Precast Structure's walls; roof = lighter, calmer, like the
// light precast with sparse speckle on the main block's west face (Collin 2026-11-26)
export const CONCRETE_LOOKS = {
  wall: { base: [184, 183, 178], mottles: 420, mottleAlpha: 1, speckles: 2600, seed: 3 },
  roof: { base: [206, 205, 200], mottles: 260, mottleAlpha: 0.6, speckles: 1500, seed: 4 },
  // the main west face's cast concrete band (WEST_CONCRETE): the drawing's
  // color and speckle (its base lifted so the lit face reads like the
  // unlit drawing), slightly rough (concreteBumpTexture)
  westBand: { base: [226, 225, 219], mottles: 320, mottleAlpha: 0.8, speckles: 2400, seed: 5, dashes: 900 },
  // the poured ramp along the wing (WEST_RAMP): light, calm, flat-finished
  ramp: { base: [214, 212, 205], mottles: 260, mottleAlpha: 0.5, speckles: 1400, seed: 6 },
  // the wing's old floors (WING_INTERIOR): smoothed, worn, almost tan, with
  // the patchy patina of age and little speckle (Collin 2026-11-29)
  oldFloor: { base: [200, 184, 154], mottles: 620, mottleAlpha: 1.6, speckles: 500, seed: 7 },
  // the Tree Box's new cast-in-place basin (TREE_BOX): fresh, even gray
  basin: { base: [201, 200, 195], mottles: 220, mottleAlpha: 0.5, speckles: 1700, seed: 8 },
} satisfies Record<string, Look>;
export type ConcreteLook = keyof typeof CONCRETE_LOOKS;

const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const canvases: Partial<Record<ConcreteLook, HTMLCanvasElement>> = {};
const bumps: Partial<Record<ConcreteLook, HTMLCanvasElement>> = {};
const getCanvas = (look: ConcreteLook) => {
  const cached = canvases[look];
  if (cached) return cached;
  const c = { ...CONCRETE, ...(CONCRETE_LOOKS[look] as Look) };
  const N = c.tileFt * c.pxPerFt;
  const cv = document.createElement("canvas");
  cv.width = cv.height = N;
  const g = cv.getContext("2d")!;
  // the bump map: mid gray is the surface, darker is lower
  const bv = document.createElement("canvas");
  bv.width = bv.height = N;
  const bg = bv.getContext("2d")!;
  const grain = bg.createImageData(N, N);
  const grand = rng(c.seed + 100);
  for (let i = 0; i < N * N; i++) {
    const v = 128 + (grand() - 0.5) * 70;
    grain.data[i * 4] = grain.data[i * 4 + 1] = grain.data[i * 4 + 2] = v;
    grain.data[i * 4 + 3] = 255;
  }
  bg.putImageData(grain, 0, 0);
  const rand = rng(c.seed);
  g.fillStyle = `rgb(${c.base.join(",")})`;
  g.fillRect(0, 0, N, N);
  // drawn at the tile's edges too, so it repeats without seams
  const wrapped = (x: number, y: number, r: number, draw: (x: number, y: number) => void) => {
    for (const dx of [-N, 0, N])
      for (const dy of [-N, 0, N]) {
        const cx = x + dx;
        const cy = y + dy;
        if (cx + r < 0 || cx - r > N || cy + r < 0 || cy - r > N) continue;
        draw(cx, cy);
      }
  };
  for (let i = 0; i < c.mottles; i++) {
    const r = 6 + rand() * 26;
    const v = rand() < 0.5 ? "90,88,82" : "235,233,228";
    const a = (0.025 + rand() * 0.035) * c.mottleAlpha;
    wrapped(rand() * N, rand() * N, r, (x, y) => {
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(${v},${a})`);
      grad.addColorStop(1, `rgba(${v},0)`);
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
      // soft swells and dips where the color mottles
      const bgrad = bg.createRadialGradient(x, y, 0, x, y, r);
      const bvv = v === "90,88,82" ? "0,0,0" : "255,255,255";
      bgrad.addColorStop(0, `rgba(${bvv},${a * 2})`);
      bgrad.addColorStop(1, `rgba(${bvv},0)`);
      bg.fillStyle = bgrad;
      bg.fillRect(x - r, y - r, 2 * r, 2 * r);
    });
  }
  for (let i = 0; i < c.speckles; i++) {
    const s = rand() < 0.85 ? 1 : 2;
    g.fillStyle = `rgba(80,78,74,${0.25 + rand() * 0.4})`;
    wrapped(rand() * N, rand() * N, s, (x, y) => {
      g.fillRect(x, y, s, s);
      // each speckle a small pit
      bg.fillStyle = "rgba(0,0,0,0.75)";
      bg.fillRect(x, y, s, s);
    });
  }
  // short dashes, at random angles, like the sheet's hatch
  for (let i = 0; i < (c.dashes ?? 0); i++) {
    const len = 2 + rand() * 4;
    const ang = rand() * Math.PI;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;
    const alpha = 0.3 + rand() * 0.35;
    wrapped(rand() * N, rand() * N, len, (x, y) => {
      for (const [ctx, style] of [
        [g, `rgba(120,118,114,${alpha})`],
        [bg, "rgba(0,0,0,0.6)"],
      ] as const) {
        ctx.strokeStyle = style;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + dx, y + dy);
        ctx.stroke();
      }
    });
  }
  canvases[look] = cv;
  bumps[look] = bv;
  return cv;
};

// the look's bump map (same tiling as concreteTexture): fine grain, pitted
// speckle, soft swells
export const concreteBumpTexture = (look: ConcreteLook = "wall") => {
  getCanvas(look);
  const t = new THREE.CanvasTexture(bumps[look]!);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.repeat.set(1 / CONCRETE.tileFt, 1 / CONCRETE.tileFt);
  return t;
};

export const concreteTexture = (look: ConcreteLook = "wall") => {
  const t = new THREE.CanvasTexture(getCanvas(look));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.repeat.set(1 / CONCRETE.tileFt, 1 / CONCRETE.tileFt);
  return t;
};
