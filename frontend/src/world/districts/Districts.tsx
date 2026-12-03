import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { DISTRICTS, districtRotation, type District, type DistrictId } from './registry'
import { GEO, basic, ice, lambert, mapped, stripes } from '../materials'
import { useEnv } from '../types'
import { ModelSlot } from '../assets/ModelSlot'
import { modelUrl, type ModelManifest } from '../assets/manifest'
import { Bench, CandyCane, ChristmasTree, Glow, House, Present, Sign, Sled, Smoke, Snowman, Window } from './props'

/** Taps that moved more than this many pixels were drags (camera pans), not selections. */
export const TAP_THRESHOLD = 8

export function isTap(e: ThreeEvent<MouseEvent>) {
  return e.delta <= TAP_THRESHOLD
}

const RING_SIZE: Partial<Record<DistrictId, number>> = { plaza: 9.6, elfis_hideout: 3.6, memory_tree: 4.2, winter_forest: 4.5 }

function Interactive({ district, selected, onSelect, modelUrl: url, children }: {
  district: District; selected: boolean; onSelect: (id: DistrictId) => void; modelUrl: string | null; children: ReactNode
}) {
  const group = useRef<THREE.Group>(null!)
  const ring = useRef<THREE.Mesh>(null!)
  const bounce = useRef(0)
  const hover = useRef(false)
  useEffect(() => { if (selected) bounce.current = 1 }, [selected])
  useFrame((state, dt) => {
    bounce.current = Math.max(0, bounce.current - dt * 1.4)
    const b = bounce.current
    const s = 1 + Math.sin(b * Math.PI * 4) * 0.045 * b + (hover.current ? 0.015 : 0)
    group.current.scale.set(s, 1 + Math.sin(b * Math.PI * 4) * 0.07 * b + (hover.current ? 0.015 : 0), s)
    if (ring.current) {
      ring.current.visible = selected
      const m = ring.current.material as THREE.MeshBasicMaterial
      m.opacity = 0.55 + Math.sin(state.clock.elapsedTime * 3) * 0.25
    }
  })
  const [x, z] = district.position
  return (
    <group position={[x, 0, z]} rotation-y={districtRotation(district)}>
      <group
        ref={group}
        onClick={(e) => { if (!isTap(e)) return; e.stopPropagation(); onSelect(district.id) }}
        onPointerOver={(e) => { e.stopPropagation(); hover.current = true; document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { hover.current = false; document.body.style.cursor = '' }}
      >
        <ModelSlot url={url} fallback={<group name={`district:${district.id}`} rotation-y={district.turn ?? 0}>{children}</group>} />
      </group>
      <mesh ref={ring} userData={{ noExport: true }} geometry={GEO.ring} material={selectionMaterial} scale={RING_SIZE[district.id] ?? 6} rotation-x={-Math.PI / 2} position-y={0.05} />
    </group>
  )
}
const selectionMaterial = new THREE.MeshBasicMaterial({ color: '#f2c14e', transparent: true, depthWrite: false })

// ---------- District scenes (local frame: +z faces the plaza) ----------

function Plaza() {
  const presents: [number, string, string][] = [
    [0.2, '#c8102e', '#f2c14e'], [1.1, '#1f7a4d', '#f8f6f0'], [2.0, '#2a6fb0', '#f2c14e'], [2.9, '#f2c14e', '#c8102e'],
    [3.7, '#7a3e9d', '#f8f6f0'], [4.6, '#c8102e', '#1f7a4d'], [5.5, '#f8f6f0', '#c8102e'],
  ]
  return (
    <group>
      <ChristmasTree scale={1.15} tiers={6} seed={3} />
      {presents.map(([a, c, r], i) => (
        <Present key={i} position={[Math.cos(a) * 3.3, 0, Math.sin(a) * 3.3]} size={0.45 + (i % 3) * 0.12} color={c} ribbon={r} rotation={a} />
      ))}
      {[0.4, 2.0, 3.6, 5.2].map((a) => (
        <Bench key={a} position={[Math.cos(a) * 8.2, 0, Math.sin(a) * 8.2]} rotation={-a - Math.PI / 2} />
      ))}
    </group>
  )
}

function Workshop() {
  return (
    <group>
      <House w={7} d={5} h={3.6} wall="#9b3b2b" roof="#2f5d3a" door="#2f5d3a" position={[0, 0, -0.3]} sideWindows={2} />
      <House w={2.8} d={3.6} h={2.6} wall="#8a3426" roof="#2f5d3a" position={[-4.9, 0, -0.6]} wreath={false} smoke={false} />
      <Sign text="SANTA'S WORKSHOP" position={[0, 2.85, 2.25]} width={3.4} />
      <Sled position={[-3.6, 0, 3.0]} rotation={0.4} />
      <Present position={[3.0, 0, 2.7]} size={0.6} color="#1f7a4d" />
      <Present position={[3.6, 0, 2.2]} size={0.45} color="#c8102e" ribbon="#f8f6f0" rotation={0.5} />
      <Present position={[3.3, 0.6, 2.6]} size={0.35} color="#f2c14e" ribbon="#c8102e" />
    </group>
  )
}

function ToyFactory() {
  const env = useEnv()
  const gear = useRef<THREE.Group>(null!)
  const belt = useRef<(THREE.Group | null)[]>([])
  const t = useRef(0)
  useFrame((_, dt) => {
    const speed = 0.4 + env.current.activity * 1.6
    gear.current.rotation.z -= dt * speed
    t.current += dt * speed * 0.5
    belt.current.forEach((g, i) => { if (g) g.position.x = 0.8 + (((t.current + i / 3) % 1) * 2.6) })
  })
  return (
    <group>
      <House w={7} d={5} h={4} wall="#d8b26a" roof="#a3242f" position={[0, 0, -0.5]} chimney={false} sideWindows={2} />
      {[-2.2, -0.6].map((x, i) => (
        <group key={x} position={[x, 4, -2]}>
          <mesh geometry={GEO.cyl} material={lambert('#7a3a2a')} scale={[0.35, 3.2, 0.35]} position-y={1.6} castShadow />
          <mesh geometry={GEO.cyl} material={lambert('#f7fbff')} scale={[0.4, 0.12, 0.4]} position-y={3.2} />
          <Smoke position={[0, 3.3, 0]} count={i ? 4 : 6} />
        </group>
      ))}
      <group ref={gear} name="Spin_Z_Gear" position={[2.3, 3.0, 2.06]}>
        <mesh geometry={GEO.torus} material={lambert('#f2c14e')} scale={0.42} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <mesh key={i} geometry={GEO.box} material={lambert('#f2c14e')} scale={[0.14, 0.2, 0.1]}
            position={[Math.cos((i / 8) * Math.PI * 2) * 0.55, Math.sin((i / 8) * Math.PI * 2) * 0.55, 0]} rotation-z={(i / 8) * Math.PI * 2} />
        ))}
      </group>
      <Sign text="TOY FACTORY" position={[-1.6, 2.9, 2.05]} width={2.6} bg="#1f4f7a" />
      <mesh geometry={GEO.box} material={lambert('#3a3f4a')} scale={[3, 0.18, 0.8]} position={[2.1, 0.55, 2.8]} />
      {[0.6, 3.6].map((x) => <mesh key={x} geometry={GEO.box} material={lambert('#2b2f3a')} scale={[0.12, 0.5, 0.7]} position={[x, 0.25, 2.8]} />)}
      {[0, 1, 2].map((i) => (
        <group key={i} ref={(g) => { belt.current[i] = g }} position={[1, 0.64, 2.8]}>
          <Present position={[0, 0, 0]} size={0.3} color={['#c8102e', '#2a6fb0', '#1f7a4d'][i]} />
        </group>
      ))}
    </group>
  )
}

function Stall({ position, rotation, label, colors, goods }: { position: [number, number, number]; rotation: number; label: string; colors: [string, string]; goods: string[] }) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh geometry={GEO.box} material={lambert('#8a5a35')} scale={[2.2, 0.9, 0.9]} position-y={0.45} castShadow />
      <mesh geometry={GEO.box} material={lambert('#f7fbff')} scale={[2.25, 0.06, 0.95]} position-y={0.92} />
      {[[-1, -0.4], [1, -0.4], [-1, 0.4], [1, 0.4]].map(([x, z]) => (
        <mesh key={`${x}${z}`} geometry={GEO.cylLo} material={lambert('#6b4428')} scale={[0.05, 2.1, 0.05]} position={[x, 1.05, z]} />
      ))}
      <mesh geometry={GEO.box} material={mapped(`awning:${colors}`, stripes(colors[0], colors[1], 8, 'x'))} scale={[2.5, 0.08, 1.35]} position={[0, 2.1, 0.12]} rotation-x={0.25} castShadow />
      <mesh geometry={GEO.box} material={lambert('#f7fbff')} scale={[2.5, 0.05, 1.3]} position={[0, 2.17, 0.1]} rotation-x={0.25} />
      {goods.map((c, i) => (
        <mesh key={i} geometry={i % 2 ? GEO.sphereLo : GEO.box} material={lambert(c)} scale={i % 2 ? 0.13 : 0.2}
          position={[-0.8 + i * 0.32, 1.06, 0.15 - (i % 2) * 0.2]} />
      ))}
      <Sign text={label} position={[0, 1.65, 0.45]} width={1.4} bg="#f8f6f0" fg="#8e0f25" />
    </group>
  )
}

function Market() {
  return (
    <group>
      <Stall position={[-3.1, 0, -0.6]} rotation={0.35} label="COCOA" colors={['#c8102e', '#fff8f0']} goods={['#6b3b22', '#fff8f0', '#6b3b22', '#fff8f0', '#6b3b22', '#c8102e']} />
      <Stall position={[0, 0, -1.4]} rotation={0} label="COOKIES" colors={['#1f7a4d', '#fff8f0']} goods={['#c98a4b', '#f2c14e', '#c98a4b', '#c8102e', '#c98a4b', '#1f7a4d']} />
      <Stall position={[3.1, 0, -0.6]} rotation={-0.35} label="GIFTS" colors={['#2a6fb0', '#fff8f0']} goods={['#c8102e', '#f2c14e', '#1f7a4d', '#7a3e9d', '#2a6fb0', '#f2c14e']} />
      {[-1.9, 1.9].map((x) => <mesh key={x} geometry={GEO.cylLo} material={lambert('#6b4428')} scale={[0.1, 3, 0.1]} position={[x, 1.5, -3.6]} castShadow />)}
      <Sign text="CHRISTMAS MARKET" position={[0, 2.9, -3.6]} width={3.4} bg="#1f5a3a" />
      {[[-4.4, 1.6], [4.4, 1.6], [-1.6, 2.4]].map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <mesh geometry={GEO.cyl} material={lambert('#7a4e2d')} scale={[0.4, 0.8, 0.4]} position-y={0.4} castShadow />
          <mesh geometry={GEO.cyl} material={lambert('#f7fbff')} scale={[0.42, 0.06, 0.42]} position-y={0.82} />
        </group>
      ))}
    </group>
  )
}

function Residential() {
  const homes: [number, number, string, string][] = [
    [-3.4, -0.4, '#e3cfae', '#8e2a2a'], [3.4, -0.4, '#5e7f8f', '#3d2b25'], [-3.6, -5.4, '#9c4a3c', '#2f5d3a'], [3.6, -5.4, '#efe4cf', '#2a4f7a'],
  ]
  return (
    <group>
      {homes.map(([x, z, wall, roof], i) => (
        <House key={i} w={3} d={3} h={2.4} wall={wall} roof={roof} position={[x, 0, z]} door={i % 2 ? '#8e0f25' : '#1f5a3a'} />
      ))}
      <ChristmasTree position={[0, 0, -2.6]} scale={0.32} tiers={4} seed={9} />
    </group>
  )
}

function WinterForest() {
  return (
    <group>
      <Snowman position={[-1.6, 0, 0.2]} rotation={0.3} />
      <Bench position={[1.8, 0, -0.4]} rotation={-0.4} />
      <Sled position={[0.4, 0, -1.6]} rotation={1.2} loaded={false} />
      {[[-0.6, -1.2], [0.2, -1.0], [-0.2, -0.6]].map(([x, z], i) => (
        <mesh key={i} geometry={GEO.cylLo} material={lambert('#6b4428')} scale={[0.15, 1.2, 0.15]} position={[x - 2.6, 0.15 + i * 0.25, z - 1.4]} rotation-z={Math.PI / 2} rotation-y={i} />
      ))}
    </group>
  )
}

function FrozenPond() {
  return (
    <group>
      <mesh geometry={GEO.circle} material={ice} scale={[4.6, 3.6, 1]} rotation-x={-Math.PI / 2} position-y={0.04} receiveShadow />
      <mesh geometry={GEO.torus} material={lambert('#f7fbff')} scale={[4.7, 3.7, 0.9]} rotation-x={-Math.PI / 2} position-y={0.04} />
      {[[-4.6, 1.8], [4.3, -2.2], [1.5, -3.9]].map(([x, z], i) => (
        <mesh key={i} geometry={GEO.sphereLo} material={lambert('#8b95a3')} scale={[0.5, 0.35, 0.45]} position={[x, 0.15, z]} />
      ))}
      <Bench position={[-2.2, 0, 4.4]} rotation={Math.PI} />
      <Snowman position={[3.6, 0, 3.4]} rotation={-0.6} />
    </group>
  )
}

function ElfisHideout() {
  const bell = useRef<THREE.Group>(null!)
  useFrame((s) => { bell.current.rotation.z = Math.sin(s.clock.elapsedTime * 3) * 0.25 })
  return (
    <group>
      <mesh geometry={GEO.cyl} material={lambert('#7a4e2d')} scale={[1.3, 2.1, 1.3]} position-y={1.05} castShadow receiveShadow />
      <mesh geometry={GEO.cone} material={lambert('#c8102e')} scale={[1.9, 1.6, 1.9]} position-y={2.9} castShadow />
      <mesh geometry={GEO.cone} material={lambert('#f7fbff')} scale={[1.0, 0.7, 1.0]} position-y={3.35} />
      {[0.4, 1.6, 2.8, 4.1, 5.3].map((a) => (
        <mesh key={a} geometry={GEO.sphereLo} material={lambert('#fff8f0')} scale={0.13} position={[Math.cos(a) * 1.35, 2.55, Math.sin(a) * 1.35]} />
      ))}
      <group ref={bell} name="Swing_Bell" position={[0, 3.75, 0]}>
        <mesh geometry={GEO.sphere} material={basic('#ffd65a')} scale={0.2} position-y={-0.15} />
      </group>
      <Glow position={[0, 3.6, 0]} size={2.2} color="#ffd65a" phase={2} />
      <mesh geometry={GEO.circle} material={lambert('#1f7a4d')} scale={0.5} position={[0, 0.55, 1.31]} />
      <mesh geometry={GEO.box} material={lambert('#1f7a4d')} scale={[1, 0.55, 0.05]} position={[0, 0.27, 1.3]} />
      <mesh geometry={GEO.sphereLo} material={basic('#f2c14e')} scale={0.05} position={[0.25, 0.5, 1.36]} />
      <Window position={[0.85, 1.5, 1.0]} rotation={0.7} />
      <CandyCane position={[-1.0, 0, 1.7]} rotation={0.3} scale={0.7} />
      <CandyCane position={[1.1, 0, 1.7]} rotation={Math.PI - 0.3} scale={0.7} />
      <Sign text="ELFIS ?" position={[-1.6, 1.0, 1.2]} width={1.3} rotation={0.4} bg="#1f7a4d" />
      <mesh geometry={GEO.cylLo} material={lambert('#6b4428')} scale={[0.06, 1.2, 0.06]} position={[-1.6, 0.4, 1.15]} />
    </group>
  )
}

function MemoryTree({ count }: { count: number }) {
  const ornaments = Math.min(count, 120)
  const scale = 0.45 + Math.min(count, 100) * 0.005
  return (
    <group>
      <mesh geometry={GEO.circle} material={lambert('#e9dcc0')} scale={3.4} rotation-x={-Math.PI / 2} position-y={0.03} receiveShadow />
      <ChristmasTree scale={scale} tiers={5} seed={21} photoOrnaments={ornaments} />
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2
        if (Math.abs(Math.sin(a / 2)) < 0.15) return null // gap at the front
        return <mesh key={i} geometry={GEO.cylLo} material={lambert('#f8f6f0')} scale={[0.06, 0.6, 0.06]} position={[Math.sin(a) * 3.1, 0.3, Math.cos(a) * 3.1]} />
      })}
      <Sign text="OUR MEMORIES" position={[-1.8, 0.9, -2.8]} width={1.6} rotation={Math.PI - 0.4} bg="#f8f6f0" fg="#8e0f25" />
      <mesh geometry={GEO.cylLo} material={lambert('#6b4428')} scale={[0.06, 1, 0.06]} position={[-1.8, 0.35, -2.85]} />
    </group>
  )
}

function JingleKeysCottage() {
  const mascot = useRef<THREE.Group>(null!)
  useFrame((s) => {
    if (mascot.current) mascot.current.position.y = Math.abs(Math.sin(s.clock.elapsedTime * 3.5)) * 0.12
  })
  return (
    <group>
      <House w={4.4} d={3.6} h={2.8} wall="#8e2a3b" roof="#1f5a3a" door="#f2c14e" position={[0, 0, -0.4]} />
      <Sign text="JINGLE KEYS" position={[0, 2.35, 1.45]} width={2.6} bg="#0b2b20" fg="#f2c14e" />
      {/* Oversized outdoor piano-key porch */}
      <group position={[0, 0.12, 2.05]}>
        <mesh geometry={GEO.box} material={lambert('#2b1d14')} scale={[2.4, 0.24, 0.9]} castShadow receiveShadow />
        {[-0.9, -0.45, 0, 0.45, 0.9].map((x, i) => (
          <mesh key={x} geometry={GEO.box} material={lambert(i % 2 ? '#fef3c7' : '#ffffff')} scale={[0.38, 0.08, 0.72]} position={[x, 0.14, 0.05]} />
        ))}
      </group>
      {/* Cute gingerbread mascot playing a tiny piano outside */}
      <group ref={mascot} position={[1.9, 0, 2.1]}>
        <mesh geometry={GEO.cyl} material={lambert('#b86f34')} scale={[0.16, 0.45, 0.12]} position-y={0.35} castShadow />
        <mesh geometry={GEO.sphere} material={lambert('#b86f34')} scale={0.18} position-y={0.72} castShadow />
        <mesh geometry={GEO.sphereLo} material={basic('#22c55e')} scale={0.04} position={[0, 0.42, 0.12]} />
        <mesh geometry={GEO.sphereLo} material={basic('#ef4444')} scale={0.04} position={[0, 0.3, 0.12]} />
      </group>
      <CandyCane position={[-1.9, 0, 1.8]} rotation={0.25} scale={0.75} />
    </group>
  )
}

export function Districts({ selected, onSelect, memoryCount, manifest }: {
  selected: DistrictId | null; onSelect: (id: DistrictId) => void; memoryCount: number; manifest: ModelManifest
}) {
  const scene = (id: DistrictId) => {
    switch (id) {
      case 'plaza': return <Plaza />
      case 'workshop': return <Workshop />
      case 'toy_factory': return <ToyFactory />
      case 'market': return <Market />
      case 'residential': return <Residential />
      case 'winter_forest': return <WinterForest />
      case 'frozen_pond': return <FrozenPond />
      case 'elfis_hideout': return <ElfisHideout />
      case 'memory_tree': return <MemoryTree count={memoryCount} />
      case 'jingle_keys': return <JingleKeysCottage />
    }
  }
  return (
    <>
      {DISTRICTS.map((d) => (
        <Interactive key={d.id} district={d} selected={selected === d.id} onSelect={onSelect} modelUrl={modelUrl(manifest, `districts/${d.id}.glb`)}>{scene(d.id)}</Interactive>
      ))}
    </>
  )
}
