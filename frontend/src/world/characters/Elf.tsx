import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { GEO, basic, glowMaterial, lambert, mapped, stripes } from '../materials'
import { mulberry32, pick, range } from '../simulation/rng'
import type { Agent, VillageSim } from '../simulation/village'
import type { Archetype } from '../simulation/paths'
import { isTap } from '../districts/Districts'

type Tool = 'hammer' | 'shovel' | 'tray' | 'ornament' | 'clipboard' | 'brush' | null

interface Look {
  skin: string; hair: string; tunic: string; sleeve: string; trim: string; hat: string; pom: string; shoe: string
  apron?: string; scarf?: string; glasses: boolean; beard: boolean; tool: Tool; scale: number; hatLen: number; tilt: number
}

const SKIN = ['#f6d3b8', '#ecbf9c', '#d7a07a', '#b97a52', '#8d5a3b', '#f2c6a0']
const HAIR = ['#5a3a22', '#2b1d14', '#c9772e', '#e8d27a', '#8a4b2a', '#e6e6e6', '#a33b2a']
const GREENS = ['#1f7a4d', '#2a8a57', '#17643d']
const REDS = ['#c8102e', '#b3122e', '#d7263d']

const STYLE: Record<Archetype, (r: () => number) => Partial<Look>> = {
  toymaker: (r) => ({ tunic: pick(r, GREENS), hat: pick(r, REDS), apron: '#b3122e', tool: 'hammer' }),
  runner: (r) => ({ tunic: pick(r, REDS), hat: pick(r, GREENS), scarf: pick(r, ['#f2c14e', '#f8f6f0', '#2a6fb0']), tool: null }),
  baker: () => ({ tunic: '#f3efe6', sleeve: '#f3efe6', hat: '#f8f6f0', pom: '#f8f6f0', apron: '#ffffff', trim: '#c8102e', tool: 'tray' }),
  decorator: (r) => ({ tunic: pick(r, ['#2a6fb0', '#1f7a4d']), hat: pick(r, ['#f2c14e', '#c8102e']), tool: 'ornament' }),
  cleaner: (r) => ({ tunic: pick(r, ['#4a7a9c', '#3a6a8c']), hat: pick(r, ['#c8102e', '#1f7a4d']), scarf: '#c8102e', tool: 'shovel' }),
  vendor: (r) => ({ tunic: pick(r, ['#7a3e9d', '#c8102e', '#d77a1f']), hat: pick(r, GREENS), apron: '#2f5d3a', tool: null }),
  resident: (r) => ({ tunic: pick(r, [...GREENS, ...REDS, '#2a6fb0']), hat: pick(r, [...GREENS, ...REDS]), scarf: r() < 0.4 ? pick(r, ['#f2c14e', '#f8f6f0']) : undefined, tool: null }),
  supervisor: () => ({ tunic: '#8e0f25', hat: '#8e0f25', trim: '#f2c14e', pom: '#f2c14e', glasses: true, tool: 'clipboard' }),
}

function makeLook(a: Agent): Look {
  const r = mulberry32(a.seed)
  const base: Look = {
    skin: pick(r, SKIN), hair: pick(r, HAIR), tunic: '#1f7a4d', sleeve: '', trim: '#f8f6f0', hat: '#c8102e', pom: '#f8f6f0',
    shoe: pick(r, ['#2f5d3a', '#5a3320', '#8e0f25']), glasses: r() < 0.15, beard: r() < 0.08, tool: null,
    scale: range(r, 0.88, 1.1), hatLen: range(r, 0.34, 0.56), tilt: range(r, -0.5, -0.15),
  }
  const look = { ...base, ...STYLE[a.archetype](r) }
  if (a.archetype === 'supervisor') look.beard = true
  if (!look.sleeve) look.sleeve = look.tunic
  return look
}

const stocking = () => mapped('stocking', stripes('#f8f6f0', '#c8102e', 6, 'y', [1, 2]))

interface ElfProps { agent: Agent; sim: VillageSim; selected: boolean; onSelect: (a: Agent) => void }

/** Procedural elf assembled from shared parts; animated from the simulation each frame. */
export function Elf({ agent, sim, selected, onSelect }: ElfProps) {
  const look = useMemo(() => makeLook(agent), [agent])
  const elfis = agent.isElfis
  const root = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const armL = useRef<THREE.Group>(null!)
  const armR = useRef<THREE.Group>(null!)
  const legL = useRef<THREE.Group>(null!)
  const legR = useRef<THREE.Group>(null!)
  const head = useRef<THREE.Group>(null!)
  const carry = useRef<THREE.Group>(null!)
  const details = useRef<THREE.Group>(null!)
  const tool = useRef<THREE.Group>(null)

  useFrame(({ camera }) => {
    const a = agent
    const active = sim.isActive(a)
    root.current.visible = active
    if (!active) return
    const speed = sim.params.movement_speed
    const st = a.stateTime
    const t = st * (6 + speed * 3) * a.pace
    let y = 0, la = 0, ra = 0, ll = 0, lean = 0, headY = 0, spin = 0
    switch (a.state) {
      case 'walk': ll = Math.sin(t) * 0.7; la = -ll * 0.8; ra = ll * 0.8; y = Math.abs(Math.sin(t)) * 0.05; lean = Math.min(0.25, speed * 0.05); break
      case 'work': ra = -1.5 + Math.sin(t * 1.3) * 0.6; la = -0.6 + Math.sin(t * 0.7) * 0.15; lean = 0.12; break
      case 'idle': y = Math.sin(st * 2) * 0.01; headY = Math.sin(st * 0.8 + a.seed) * 0.6; break
      case 'social': ra = -2.3 + Math.sin(t * 1.1) * 0.35; headY = Math.sin(st * 3) * 0.12; break
      case 'celebrate': y = Math.abs(Math.sin(t * 0.8)) * 0.4; la = -2.7; ra = -2.7; break
      case 'play': y = Math.abs(Math.sin(t * 0.7)) * 0.28; spin = st * (3 + speed); la = -1.4; ra = -1.4; break
    }
    if (a.carrying) { la = -1.3; ra = -1.3 }
    root.current.position.set(a.x, y, a.z)
    root.current.rotation.y = a.heading + spin
    body.current.rotation.x = lean
    legL.current.rotation.x = ll
    legR.current.rotation.x = -ll
    armL.current.rotation.x = la
    armR.current.rotation.x = ra
    head.current.rotation.y = headY
    carry.current.visible = a.carrying
    if (tool.current) tool.current.visible = !a.carrying
    // Level of detail: hide small facial details when zoomed far out.
    details.current.visible = (camera as THREE.OrthographicCamera).zoom > 18
  })

  const skin = lambert(look.skin)
  return (
    <group
      ref={root}
      name={elfis ? 'character:elfis' : `character:elf_${agent.archetype}`}
      userData={{ agentId: agent.id }}
      scale={elfis ? 1.15 : look.scale}
      onClick={(e) => { if (!isTap(e)) return; e.stopPropagation(); onSelect(agent) }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { document.body.style.cursor = '' }}
    >
      {selected && <mesh userData={{ noExport: true }} geometry={GEO.ring} material={basic('#f2c14e')} scale={0.45} rotation-x={-Math.PI / 2} position-y={0.03} />}
      {/* invisible, larger hit target so small elves are easy to tap */}
      <mesh userData={{ noExport: true }} geometry={GEO.cylLo} scale={[0.35, 1.3, 0.35]} position-y={0.65} visible={false} />
      <group ref={body} name="Body">
        {[[-0.085, legL], [0.085, legR]].map(([x, ref]) => (
          <group key={x as number} name={(x as number) < 0 ? 'LegL' : 'LegR'} ref={ref as React.RefObject<THREE.Group>} position={[x as number, 0.34, 0]}>
            <mesh geometry={GEO.cylLo} material={stocking()} scale={[0.062, 0.3, 0.062]} position-y={-0.16} />
            <mesh geometry={GEO.sphereLo} material={lambert(elfis ? '#1f7a4d' : look.shoe)} scale={[0.075, 0.055, 0.13]} position={[0, -0.31, 0.04]} />
            <mesh geometry={GEO.coneLo} material={lambert(elfis ? '#1f7a4d' : look.shoe)} scale={[0.03, 0.08, 0.03]} position={[0, -0.27, 0.17]} rotation-x={0.9} />
          </group>
        ))}
        <mesh geometry={GEO.tunic} material={lambert(elfis ? '#1f7a4d' : look.tunic)} position-y={0.55} castShadow />
        {elfis && <mesh geometry={GEO.cyl} material={lambert('#c8102e')} scale={[0.18, 0.2, 0.18]} position-y={0.66} />}
        <mesh geometry={GEO.cyl} material={lambert('#1b1b1b')} scale={[0.205, 0.05, 0.205]} position-y={0.47} />
        <mesh geometry={GEO.box} material={basic('#f2c14e')} scale={[0.07, 0.05, 0.02]} position={[0, 0.47, 0.205]} />
        <mesh geometry={GEO.cyl} material={lambert(elfis ? '#1f7a4d' : look.trim)} scale={[0.17, 0.05, 0.17]} position-y={0.77} />
        {look.apron && !elfis && <mesh geometry={GEO.box} material={lambert(look.apron)} scale={[0.26, 0.3, 0.02]} position={[0, 0.53, 0.205]} rotation-x={-0.18} />}
        {look.scarf && !elfis && <mesh geometry={GEO.torus} material={lambert(look.scarf)} scale={[0.15, 0.15, 0.2]} position-y={0.8} rotation-x={Math.PI / 2} />}

        {[[-0.19, armL], [0.19, armR]].map(([x, ref]) => (
          <group key={x as number} name={(x as number) < 0 ? 'ArmL' : 'ArmR'} ref={ref as React.RefObject<THREE.Group>} position={[x as number, 0.72, 0]} rotation-z={(x as number) > 0 ? -0.12 : 0.12}>
            <mesh geometry={GEO.cylLo} material={lambert(elfis ? '#c8102e' : look.sleeve)} scale={[0.05, 0.28, 0.05]} position-y={-0.14} />
            <mesh geometry={GEO.sphereLo} material={skin} scale={0.052} position-y={-0.3} />
            {(x as number) > 0 && !elfis && look.tool && <group ref={tool} position={[0, -0.32, 0]}><ToolMesh tool={look.tool} /></group>}
          </group>
        ))}

        <group ref={carry} name="CarryGift" position={[0, 0.62, 0.3]} visible={false}>
          <mesh geometry={GEO.box} material={lambert('#c8102e')} scale={0.3} />
          <mesh geometry={GEO.box} material={lambert('#f2c14e')} scale={[0.31, 0.31, 0.06]} />
          <mesh geometry={GEO.box} material={lambert('#f2c14e')} scale={[0.06, 0.31, 0.31]} />
        </group>

        <group ref={head} name="Head" position-y={0.94}>
          <mesh geometry={GEO.sphere} material={skin} scale={0.17} castShadow />
          <mesh geometry={GEO.sphereLo} material={lambert(elfis ? '#2fae4f' : look.hair)} scale={[0.17, 0.15, 0.15]} position={[0, 0.04, -0.045]} />
          <group ref={details}>
            {[-1, 1].map((s) => (
              <mesh key={s} geometry={GEO.coneLo} material={skin} scale={[0.045, 0.15, 0.03]} position={[s * 0.17, 0.02, -0.01]} rotation-z={-s * 1.15} />
            ))}
            {elfis ? (
              [-1, 1].map((s) => (
                <group key={s} position={[s * 0.062, 0.015, 0.145]}>
                  <mesh geometry={GEO.sphereLo} material={basic('#ffffff')} scale={0.04} />
                  <mesh geometry={GEO.sphereLo} material={basic('#2fae4f')} scale={0.026} position-z={0.022} />
                  <mesh geometry={GEO.sphereLo} material={basic('#111111')} scale={0.013} position-z={0.04} />
                </group>
              ))
            ) : (
              [-1, 1].map((s) => <mesh key={s} geometry={GEO.sphereLo} material={basic('#1b1b1b')} scale={0.021} position={[s * 0.06, 0.02, 0.155]} />)
            )}
            <mesh geometry={GEO.sphereLo} material={lambert('#e8968a')} scale={0.033} position={[0, -0.025, 0.17]} />
            {[-1, 1].map((s) => <mesh key={s} geometry={GEO.sphereLo} material={lambert('#f2a0a0')} scale={[0.03, 0.02, 0.01]} position={[s * 0.1, -0.04, 0.135]} />)}
            {look.glasses && !elfis && [-1, 1].map((s) => (
              <mesh key={s} geometry={GEO.thinTorus} material={basic('#2b2b2b')} scale={0.04} position={[s * 0.06, 0.02, 0.165]} />
            ))}
            {look.beard && !elfis && <mesh geometry={GEO.sphereLo} material={lambert('#f4f4f4')} scale={[0.12, 0.11, 0.08]} position={[0, -0.1, 0.1]} />}
          </group>

          {elfis ? <ElfisHair /> : null}
          {/* hat */}
          <group position-y={0.1} rotation-x={elfis ? -0.45 : look.tilt}>
            <mesh geometry={GEO.cyl} material={lambert(elfis ? '#c8102e' : look.trim === '#f2c14e' ? '#f2c14e' : '#f8f6f0')} scale={[0.18, 0.05, 0.18]} />
            <mesh geometry={GEO.coneLo} material={lambert(elfis ? '#c8102e' : look.hat)} scale={[0.165, elfis ? 0.62 : look.hatLen, 0.165]} position-y={(elfis ? 0.62 : look.hatLen) / 2} castShadow />
            <mesh geometry={GEO.sphereLo} material={elfis ? basic('#ffd65a') : lambert(look.pom)} scale={elfis ? 0.055 : 0.05} position-y={elfis ? 0.62 : look.hatLen} />
          </group>
        </group>
        {elfis && <sprite position={[0, 1.6, 0]} scale={[0.9, 0.9, 1]} material={glowMaterial('#ffd65a', 'glow', 3, 0.9)} />}
      </group>
    </group>
  )
}

function ElfisHair() {
  return (
    <>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.2, -0.03, -0.03]}>
          <mesh geometry={GEO.sphereLo} material={lambert('#2fae4f')} scale={[0.07, 0.13, 0.07]} position-y={-0.06} rotation-z={s * 0.3} />
          <mesh geometry={GEO.sphere} material={basic('#ffd65a')} scale={0.036} position={[s * 0.01, 0.07, 0.04]} />
        </group>
      ))}
      <mesh geometry={GEO.sphereLo} material={lambert('#2fae4f')} scale={[0.15, 0.06, 0.08]} position={[0, 0.08, 0.1]} />
    </>
  )
}

function ToolMesh({ tool }: { tool: Exclude<Tool, null> }) {
  switch (tool) {
    case 'hammer':
      return (<group rotation-x={Math.PI / 2}>
        <mesh geometry={GEO.cylLo} material={lambert('#8a5a35')} scale={[0.018, 0.22, 0.018]} position-y={0.08} />
        <mesh geometry={GEO.box} material={lambert('#8b95a3')} scale={[0.1, 0.05, 0.05]} position-y={0.19} />
      </group>)
    case 'shovel':
      return (<group rotation-x={0.4}>
        <mesh geometry={GEO.cylLo} material={lambert('#8a5a35')} scale={[0.018, 0.55, 0.018]} position-y={-0.05} />
        <mesh geometry={GEO.box} material={lambert('#c8102e')} scale={[0.14, 0.16, 0.02]} position-y={-0.34} />
      </group>)
    case 'tray':
      return <mesh geometry={GEO.cyl} material={lambert('#c98a4b')} scale={[0.14, 0.02, 0.14]} position={[-0.05, 0, 0.08]} />
    case 'ornament':
      return <mesh geometry={GEO.sphereLo} material={basic('#ff3b4e')} scale={0.06} position-y={-0.05} />
    case 'clipboard':
      return <mesh geometry={GEO.box} material={lambert('#f8f6f0')} scale={[0.12, 0.16, 0.015]} position={[0, 0, 0.05]} rotation-x={-0.6} />
    case 'brush':
      return <mesh geometry={GEO.cylLo} material={lambert('#f2c14e')} scale={[0.015, 0.14, 0.015]} />
  }
}
