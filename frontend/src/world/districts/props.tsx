import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useEnv } from '../types'
import {
  BULB_COLORS, GEO, basic, bulbMaterial, candyCaneGeometry, glowMaterial, lambert, lanternMaterial, mapped, prism,
  signTexture, starGeometry, stripes, windowMaterial,
} from '../materials'
import { mulberry32, range } from '../simulation/rng'

type V3 = [number, number, number]

// ---------- Generic instancing helper ----------
export interface InstanceItem { p: V3; s: V3; r?: number }

export function Instanced({ items, geometry, material, castShadow, receiveShadow }: {
  items: InstanceItem[]; geometry: THREE.BufferGeometry; material: THREE.Material; castShadow?: boolean; receiveShadow?: boolean
}) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return // nothing rendered for an empty list
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3()
    items.forEach((it, i) => {
      q.setFromEuler(e.set(0, it.r ?? 0, 0))
      m.compose(p.set(...it.p), q, s.set(...it.s))
      mesh.setMatrixAt(i, m)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [items])
  if (!items.length) return null
  return <instancedMesh key={items.length} ref={ref} args={[geometry, material, items.length]} castShadow={castShadow} receiveShadow={receiveShadow} />
}

export function Glow({ position, color = '#ffd88a', size = 1.5, kind = 'glow', phase = 0, strength = 1 }: {
  position: V3; color?: string; size?: number; kind?: 'glow' | 'lamp'; phase?: number; strength?: number
}) {
  return <sprite position={position} scale={[size, size, 1]} material={glowMaterial(color, kind, phase, strength)} />
}

// ---------- Buildings ----------
export interface HouseProps {
  w: number; d: number; h: number; wall: string; roof: string; door?: string
  position?: V3; rotation?: number; chimney?: boolean; smoke?: boolean; wreath?: boolean; sideWindows?: number
}

export function House({ w, d, h, wall, roof, door = '#5a3320', position = [0, 0, 0], rotation = 0, chimney = true, smoke = true, wreath = true, sideWindows = 1 }: HouseProps) {
  const rh = Math.min(w, 4) * 0.55
  const rw = w + 0.5, rd = d + 0.5
  const snowW = rw * 0.38 + 0.08
  const front = d / 2 + 0.011
  const winY = Math.min(h * 0.6, 1.6)
  return (
    <group position={position} rotation-y={rotation}>
      <mesh geometry={GEO.box} material={lambert(wall)} scale={[w, h, d]} position-y={h / 2} castShadow receiveShadow />
      <mesh geometry={prism(rw, rh, rd)} material={lambert(roof)} position-y={h} castShadow />
      <mesh geometry={prism(snowW, rh * 0.38 + 0.05, rd + 0.06)} material={lambert('#f7fbff')} position-y={h + rh * 0.62} />
      {/* snow on the eaves */}
      <mesh geometry={GEO.box} material={lambert('#f7fbff')} scale={[rw + 0.06, 0.08, 0.3]} position={[0, h + 0.02, rd / 2 - 0.12]} />
      {/* door */}
      <mesh geometry={GEO.box} material={lambert(door)} scale={[0.75, 1.3, 0.06]} position={[0, 0.65, front]} />
      <mesh geometry={GEO.sphereLo} material={basic('#f2c14e')} scale={0.05} position={[0.22, 0.65, front + 0.05]} />
      {wreath && (
        <group position={[0, 1.05, front + 0.06]}>
          <mesh geometry={GEO.torus} material={lambert('#1f6b3a')} scale={0.17} />
          <mesh geometry={GEO.sphereLo} material={lambert('#c8102e')} scale={0.06} position={[0, -0.15, 0.04]} />
        </group>
      )}
      {/* front windows */}
      {w >= 2.4 && [-1, 1].map((sx) => (
        <Window key={sx} position={[sx * Math.min(w / 2 - 0.55, 1.6), winY, front]} />
      ))}
      {/* side windows */}
      {[-1, 1].map((sx) => Array.from({ length: sideWindows }, (_, i) => (
        <Window key={`${sx}${i}`} position={[sx * (w / 2 + 0.011), winY, ((i + 1) / (sideWindows + 1) - 0.5) * d]} rotation={(sx * Math.PI) / 2} />
      )))}
      {chimney && (
        <group position={[w * 0.25, h + rh * 0.45, -d * 0.15]}>
          <mesh geometry={GEO.box} material={lambert('#8a4b3a')} scale={[0.45, rh * 1.1, 0.45]} castShadow />
          <mesh geometry={GEO.box} material={lambert('#f7fbff')} scale={[0.55, 0.1, 0.55]} position-y={rh * 0.55} />
          {smoke && <Smoke position={[0, rh * 0.6, 0]} />}
        </group>
      )}
    </group>
  )
}

export function Window({ position, rotation = 0 }: { position: V3; rotation?: number }) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh geometry={GEO.box} material={lambert('#f3ead8')} scale={[0.66, 0.72, 0.03]} />
      <mesh geometry={GEO.box} material={windowMaterial} scale={[0.54, 0.6, 0.04]} />
      <mesh geometry={GEO.box} material={lambert('#f3ead8')} scale={[0.04, 0.6, 0.05]} />
      <mesh geometry={GEO.box} material={lambert('#f7fbff')} scale={[0.72, 0.07, 0.14]} position={[0, -0.38, 0.04]} />
    </group>
  )
}

export function Smoke({ position, count = 5 }: { position: V3; count?: number }) {
  const env = useEnv()
  const puffs = useRef<(THREE.Mesh | null)[]>([])
  const t = useRef(Math.random() * 10)
  useFrame((_, dt) => {
    t.current += dt * (0.25 + env.current.activity * 0.6)
    puffs.current.forEach((m, i) => {
      if (!m) return
      const ph = (t.current * 0.35 + i / count) % 1
      m.position.set(env.current.wind * ph * 2.5, ph * 2.6, 0)
      m.scale.setScalar((0.18 + ph * 0.5) * Math.sin(Math.min(1, ph * 1.2) * Math.PI))
    })
  })
  return (
    <group name="Smoke" userData={{ exportAsEmpty: true }} position={position}>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} ref={(m) => { puffs.current[i] = m }} geometry={GEO.sphereLo} material={smokeMaterial} />
      ))}
    </group>
  )
}
const smokeMaterial = new THREE.MeshLambertMaterial({ color: '#e9eef5', transparent: true, opacity: 0.75, depthWrite: false })

export function Sign({ text, position, width = 3, rotation = 0, bg, fg }: { text: string; position: V3; width?: number; rotation?: number; bg?: string; fg?: string }) {
  const h = width / 4
  return (
    <group position={position} rotation-y={rotation}>
      <mesh geometry={GEO.box} material={lambert('#5a3320')} scale={[width + 0.15, h + 0.15, 0.08]} />
      <mesh geometry={GEO.plane} material={mapped(`sign:${text}:${bg}`, signTexture(text, bg, fg))} scale={[width, h, 1]} position-z={0.045} />
    </group>
  )
}

export function Lamp({ position }: { position: V3 }) {
  return (
    <group position={position}>
      <mesh geometry={GEO.cylLo} material={lambert('#2b2f3a')} scale={[0.07, 2.4, 0.07]} position-y={1.2} castShadow />
      <mesh geometry={GEO.box} material={lanternMaterial} scale={[0.28, 0.36, 0.28]} position-y={2.55} />
      <mesh geometry={GEO.coneLo} material={lambert('#2b2f3a')} scale={[0.26, 0.2, 0.26]} position-y={2.84} />
      <mesh geometry={GEO.coneLo} material={lambert('#f7fbff')} scale={[0.22, 0.1, 0.22]} position-y={2.94} />
      <Glow position={[0, 2.55, 0]} size={2.4} kind="lamp" strength={0.9} />
    </group>
  )
}

export function CandyCane({ position, rotation = 0, scale = 1 }: { position: V3; rotation?: number; scale?: number }) {
  return (
    <mesh position={position} rotation-y={rotation} scale={scale} geometry={candyCaneGeometry()}
      material={mapped('cane', stripes('#fff8f0', '#d7263d', 8, 'diag', [10, 1]))} castShadow />
  )
}

export function Present({ position, size = 0.5, color = '#c8102e', ribbon = '#f2c14e', rotation = 0 }: { position: V3; size?: number; color?: string; ribbon?: string; rotation?: number }) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh geometry={GEO.box} material={lambert(color)} scale={size} position-y={size / 2} castShadow />
      <mesh geometry={GEO.box} material={lambert(ribbon)} scale={[size * 1.02, size * 1.02, size * 0.16]} position-y={size / 2} />
      <mesh geometry={GEO.box} material={lambert(ribbon)} scale={[size * 0.16, size * 1.02, size * 1.02]} position-y={size / 2} />
      <mesh geometry={GEO.torus} material={lambert(ribbon)} scale={size * 0.22} position-y={size + 0.05} rotation-x={Math.PI / 2} />
    </group>
  )
}

export function Bench({ position, rotation = 0 }: { position: V3; rotation?: number }) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh geometry={GEO.box} material={lambert('#7a4e2d')} scale={[1.6, 0.1, 0.45]} position-y={0.45} castShadow />
      <mesh geometry={GEO.box} material={lambert('#7a4e2d')} scale={[1.6, 0.4, 0.08]} position={[0, 0.75, -0.2]} />
      <mesh geometry={GEO.box} material={lambert('#f7fbff')} scale={[1.6, 0.06, 0.45]} position-y={0.53} />
      {[-0.65, 0.65].map((x) => <mesh key={x} geometry={GEO.box} material={lambert('#2b2f3a')} scale={[0.08, 0.45, 0.4]} position={[x, 0.22, 0]} />)}
    </group>
  )
}

export function Snowman({ position, rotation = 0 }: { position: V3; rotation?: number }) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh geometry={GEO.sphere} material={lambert('#fbfdff')} scale={0.55} position-y={0.5} castShadow />
      <mesh geometry={GEO.sphere} material={lambert('#fbfdff')} scale={0.4} position-y={1.2} castShadow />
      <mesh geometry={GEO.sphere} material={lambert('#fbfdff')} scale={0.28} position-y={1.75} castShadow />
      <mesh geometry={GEO.coneLo} material={lambert('#f08a24')} scale={[0.05, 0.3, 0.05]} position={[0, 1.75, 0.38]} rotation-x={Math.PI / 2} />
      {[-0.1, 0.1].map((x) => <mesh key={x} geometry={GEO.sphereLo} material={basic('#1b1b1b')} scale={0.035} position={[x, 1.84, 0.24]} />)}
      <mesh geometry={GEO.torus} material={lambert('#c8102e')} scale={[0.3, 0.3, 0.5]} position-y={1.5} rotation-x={Math.PI / 2} />
      <mesh geometry={GEO.cyl} material={lambert('#1b1b1b')} scale={[0.32, 0.04, 0.32]} position-y={1.98} />
      <mesh geometry={GEO.cyl} material={lambert('#1b1b1b')} scale={[0.2, 0.32, 0.2]} position-y={2.14} />
    </group>
  )
}

export function Sled({ position, rotation = 0, loaded = true }: { position: V3; rotation?: number; loaded?: boolean }) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh geometry={GEO.box} material={lambert('#b3122e')} scale={[1, 0.35, 1.8]} position-y={0.4} castShadow />
      {[-0.42, 0.42].map((x) => <mesh key={x} geometry={GEO.box} material={basic('#f2c14e')} scale={[0.06, 0.06, 2]} position={[x, 0.08, 0]} />)}
      {loaded && <>
        <Present position={[-0.2, 0.58, -0.4]} size={0.45} color="#1f7a4d" />
        <Present position={[0.2, 0.58, 0.3]} size={0.4} color="#2a6fb0" ribbon="#f8f6f0" />
        <Present position={[0, 1.0, -0.1]} size={0.32} color="#f2c14e" ribbon="#c8102e" />
      </>}
    </group>
  )
}

// ---------- Christmas trees ----------
interface TreeProps { position?: V3; scale?: number; tiers?: number; seed?: number; ornaments?: number; photoOrnaments?: number }

/** Tiered tree with twinkling bulbs on each tier rim, garlands, and a star. */
export function ChristmasTree({ position = [0, 0, 0], scale = 1, tiers = 5, seed = 1, photoOrnaments = 0 }: TreeProps) {
  const layout = useMemo(() => {
    const rng = mulberry32(seed)
    const levels = Array.from({ length: tiers }, (_, i) => {
      const f = i / tiers
      return { y: 0.9 + i * 1.25, h: 2.5 - f * 0.6, r: 3.1 - f * 2.4 }
    })
    const bulbs: InstanceItem[][] = BULB_COLORS.map(() => [])
    const photos: InstanceItem[] = []
    let n = 0
    levels.forEach((l) => {
      const count = Math.round(l.r * 7)
      for (let j = 0; j < count; j++) {
        const a = (j / count) * Math.PI * 2 + rng() * 0.2
        const rr = l.r * 0.93
        bulbs[n++ % BULB_COLORS.length].push({ p: [Math.cos(a) * rr, l.y + 0.2 + rng() * 0.15, Math.sin(a) * rr], s: [0.11, 0.11, 0.11] })
      }
    })
    for (let i = 0; i < photoOrnaments; i++) {
      const l = levels[i % tiers]
      const a = i * 2.399 + rng()
      const rr = l.r * 0.8
      photos.push({ p: [Math.cos(a) * rr, l.y + 0.7, Math.sin(a) * rr], s: [0.32, 0.38, 0.05], r: -a + Math.PI / 2 })
    }
    return { levels, bulbs, photos, top: levels[tiers - 1].y + levels[tiers - 1].h }
  }, [tiers, seed, photoOrnaments])

  const star = useRef<THREE.Mesh>(null!)
  useFrame((_, dt) => { star.current.rotation.y += dt * 0.6 })

  return (
    <group position={position} scale={scale}>
      <mesh geometry={GEO.cyl} material={lambert('#5a3320')} scale={[0.45, 1.2, 0.45]} position-y={0.6} castShadow />
      {layout.levels.map((l, i) => (
        <group key={i}>
          <mesh geometry={GEO.cone} material={lambert(i % 2 ? '#1d6b3f' : '#175c35')} scale={[l.r, l.h, l.r]} position-y={l.y + l.h / 2} castShadow receiveShadow />
          {/* snow dusting on the rim */}
          <mesh geometry={GEO.cone} material={lambert('#eef6ff')} scale={[l.r * 0.42, l.h * 0.22, l.r * 0.42]} position-y={l.y + l.h * 0.66} />
          <mesh geometry={GEO.thinTorus} material={basic('#f2c14e')} scale={[l.r * 0.72, l.r * 0.72, l.r * 0.72]} position-y={l.y + l.h * 0.38} rotation-x={Math.PI / 2 + 0.06 * (i % 2 ? 1 : -1)} />
        </group>
      ))}
      {layout.bulbs.map((items, i) => <Instanced key={i} items={items} geometry={GEO.sphereLo} material={bulbMaterial(BULB_COLORS[i], i)} />)}
      <Instanced items={layout.photos} geometry={GEO.box} material={lambert('#fffaf0')} />
      <mesh ref={star} name="Spin_Y_Star" geometry={starGeometry()} material={basic('#ffd65a')} position-y={layout.top + 0.35} />
      <Glow position={[0, layout.top + 0.35, 0]} size={4} color="#ffd65a" phase={1} />
    </group>
  )
}

/** Forest pine (used by the scattered forest via instancing). */
export function forestItems(points: { x: number; z: number; s: number }[]) {
  const trunks: InstanceItem[] = [], low: InstanceItem[] = [], high: InstanceItem[] = [], snow: InstanceItem[] = []
  for (const { x, z, s } of points) {
    trunks.push({ p: [x, 0.3 * s, z], s: [0.18 * s, 0.6 * s, 0.18 * s] })
    low.push({ p: [x, 1.4 * s, z], s: [1.15 * s, 1.9 * s, 1.15 * s] })
    high.push({ p: [x, 2.5 * s, z], s: [0.8 * s, 1.5 * s, 0.8 * s] })
    snow.push({ p: [x, 3.05 * s, z], s: [0.42 * s, 0.5 * s, 0.42 * s] })
  }
  return { trunks, low, high, snow }
}

export function scatter(seed: number, count: number, accept: (x: number, z: number) => boolean, extent = 40) {
  const rng = mulberry32(seed)
  const pts: { x: number; z: number; s: number }[] = []
  for (let tries = 0; pts.length < count && tries < count * 30; tries++) {
    const x = range(rng, -extent, extent), z = range(rng, -extent, extent)
    if (accept(x, z)) pts.push({ x, z, s: range(rng, 0.75, 1.5) })
  }
  return pts
}
