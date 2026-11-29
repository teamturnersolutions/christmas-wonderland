"""
Build editable Blender source files from the app's procedural GLB exports.

    blender -b --factory-startup -P blender/setup_sources.py -- [--force] [--no-render] [--only districts/workshop]

For every assets/procedural/<category>/<name>.glb this creates assets/source/<category>/<name>.blend
(never overwriting an existing file unless --force), with:
  - the model inside a "Wonderland" collection (the part that gets exported back to the app)
  - a "_preview" collection with an isometric camera and moonlight matching the app (not exported)
It also renders assets/previews/<category>_<name>.png and builds assets/source/wonderland_layout.blend,
which links every district at its in-app position (linked, so it updates when you edit the sources).
"""
import json
import math
import os
import sys

import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PROC = os.path.join(ROOT, "assets", "procedural")
SRC = os.path.join(ROOT, "assets", "source")
PREV = os.path.join(ROOT, "assets", "previews")
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
FORCE = "--force" in ARGS
RENDER = "--no-render" not in ARGS
ONLY = ARGS[ARGS.index("--only") + 1] if "--only" in ARGS else None


def log(msg):
    print(f"[wonderland] {msg}", flush=True)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_engine(scene):
    items = [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
    for e in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT", "BLENDER_WORKBENCH"):
        if e in items:
            scene.render.engine = e
            break
    for attr, val in (("taa_render_samples", 16),):
        if hasattr(scene, "eevee") and hasattr(scene.eevee, attr):
            setattr(scene.eevee, attr, val)


def new_collection(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c


def import_glb(path, coll):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        coll.objects.link(o)
    return new


def world_bounds(objs):
    lo = Vector((1e9, 1e9, 1e9))
    hi = Vector((-1e9, -1e9, -1e9))
    for o in objs:
        if o.type != "MESH":
            continue
        for corner in o.bound_box:
            p = o.matrix_world @ Vector(corner)
            lo = Vector((min(lo.x, p.x), min(lo.y, p.y), min(lo.z, p.z)))
            hi = Vector((max(hi.x, p.x), max(hi.y, p.y), max(hi.z, p.z)))
    if lo.x > hi.x:
        return Vector((0, 0, 0)), 4.0
    return (lo + hi) / 2, max(hi.x - lo.x, hi.y - lo.y, (hi.z - lo.z) * 1.4)


def add_preview_rig(center, size, night=True):
    scene = bpy.context.scene
    coll = new_collection("_preview")
    world = bpy.data.worlds.new("Wonderland Sky")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.03, 0.06, 0.14, 1) if night else (0.55, 0.7, 0.85, 1)
        bg.inputs[1].default_value = 1.2
    scene.world = world

    moon = bpy.data.objects.new("Moonlight", bpy.data.lights.new("Moonlight", "SUN"))
    moon.data.energy = 2.2 if night else 4
    moon.data.color = (0.75, 0.82, 1.0) if night else (1.0, 0.95, 0.85)
    moon.rotation_euler = (math.radians(50), 0, math.radians(35))
    coll.objects.link(moon)
    fill = bpy.data.objects.new("Snow bounce", bpy.data.lights.new("Snow bounce", "SUN"))
    fill.data.energy = 0.8
    fill.rotation_euler = (math.radians(-140), 0, math.radians(-30))
    coll.objects.link(fill)

    cam_data = bpy.data.cameras.new("Wonderland Iso")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = size * 1.35
    cam_data.clip_end = 1000
    cam = bpy.data.objects.new("Wonderland Iso", cam_data)
    # Same view as the app: three.js offset (30, 30, 30) -> Blender (30, -30, 30).
    direction = Vector((1, -1, 1)).normalized()
    cam.location = center + direction * (size * 3 + 20)
    cam.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
    coll.objects.link(cam)
    scene.camera = cam

    scene.render.resolution_x, scene.render.resolution_y = 1280, 800
    scene.unit_settings.system = "METRIC"
    set_engine(scene)
    return coll


def render(path):
    if not RENDER:
        return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.context.scene.render.filepath = path
    try:
        bpy.ops.render.render(write_still=True)
        log(f"rendered {os.path.relpath(path, ROOT)}")
    except Exception as e:  # EEVEE may be unavailable headless; fall back to Workbench
        log(f"render failed with {bpy.context.scene.render.engine} ({e}); retrying with Workbench")
        bpy.context.scene.render.engine = "BLENDER_WORKBENCH"
        bpy.ops.render.render(write_still=True)


def build_source(glb, rel):
    blend = os.path.join(SRC, rel + ".blend")
    if os.path.exists(blend) and not FORCE:
        log(f"keep existing {os.path.relpath(blend, ROOT)} (use --force to rebuild)")
        return blend
    reset()
    coll = new_collection("Wonderland")
    objs = import_glb(glb, coll)
    center, size = world_bounds(objs)
    add_preview_rig(center, size)
    os.makedirs(os.path.dirname(blend), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=blend)
    log(f"created {os.path.relpath(blend, ROOT)} ({len(objs)} objects)")
    render(os.path.join(PREV, rel.replace("/", "_") + ".png"))
    return blend


def link_collection(blend, name="Wonderland"):
    with bpy.data.libraries.load(blend, link=True, relative=True) as (src, dst):
        dst.collections = [c for c in src.collections if c == name]
    return dst.collections[0] if dst.collections else None


def build_layout():
    layout_path = os.path.join(PROC, "layout.json")
    if not os.path.exists(layout_path):
        log("no layout.json; skipping layout scene")
        return
    with open(layout_path, encoding="utf-8") as f:
        layout = json.load(f)
    reset()
    out = os.path.join(SRC, "wonderland_layout.blend")
    os.makedirs(SRC, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=out)  # save first so relative library paths resolve
    scene = bpy.context.scene
    town = new_collection("Town (linked, edit the source files)")

    def place(name, blend, x=0.0, z=0.0, rot=0.0):
        coll = link_collection(blend)
        if not coll:
            log(f"no Wonderland collection in {blend}")
            return
        inst = bpy.data.objects.new(name, None)
        inst.instance_type = "COLLECTION"
        inst.instance_collection = coll
        inst.location = (x, -z, 0)          # three.js (x, z) -> Blender (x, -z)
        inst.rotation_euler = (0, 0, rot)   # three.js Y rotation == Blender Z rotation
        town.objects.link(inst)

    ground = os.path.join(SRC, "environment", "ground.blend")
    if os.path.exists(ground):
        place("ground", ground)
    for d in layout["districts"]:
        blend = os.path.join(SRC, "districts", d["id"] + ".blend")
        if os.path.exists(blend):
            place(d["id"], blend, d["position"][0], d["position"][1], d["rotationY"])
    # A few elves on the plaza for scale.
    chars = sorted(f for f in os.listdir(os.path.join(SRC, "characters")) if f.endswith(".blend")) if os.path.isdir(os.path.join(SRC, "characters")) else []
    for i, f in enumerate(chars):
        a = i / max(1, len(chars)) * math.tau
        place(f[:-6], os.path.join(SRC, "characters", f), math.cos(a) * 6.2, math.sin(a) * 6.2, -a)

    add_preview_rig(Vector((0, 0, 0)), 62)
    bpy.ops.wm.save_as_mainfile(filepath=out)
    log(f"created {os.path.relpath(out, ROOT)}")
    render(os.path.join(PREV, "wonderland_layout.png"))


def main():
    if not os.path.isdir(PROC):
        log(f"nothing to do: {PROC} does not exist. Run scripts/export-procedural.ps1 first.")
        return
    for dirpath, _, names in os.walk(PROC):
        for n in sorted(names):
            if not n.endswith(".glb"):
                continue
            rel = os.path.relpath(os.path.join(dirpath, n), PROC)[:-4].replace(os.sep, "/")
            if ONLY and rel != ONLY:
                continue
            build_source(os.path.join(dirpath, n), rel)
    if not ONLY:
        build_layout()
    log("done")


main()
