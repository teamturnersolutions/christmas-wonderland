# Blender MCP: let an AI agent work in your Blender

The **Model Context Protocol (MCP)** lets an AI coding agent (Antigravity, Claude Desktop, Cursor, VS Code…)
call tools in other apps. With **MCP for Blender**, the agent can look at and change the scene in *your running
Blender*: inspect objects, run Python (`bpy`), take viewport screenshots, and import assets. For Christmas
Wonderland it means you can say things like *"make the workshop roof steeper and add icicles"* and watch it
happen in Blender, then export to the app.

```mermaid
flowchart LR
  Agent["AI agent (Antigravity)"] -- "MCP (stdio)" --> Server["MCP for Blender server (uvx mcp-for-blender)"]
  Server -- "TCP localhost:9876" --> Addon["Blender add-on (Sidebar > MCP for Blender)"]
  Addon --> Scene["Your open .blend"]
  Scene -- "Export to Wonderland" --> App["Wonderland app (/models)"]
```

| Piece | What it is | Where |
|---|---|---|
| MCP server | Small Python program the agent starts; translates tool calls into Blender commands | `uvx mcp-for-blender` (downloaded and cached by **uv**) |
| Blender add-on | Listens on `localhost:9876` inside Blender and executes the commands | `%APPDATA%\Blender Foundation\Blender\<version>\scripts\addons\blender_mcp.py` |
| Wonderland Tools add-on | The **Export to Wonderland** button (not MCP; works on its own) | `blender/wonderland_tools.py` → same add-ons folder |
| Agent config | Tells the agent how to start the server | Antigravity: `%USERPROFILE%\.gemini\config\mcp_config.json` |

## Setup (Windows, about 3 minutes)

**Requirements:** Blender 4.2+ (tested with 5.3) and an MCP-capable agent.

1. **Run the setup script** from the project folder:
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\setup-blender.ps1 -ConfigureAntigravity
   ```
   It installs [uv](https://docs.astral.sh/uv/) if needed, installs both Blender add-ons, and adds the
   `blender` server to Antigravity's MCP config (other entries in that file are kept).
   Leave out `-ConfigureAntigravity` to just print the config snippet for another agent.
2. **In Blender:** *Edit › Preferences › Add-ons*, enable **MCP for Blender** and **Christmas Wonderland Tools**
   (restart Blender if they aren't listed yet).
3. **Start the bridge:** in the 3D Viewport press **N** › **MCP for Blender** tab › **Start / Connect MCP Server**.
   It listens on `localhost:9876`. Do this each time you open Blender and want the agent to help.
4. **Reload the agent's MCP servers** (Antigravity: *… › MCP Servers*, or restart). Ask the agent to
   "check the Blender connection"; it should report your Blender version.

### Manual configuration (any MCP client)

```json
{
  "mcpServers": {
    "blender": {
      "command": "C:\\Users\\<you>\\.local\\bin\\uvx.exe",
      "args": ["mcp-for-blender"],
      "env": { "DISABLE_TELEMETRY": "true" }
    }
  }
}
```

On macOS/Linux use `"command": "uvx"` and install the add-on with `uvx mcp-for-blender install-addon`.

## What the agent can do

| Tool | Use |
|---|---|
| `get_addon_status`, `get_scene_info` | Check the connection; list objects, materials, collections |
| `execute_blender_code` | Run Python in Blender (modelling, materials, export, renders) |
| `look` | Screenshot of the viewport so the agent can see its work |
| `search_assets`, `import_asset` | Pull models/HDRIs from Poly Haven, Sketchfab, Poly Pizza (if enabled in the add-on) |
| `generate_3d`, `generate_gaussian_world` | AI-generated models/worlds (optional providers, may need accounts/credits) |

## Working on Wonderland with the agent

1. Open a source file, e.g. `assets/source/districts/workshop.blend` (or `wonderland_layout.blend` to see the town).
2. Start the MCP server in Blender (step 3 above).
3. Ask the agent, for example:
   - "In Blender, add icicles along the workshop eaves using the Paint #f7fbff material."
   - "Make the plaza tree 20% taller and add more Bulb #ffd36b lights."
   - "Give Elfis's hat a floppier tip, then export to Wonderland."
4. Export: the agent can call the add-on (`bpy.ops.wonderland.export()`), or press **Export to Wonderland**.
5. View the result at **https://localhost/wonderland?live=1**.

Keep the naming rules from [ASSETS.md](ASSETS.md#conventions) (`Window…`, `Bulb #rrggbb`, `Glow_…`, `Smoke`,
`Spin_…`) so lights and animation keep working in the app.

## Security & privacy

- `execute_blender_code` runs **arbitrary Python inside Blender with your user's permissions** (it can read and
  write files). Only start the MCP server when you want the agent working in Blender, and stop it afterwards
  (*Sidebar › MCP for Blender › Disconnect*).
- The bridge listens on **localhost only**; other devices on your network can't reach it.
- Telemetry is disabled with `DISABLE_TELEMETRY=true` in the config above.
- Asset search/generation providers are off unless you enable them in the add-on panel.
- Nothing from Wonderland's family data (photos, database) is involved. Blender only touches files under `assets/`.

## Troubleshooting

| Symptom | Fix |
|---|---|
| "Could not connect to Blender at localhost:9876" | Blender isn't open, or the server isn't started: *N › MCP for Blender › Start/Connect*. |
| Add-on not in Preferences | Restart Blender. Check the file exists in the add-ons folder (see table above). Re-run `scripts\setup-blender.ps1`. |
| Agent doesn't list Blender tools | Reload MCP servers / restart the agent. Check `mcp_config.json` is valid JSON and the `uvx.exe` path exists. |
| "Addon outdated" | `uvx mcp-for-blender install-addon`, then disable/enable the add-on in Blender. |
| `uvx` not found in a terminal | Open a new terminal (uv adds `%USERPROFILE%\.local\bin` to PATH), or use the full path. |
| Port 9876 already in use | Another Blender instance has the server running; use that one or stop it there. |
