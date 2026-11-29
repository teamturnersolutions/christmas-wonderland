import { PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { ExportHook } from './assets/ExportHook'
import { ModelSlot } from './assets/ModelSlot'
import { modelUrl, type ModelManifest } from './assets/manifest'
import { CameraRig, type Focus } from './camera/CameraRig'
import { Population } from './characters/Population'
import { Districts } from './districts/Districts'
import { Ground } from './districts/Ground'
import type { DistrictId } from './districts/registry'
import { Atmosphere } from './environment/Atmosphere'
import { Aurora } from './environment/Aurora'
import { Snow } from './environment/Snow'
import { TIERS, type Tier } from './quality'
import type { Agent, SimParams } from './simulation/village'
import { EnvContext, type AtmosphereParams, type LiveEnv } from './types'

export interface WorldCanvasProps {
  tier: Tier
  simulation: SimParams
  atmosphere: AtmosphereParams
  memoryCount: number
  manifest: ModelManifest
  /** Export the procedural world as GLB files (used by scripts/export-procedural.ps1). */
  exportMode: boolean
  focus: Focus
  selectedDistrict: DistrictId | null
  selectedElf: number | null
  onSelectDistrict: (id: DistrictId) => void
  onSelectElf: (a: Agent) => void
  onDecline: () => void
  onContextLost: () => void
}

/**
 * The 3D world. It only consumes configuration (props) and reports selections;
 * it never talks to the API or touches persistent records.
 */
export default function WorldCanvas(p: WorldCanvasProps) {
  const q = TIERS[p.tier]
  const env = useRef<LiveEnv>({ activity: 0.5, wind: 0.2, speed: 1 })
  env.current = { activity: p.simulation.environmental_activity, wind: p.atmosphere.wind_intensity, speed: p.simulation.movement_speed }
  const sim = useMemo(() => p.simulation, [p.simulation])

  return (
    <Canvas
      key={p.tier}
      shadows={q.shadows}
      dpr={q.dpr}
      gl={{ antialias: q.antialias, powerPreference: 'high-performance' }}
      style={{ touchAction: 'none' }}
      onCreated={({ gl }) => {
        // Intentional teardown (quality change, navigation) also fires contextlost; only fail if the
        // context isn't restored shortly and the canvas is still on screen.
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault()
          console.warn('[world] WebGL context lost')
          const canvas = gl.domElement
          let restored = false
          canvas.addEventListener('webglcontextrestored', () => { restored = true }, { once: true })
          setTimeout(() => { if (!restored && canvas.isConnected) p.onContextLost() }, 2500)
        })
      }}
    >
      <EnvContext.Provider value={env}>
        <PerformanceMonitor onDecline={p.onDecline} flipflops={3} />
        <CameraRig focus={p.focus} />
        <Atmosphere atmo={p.atmosphere} shadows={q.shadows} />
        <ModelSlot url={modelUrl(p.manifest, 'environment/ground.glb')} fallback={<Ground forestCount={q.forest} />} />
        <Districts selected={p.selectedDistrict} onSelect={p.onSelectDistrict} memoryCount={p.memoryCount} manifest={p.manifest} />
        {p.exportMode && <ExportHook />}
        <Population maxElves={q.elves} params={sim} selectedElf={p.selectedElf} onSelectElf={p.onSelectElf} />
        <Snow count={q.snow} atmo={p.atmosphere} />
        <Aurora enabled={p.atmosphere.northern_lights} />
      </EnvContext.Provider>
    </Canvas>
  )
}
