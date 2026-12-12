"""The Tree Box's plants (TREE_BOX.birch and TREE_BOX.plants in plan.ts; Collin 2026-12-12).

Grown in Blender by the 3D asset library's own machinery (3d-asset-library/blender/build: flora.py, tree.py),
so each is the library's species: the same space-colonised branching, pipe-model girths, twigs, leaves or
needle sprays and bark. The birch is regrown to fit the Tree Box: a clear trunk up through the grate's
opening, no branch or leaf near the grate, and the crown held back from the roof guard until it is well over
the guard's top. The shrubs are only resized.

Run by tools/build-treebox-plants.mjs, which passes each plant (from plan.ts) as JSON after "--". Writes, next to the
given output path:
  <out>.bin   the branches (positions, normals, bark coordinates, girth, triangles), one leaf's mesh, and a
              3x4 matrix per leaf (leaf -> flyover feet)
  <out>.json  the layout of the .bin and the clearance check
  <out>-leaf.png  the library's leaf material baked onto the leaf's UVs
"""
import json
import math
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

FIT = json.loads(sys.argv[sys.argv.index("--") + 1])
sys.path.insert(0, FIT["library"])
import flora as F  # noqa: E402
import tree as T  # noqa: E402

FT = 0.3048
FITTED = "guard" in FIT
if FITTED:
    gz = FIT["grate"]  # the grate's top over the soil (m)
    nx, ny = FIT["guard"]["n"]  # toward the roof guard, horizontal (Blender x, y)
    g_at = FIT["guard"]["d"]  # the guard's line from the trunk (m)
    g_top = FIT["guard"]["top"]  # its top over the soil (m)
    g_clear = FIT["guardClear"]
    gr_clear = FIT["grateClear"]


def forbidden(p, margin):
    """Inside the space kept clear: over the grate, below the crown's floor; or near the guard, up to
    guardClear over its top."""
    if p.z < gz + gr_clear + margin:
        return True
    if p.x * nx + p.y * ny > g_at - g_clear - margin and p.z < g_top + g_clear + margin:
        return True
    return False


# --- the fit, wrapped round the library's growing steps --------------------------------
_crown = T._crown_points
_grow = T._grow
_twigs = T._add_twigs
_leaves = T._leaves
trunk_n = [0]


def crown_points(rng, n, bole, height, spread, shape=None):
    return [p for p in _crown(rng, n, bole, height, spread, shape) if not forbidden(Vector(p), 0.3)]


def grow(seed, height, spread, bole, **kw):
    pos, parent = _grow(seed, height, spread, bole, **kw)
    # the clear trunk: the first chain, up to the bole; held near plumb so it stays in the grate's opening
    k = 0
    while k + 1 < len(pos) and parent[k + 1] == k and pos[k + 1].z <= bole + 1e-6:
        k += 1
    for i in range(k + 1):
        pos[i] = Vector((pos[i].x * FIT["plumb"], pos[i].y * FIT["plumb"], pos[i].z))
    trunk_n[0] = k + 1
    keep, remap = [], {}
    for i, p in enumerate(pos):
        ok = i <= k or (parent[i] in remap and not forbidden(p, 0.25))
        if ok:
            remap[i] = len(keep)
            keep.append(i)
    print(f"FIT pruned {len(pos) - len(keep)} of {len(pos)} nodes")
    return [pos[i] for i in keep], [remap[parent[i]] if parent[i] >= 0 else -1 for i in keep]


def add_twigs(rng, pos, parent, rad, **kw):
    n0 = len(pos)
    _twigs(rng, pos, parent, rad, **kw)
    trip = [(pos[j:j + 3], parent[j], rad[j:j + 3]) for j in range(n0, len(pos), 3)]
    del pos[n0:], parent[n0:], rad[n0:]
    dropped = 0
    for ps, par, rs in trip:
        if any(forbidden(p, 0.05) for p in ps):
            dropped += 1
            continue
        b = len(pos)
        pos += ps
        parent += [par, b, b + 1]
        rad += rs
    print(f"FIT dropped {dropped} of {len(trip)} twigs")


def leaves(rng, pos, parent, rad, **kw):
    at, axis, up = _leaves(rng, pos, parent, rad, **kw)
    k = [i for i, p in enumerate(at) if not forbidden(p, 0.1)]
    print(f"FIT dropped {len(at) - len(k)} of {len(at)} leaves")
    return [at[i] for i in k], [axis[i] for i in k], [up[i] for i in k]


if FITTED:
    T._crown_points, T._grow, T._add_twigs, T._leaves = crown_points, grow, add_twigs, leaves

# the species, sized for the Tree Box
KEY = FIT["species"]
sp = F.SPECIES[KEY]
sp.update({k: FIT[k] for k in ("seed", "height", "spread", "bole", "trunk") if k in FIT})
if FITTED:
    sp["grow"] = {**sp["grow"], "shape": {**sp["grow"].get("shape", {}), "z0": FIT["bole"]}}

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
scene = bpy.context.scene
obj = F.build(scene, KEY)
leaf_obj = bpy.data.objects[f"{obj.name} Leaf"]
scene.collection.objects.link(leaf_obj)
leaf_obj.location = (0, 0, -100)  # out of the way; only its instances count

# --- read the evaluated tree --------------------------------------------------------------
dg = bpy.context.evaluated_depsgraph_get()
ev = obj.evaluated_get(dg)
me = ev.to_mesh()
me.calc_loop_triangles()
nv = len(me.vertices)
co = np.empty(nv * 3, np.float32)
me.vertices.foreach_get("co", co)
nrm = np.empty(nv * 3, np.float32)
me.vertex_normals.foreach_get("vector", nrm)
bark = np.empty(nv * 3, np.float32)
me.attributes["bark_co"].data.foreach_get("vector", bark)
girth = np.empty(nv, np.float32)
me.attributes["girth"].data.foreach_get("value", girth)
tri = np.empty(len(me.loop_triangles) * 3, np.uint32)
me.loop_triangles.foreach_get("vertices", tri)

C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))  # Blender z up -> three y up
S = Matrix.Scale(1 / FT, 4)  # m -> ft


def to_three(a):
    a = a.reshape(-1, 3)
    return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1).astype(np.float32).ravel()


pos_ft = to_three(co) / FT
nrm_t = to_three(nrm)

# every leaf instance: leaf (its own metres) -> flyover feet about the trunk's foot
mats = []
for inst in dg.object_instances:
    if inst.is_instance and inst.parent and inst.parent.original == obj:
        m = C @ S @ inst.matrix_world
        mats.extend([m[r][c] for r in range(3) for c in range(4)])
inst_n = len(mats) // 12
mats = np.array(mats, np.float32)

# the leaf: per triangle corner, positions, normals, uvs (it is small)
lm = leaf_obj.data
lm.calc_loop_triangles()
uvl = lm.uv_layers.active.data
lp, ln, lu = [], [], []
for t in lm.loop_triangles:
    for li in t.loops:
        v = lm.loops[li].vertex_index
        lp.extend(lm.vertices[v].co)
        ln.extend(t.normal if not t.use_smooth else lm.loops[li].normal)
        lu.extend(uvl[li].uv)
lp, ln, lu = (np.array(a, np.float32) for a in (lp, ln, lu))

# --- the clearance check (the fitted tree) ------------------------------------------------------------------
pts = co.reshape(-1, 3)
check = {"branchVerts": nv, "triangles": len(tri) // 3, "leaves": inst_n, "heightFt": float(pts[:, 2].max() / FT),
         "spreadFt": float(2 * np.hypot(pts[:, 0], pts[:, 1]).max() / FT)}
if FITTED:
    r_h = np.hypot(pts[:, 0], pts[:, 1])
    low = pts[:, 2] < gz + 0.05
    trunk_r_at_grate = float(r_h[low & (pts[:, 2] > gz - 0.3)].max()) if np.any(low & (pts[:, 2] > gz - 0.3)) else 0.0
    not_trunk = girth < FIT["trunk"] * 0.5
    toward = pts[:, 0] * nx + pts[:, 1] * ny
    near_guard = (toward > g_at - g_clear) & (pts[:, 2] < g_top + g_clear)
    leaf_o = mats.reshape(-1, 3, 4)[:, :, 3] * FT  # leaf origins, three feet -> metres (x, y up, z)
    lo_b = np.stack([leaf_o[:, 0], -leaf_o[:, 2], leaf_o[:, 1]], 1)
    check |= {
        "branchVerts": nv,
        "triangles": len(tri) // 3,
        "leaves": inst_n,
        "trunkRadiusAtGrateFt": trunk_r_at_grate / FT,
        "holeRadiusFt": FIT["holeR"] / FT,
        "lowestBranchFt": float(pts[not_trunk, 2].min() / FT) if np.any(not_trunk) else None,
        "branchVertsNearGuard": int(np.count_nonzero(near_guard & not_trunk)),
        "lowestLeafFt": float(lo_b[:, 2].min() / FT),
        "leavesNearGuard": int(np.count_nonzero((lo_b[:, 0] * nx + lo_b[:, 1] * ny > g_at - g_clear) & (lo_b[:, 2] < g_top + g_clear))),
        "heightFt": float(pts[:, 2].max() / FT),
        "spreadFt": float(2 * r_h.max() / FT),
    }
print("CHECK " + json.dumps(check))

# --- bake the leaf material onto the leaf's UVs --------------------------------------------
img = bpy.data.images.new("leaf", FIT["leafPx"], FIT["leafPx"], alpha=False)
mat = bpy.data.materials.get(f"{obj.name} Leaf") or bpy.data.materials[f"{obj.name} Needles"]
leaf_obj.data.materials.clear()
leaf_obj.data.materials.append(mat)
nt = mat.node_tree
tex = nt.nodes.new("ShaderNodeTexImage")
tex.image = img
nt.nodes.active = tex
scene.render.engine = "CYCLES"
scene.cycles.samples = 16
scene.cycles.device = "CPU"
for o in scene.objects:
    o.select_set(False)
leaf_obj.select_set(True)
bpy.context.view_layer.objects.active = leaf_obj
leaf_obj.location = (0, 0, 0)
bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, margin=8)
img.filepath_raw = FIT["out"] + "-leaf.png"
img.file_format = "PNG"
img.save()

# --- write ------------------------------------------------------------------------------------
parts = [("pos", pos_ft), ("normal", nrm_t), ("bark", bark), ("girth", girth), ("index", tri),
         ("leafPos", lp), ("leafNormal", ln), ("leafUv", lu), ("leaves", mats)]
layout, off = {}, 0
with open(FIT["out"] + ".bin", "wb") as f:
    for k, a in parts:
        b = a.tobytes()
        layout[k] = {"offset": off, "length": a.size, "type": "uint32" if a.dtype == np.uint32 else "float32"}
        f.write(b)
        off += len(b)
with open(FIT["out"] + ".json", "w") as f:
    json.dump({"layout": layout, "check": check, "fit": FIT}, f, indent=1)
print("WROTE", FIT["out"], off, "bytes")
