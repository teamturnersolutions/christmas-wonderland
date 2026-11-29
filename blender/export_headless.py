"""Round-trip check: export one source .blend through the Wonderland add-on code (headless)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__))))
import bpy  # noqa: E402
import wonderland_tools as w  # noqa: E402

root = w.project_root(bpy.data.filepath)
out = w.target_for(bpy.data.filepath, root)
w.export_glb(out)
m = w.write_manifest(root)
print(f"[wonderland] exported {os.path.relpath(out, root)}; manifest has {len(m['files'])} file(s): {list(m['files'])}")
