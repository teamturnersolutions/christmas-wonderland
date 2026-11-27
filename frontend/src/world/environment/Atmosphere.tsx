import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { updateLights } from '../materials'
import type { AtmosphereParams } from '../types'

const NIGHT = new THREE.Color('#0b1733')
const DAY = new THREE.Color('#a8cbec')
const GOLD = new THREE.Color('#f0a868')
const SUN_DAY = new THREE.Color('#fff1d6')
const MOON = new THREE.Color('#9fb8ff')
const WHITE = new THREE.Color('#ffffff')

export const dayFactor = (h: number) => (h > 6 && h < 18 ? Math.sin(((h - 6) / 12) * Math.PI) : 0)
const golden = (h: number) => Math.exp(-((h - 17) ** 2) / 1.2) + Math.exp(-((h - 7.5) ** 2) / 1.2)
const hourDiff = (from: number, to: number) => ((to - from + 36) % 24) - 12

/** Sky, fog and lighting driven by atmosphere config; transitions smoothly when presets change. */
export function Atmosphere({ atmo, shadows }: { atmo: AtmosphereParams; shadows: boolean }) {
  const scene = useThree((s) => s.scene)
  const hemi = useRef<THREE.HemisphereLight>(null!)
  const sun = useRef<THREE.DirectionalLight>(null!)
  const tree = useRef<THREE.PointLight>(null)
  const cur = useRef({ time: atmo.time_of_day, light: atmo.lighting_intensity, fog: atmo.fog_density, xmas: atmo.christmas_lights })
  const sky = useMemo(() => new THREE.Color(), [])
  const fog = useMemo(() => new THREE.Fog('#0b1733', 80, 160), [])

  useEffect(() => {
    scene.background = sky
    scene.fog = fog
    return () => { scene.background = null; scene.fog = null }
  }, [scene, sky, fog])

  useFrame((state, dt) => {
    const c = cur.current
    const k = 1 - Math.exp(-dt * 1.2)
    c.time = (c.time + hourDiff(c.time, atmo.time_of_day) * k + 24) % 24
    c.light += (atmo.lighting_intensity - c.light) * k
    c.fog += (atmo.fog_density - c.fog) * k
    c.xmas += (atmo.christmas_lights - c.xmas) * k

    const day = dayFactor(c.time)
    const gold = golden(c.time)
    sky.copy(NIGHT).lerp(DAY, day).lerp(GOLD, Math.min(0.55, gold * 0.5))
    fog.color.copy(sky)
    fog.near = 60 + (1 - c.fog) * 45
    fog.far = fog.near + 20 + (1 - c.fog) * 70

    hemi.current.intensity = (0.75 + 0.9 * day) * c.light
    hemi.current.color.copy(sky).lerp(WHITE, 0.55)
    sun.current.intensity = (0.45 + 1.7 * day) * c.light
    sun.current.color.copy(MOON).lerp(SUN_DAY, day).lerp(GOLD, Math.min(0.6, gold * 0.6))
    const ang = ((c.time - 6) / 24) * Math.PI * 2
    sun.current.position.set(Math.cos(ang) * 30 + 10, 35, Math.sin(ang) * 20 + 15)
    if (tree.current) tree.current.intensity = (1 - day) * 25 * Math.min(1.5, c.xmas)

    updateLights(state.clock.elapsedTime, 1 - day, c.xmas)
  })

  return (
    <>
      <hemisphereLight ref={hemi} args={['#cfe2ff', '#dfe8f3', 1]} />
      <directionalLight
        ref={sun}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-camera-far={120}
        shadow-bias={-0.0005}
      />
      <pointLight ref={tree} position={[0, 4, 0]} color="#ffb85c" distance={18} decay={1.4} />
    </>
  )
}
