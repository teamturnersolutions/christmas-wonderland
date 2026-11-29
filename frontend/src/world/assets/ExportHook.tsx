import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { exportWorld, type ExportResult } from './exporter'

declare global {
  interface Window { __cwExport?: { done: boolean } & Partial<ExportResult> }
}

/**
 * Mounted only with `?export=1`. Waits for the scene to settle, then exports GLBs and exposes them on
 * `window.__cwExport` for the export script (scripts/export-procedural.ps1) to collect.
 */
export function ExportHook() {
  const scene = useThree((s) => s.scene)
  const frames = useRef(0)
  const started = useRef(false)
  useEffect(() => { window.__cwExport = { done: false } }, [])
  useFrame(() => {
    frames.current++
    if (started.current || frames.current < 90) return
    started.current = true
    exportWorld(scene)
      .then((r) => { window.__cwExport = { done: true, ...r } })
      .catch((e) => { window.__cwExport = { done: true, files: {}, errors: [String(e)] } })
  })
  return null
}
