"""Collects the procedural world as GLB files from the running app (run by scripts/export-procedural.ps1)."""
import base64
import json
import os
import sys

from playwright.sync_api import sync_playwright

BASE = sys.argv[1]
OUT = sys.argv[2]

with sync_playwright() as p:
    browser = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    # The app's own local certificate; this headless browser doesn't have the household root CA installed.
    page = browser.new_page(ignore_https_errors=True, bypass_csp=True, viewport={"width": 1280, "height": 800})
    page.on("pageerror", lambda e: print(f"[page error] {e}"))
    page.add_init_script("localStorage.setItem('cw.quality','high'); localStorage.setItem('cw.worldHelpSeen','1')")
    page.goto(f"{BASE}/wonderland?export=1")
    page.wait_for_function("window.__cwExport && window.__cwExport.done", timeout=180_000)
    result = page.evaluate("window.__cwExport")
    browser.close()

for err in result.get("errors") or []:
    print(f"[warn] {err}")
for rel, data in sorted(result["files"].items()):
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    raw = base64.b64decode(data)
    with open(path, "wb") as f:
        f.write(raw)
    print(f"wrote {rel} ({len(raw) // 1024} KB)")
print(json.dumps({"count": len(result["files"])}))
