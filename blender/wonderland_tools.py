bl_info = {
    "name": "Christmas Wonderland Tools",
    "author": "Christmas Wonderland",
    "version": (1, 0, 0),
    "blender": (4, 2, 0),
    "location": "3D Viewport > Sidebar (N) > Wonderland",
    "description": "Export the current .blend to the Christmas Wonderland app (assets/models) and refresh its manifest.",
    "category": "Import-Export",
}

"""
Workflow
--------
1. Open a source file, e.g. assets/source/districts/workshop.blend
2. Edit anything inside the "Wonderland" collection (objects outside it, like the preview camera, are ignored).
3. Sidebar (N) > Wonderland > Export to Wonderland
   -> writes assets/models/districts/workshop.glb and updates assets/models/manifest.json
4. In the browser, https://localhost/wonderland?live=1 picks up the change within a few seconds.

Naming conventions the app understands
--------------------------------------
Materials: "Window..." (glows at night), "Lantern...", "Bulb #rrggbb" (twinkles, Studio brightness).
Empties:   "Glow_<rrggbb>_<size>_<glow|lamp>" (light halo), "Smoke" (chimney smoke).
Nodes:     "Spin_Y_*", "Spin_Z_*" (rotate), "Swing_*" (sway).
Units: 1 Blender unit = 1 metre. The district's front faces -Y in Blender (toward the plaza in the app).
"""

import datetime
import hashlib
import json
import os
import webbrowser

import bpy

EXPORT_COLLECTION = "Wonderland"
APP_URL = "https://localhost/wonderland?live=1"


def project_root(start=None):
    d = os.path.dirname(start or bpy.data.filepath)
    while d and d != os.path.dirname(d):
        if os.path.isfile(os.path.join(d, "docker-compose.yml")) and os.path.isdir(os.path.join(d, "assets")):
            return d
        d = os.path.dirname(d)
    return None


def target_for(blend_path, root):
    src = os.path.join(root, "assets", "source")
    rel = os.path.relpath(blend_path, src)
    if rel.startswith(".."):
        return None
    return os.path.join(root, "assets", "models", os.path.splitext(rel)[0] + ".glb")


def write_manifest(root):
    models = os.path.join(root, "assets", "models")
    files = {}
    for dirpath, _, names in os.walk(models):
        for n in sorted(names):
            if n.lower().endswith(".glb"):
                p = os.path.join(dirpath, n)
                with open(p, "rb") as f:
                    files[os.path.relpath(p, models).replace(os.sep, "/")] = hashlib.sha1(f.read()).hexdigest()[:12]
    manifest = {"generated": datetime.datetime.now().isoformat(timespec="seconds"), "files": dict(sorted(files.items()))}
    with open(os.path.join(models, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    return manifest


def _find_layer_collection(layer, name):
    if layer.collection.name == name:
        return layer
    for child in layer.children:
        hit = _find_layer_collection(child, name)
        if hit:
            return hit
    return None


def export_glb(out_path, context=None):
    """Export the "Wonderland" collection (or the whole visible scene) to a GLB file."""
    context = context or bpy.context
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    kwargs = dict(
        filepath=out_path, export_format="GLB", export_yup=True, export_apply=True, export_extras=True,
        export_cameras=False, export_lights=False, export_animations=True, use_visible=False,
    )
    layer = _find_layer_collection(context.view_layer.layer_collection, EXPORT_COLLECTION)
    if layer:
        context.view_layer.active_layer_collection = layer
        kwargs.update(use_active_collection=True, use_active_collection_with_nested=True)
    # Only pass options this Blender version knows about.
    known = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
    bpy.ops.export_scene.gltf(**{k: v for k, v in kwargs.items() if k in known})


class WONDERLAND_OT_export(bpy.types.Operator):
    bl_idname = "wonderland.export"
    bl_label = "Export to Wonderland"
    bl_description = "Write this file's Wonderland collection to assets/models and update the manifest"

    def execute(self, context):
        if not bpy.data.filepath:
            self.report({"ERROR"}, "Save the .blend inside assets/source first.")
            return {"CANCELLED"}
        root = project_root()
        out = root and target_for(bpy.data.filepath, root)
        if not out:
            self.report({"ERROR"}, "This .blend must live under <project>/assets/source/.")
            return {"CANCELLED"}
        export_glb(out, context)
        write_manifest(root)
        self.report({"INFO"}, f"Exported {os.path.relpath(out, root)}")
        return {"FINISHED"}


class WONDERLAND_OT_remove(bpy.types.Operator):
    bl_idname = "wonderland.remove_export"
    bl_label = "Use built-in version"
    bl_description = "Delete this file's exported GLB so the app falls back to its built-in (procedural) version"

    def execute(self, context):
        root = project_root()
        out = root and target_for(bpy.data.filepath, root)
        if out and os.path.exists(out):
            os.remove(out)
            write_manifest(root)
            self.report({"INFO"}, "Removed export; the app will use its built-in version.")
        return {"FINISHED"}


class WONDERLAND_OT_open_app(bpy.types.Operator):
    bl_idname = "wonderland.open_app"
    bl_label = "Open Wonderland (live)"

    def execute(self, context):
        webbrowser.open(APP_URL)
        return {"FINISHED"}


class WONDERLAND_PT_panel(bpy.types.Panel):
    bl_label = "Christmas Wonderland"
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "Wonderland"

    def draw(self, context):
        col = self.layout.column(align=True)
        root = project_root() if bpy.data.filepath else None
        out = root and target_for(bpy.data.filepath, root)
        if out:
            col.label(text="Exports to:")
            col.label(text=os.path.relpath(out, root).replace(os.sep, "/"), icon="EXPORT")
            col.label(text="Exported" if os.path.exists(out) else "Not exported yet (app uses built-in)",
                      icon="CHECKMARK" if os.path.exists(out) else "INFO")
        else:
            col.label(text="Open a file from assets/source", icon="ERROR")
        if not bpy.data.collections.get(EXPORT_COLLECTION):
            col.label(text="No 'Wonderland' collection: exporting everything", icon="INFO")
        col.separator()
        col.operator("wonderland.export", icon="EXPORT")
        col.operator("wonderland.remove_export", icon="TRASH")
        col.operator("wonderland.open_app", icon="URL")


classes = (WONDERLAND_OT_export, WONDERLAND_OT_remove, WONDERLAND_OT_open_app, WONDERLAND_PT_panel)


def register():
    for c in classes:
        bpy.utils.register_class(c)


def unregister():
    for c in reversed(classes):
        bpy.utils.unregister_class(c)


if __name__ == "__main__":
    register()
