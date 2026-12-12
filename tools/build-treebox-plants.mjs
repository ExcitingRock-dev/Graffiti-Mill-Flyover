// Grows the Tree Box's plants in Blender (blender/treebox_plants.py) from the
// numbers in plan.ts (TREE_BOX.birch, fitted to the grate and the roof guard;
// TREE_BOX.plants.kinds), into public/trees/. Usage:
//   node tools/build-treebox-plants.mjs [birch|juniper|boxwood ...]
import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BLENDER = "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe";
const LIBRARY = "C:/Users/colli/Videos/3d-asset-library/blender/build";
const FT = 0.3048;

// plan.ts as a plain module
const tmp = resolve(root, "out/plan-bundle.mjs");
await build({ entryPoints: [resolve(root, "src/flyover/plan.ts")], bundle: true, format: "esm", platform: "node", outfile: tmp, logLevel: "error" });
const P = await import(pathToFileURL(tmp).href + "?" + Date.now());
const B = P.TREE_BOX.birch;
const soil = P.H.l2 + P.TREE_BOX.wallH - P.TREE_BOX.soilDown;
const { x: hx, z: hz, r: holeR } = P.LIGHT_WELL.hole;
const grateTop = P.WING_ROOF.y + 0.05; // Massing.tsx LightWell

// the roof guard nearest the trunk: on a guarded edge of the wing's outline
// (every edge but the closing one, against the main building), set in by
// WING_ROOF.guardIn
const poly = P.WING_POLY;
let best = null;
for (let i = 0; i < poly.length - 1; i++) {
  const [ax, az] = poly[i];
  const [bx, bz] = poly[i + 1];
  const L = Math.hypot(bx - ax, bz - az);
  const ux = (bx - ax) / L, uz = (bz - az) / L;
  const t = Math.max(0, Math.min(L, (hx - ax) * ux + (hz - az) * uz));
  const px = ax + ux * t, pz = az + uz * t;
  const d = Math.hypot(px - hx, pz - hz);
  if (!best || d < best.d) best = { d, nx: (px - hx) / d, nz: (pz - hz) / d, edge: i };
}
const guardD = best.d - P.WING_ROOF.guardIn;
console.log(`guard: edge ${best.edge}, ${guardD.toFixed(2)} ft from the trunk; soil ${soil.toFixed(2)}, grate ${grateTop}`);

mkdirSync(resolve(root, "public/trees"), { recursive: true });
const birch = {
  species: "paper-birch",
  library: LIBRARY,
  out: resolve(root, "public", B.file).replace(/\\/g, "/"),
  seed: B.seed,
  height: B.height * FT,
  spread: B.spread * FT,
  bole: B.bole * FT,
  trunk: B.trunkR * FT,
  plumb: B.plumb,
  grate: (grateTop - soil) * FT,
  grateClear: B.grateClear * FT,
  // Blender's y is the flyover's -z
  guard: { n: [best.nx, -best.nz], d: guardD * FT, top: (P.WING_ROOF.guardTop - soil) * FT },
  guardClear: B.guardClear * FT,
  holeR: holeR * FT,
  leafPx: B.leafPx,
};
const plants = { birch };
for (const [k, v] of Object.entries(P.TREE_BOX.plants.kinds))
  plants[k] = {
    species: v.species,
    library: LIBRARY,
    out: resolve(root, "public", v.file).replace(/\\/g, "/"),
    seed: v.seed,
    height: v.height * FT,
    spread: v.spread * FT,
    leafPx: v.leafPx,
  };
const want = process.argv.slice(2);
for (const [k, fit] of Object.entries(plants)) {
  if (want.length && !want.includes(k)) continue;
  console.log("--", k);
  const r = spawnSync(BLENDER, ["--background", "--factory-startup", "--python", resolve(root, "blender/treebox_plants.py"), "--", JSON.stringify(fit)], {
    encoding: "utf8",
    maxBuffer: 1 << 26,
  });
  const lines = (r.stdout + r.stderr).split(/\r?\n/).filter((l) => /^(FIT|CHECK|WROTE|TREE|Error|Traceback|  File|\w+Error)/.test(l));
  console.log(lines.join("\n"));
  if (r.status !== 0) process.exit(r.status ?? 1);
}
