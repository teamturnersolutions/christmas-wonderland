/**
 * Model overrides: GLB files exported from Blender into assets/models/ replace procedural pieces.
 * The manifest (assets/models/manifest.json, written by the Blender add-on) lists what exists,
 * so the app never guesses URLs or probes for missing files.
 */
import { useEffect, useState } from 'react'

export interface ModelManifest {
  generated?: string
  files: Record<string, string> // relative path -> content hash
}

const EMPTY: ModelManifest = { files: {} }

async function fetchManifest(): Promise<ModelManifest> {
  try {
    const r = await fetch('/models/manifest.json', { cache: 'no-cache' })
    if (!r.ok || !r.headers.get('content-type')?.includes('json')) return EMPTY
    const m = (await r.json()) as ModelManifest
    return m && typeof m.files === 'object' ? m : EMPTY
  } catch {
    return EMPTY
  }
}

/** Loads the manifest; with `live`, re-checks every few seconds so Blender exports appear without a reload. */
export function useModelManifest(live: boolean): ModelManifest {
  const [manifest, setManifest] = useState<ModelManifest>(EMPTY)
  useEffect(() => {
    let alive = true
    let last = ''
    const load = () => fetchManifest().then((m) => {
      const sig = JSON.stringify(m.files)
      if (alive && sig !== last) { last = sig; setManifest(m) }
    })
    load()
    const id = live ? setInterval(load, 3000) : undefined
    return () => { alive = false; if (id) clearInterval(id) }
  }, [live])
  return manifest
}

export function modelUrl(manifest: ModelManifest, path: string): string | null {
  const hash = manifest.files[path]
  return hash ? `/models/${path}?v=${hash}` : null
}
