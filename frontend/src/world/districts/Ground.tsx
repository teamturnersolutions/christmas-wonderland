import { useMemo } from 'react'
import { DISTRICTS, entrancePoint, type District } from './registry'
import { GEO, lambert } from '../materials'
import { Instanced, Lamp, CandyCane, forestItems, scatter, type InstanceItem } from './props'

const PLAZA_R = 9

function streetsFor(districts: District[]) {
  return districts.filter((d) => d.id !== 'plaza').map((d) => {
    const [ex, ez] = entrancePoint(d)
    const len = Math.hypot(ex, ez)
    const dir = [ex / len, ez / len] as const
    const start = PLAZA_R - 0.6
    const end = len + 1
    return { d, dir, start, end, angle: Math.atan2(dir[1], dir[0]) }
  })
}

function distToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const vx = bx - ax, vz = bz - az
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz)))
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t))
}

/** Snowy ground, cobbled plaza, streets, lamps, snowbanks and the instanced forest. */
export function Ground({ forestCount }: { forestCount: number }) {
  const streets = useMemo(() => streetsFor(DISTRICTS), [])

  const lamps = useMemo(() => {
    const out: [number, number, number][] = []
    streets.forEach((s, i) => {
      for (const [t, side] of [[0.35, 1], [0.78, -1]] as const) {
        const r = s.start + (s.end - s.start) * t
        const sd = side * (i % 2 ? 1 : -1) * 1.55
        out.push([s.dir[0] * r - s.dir[1] * sd, 0, s.dir[1] * r + s.dir[0] * sd])
      }
    })
    // Plaza edge lamps between streets.
    const angles = streets.map((s) => s.angle).sort((a, b) => a - b)
    angles.forEach((a, i) => {
      const next = angles[(i + 1) % angles.length] + (i === angles.length - 1 ? Math.PI * 2 : 0)
      const mid = (a + next) / 2
      out.push([Math.cos(mid) * (PLAZA_R - 0.5), 0, Math.sin(mid) * (PLAZA_R - 0.5)])
    })
    return out
  }, [streets])

  const canes = useMemo(() => streets.flatMap((s) => [-1, 1].map((side) => {
    const r = PLAZA_R + 0.2
    return { p: [s.dir[0] * r - s.dir[1] * side * 1.35, 0, s.dir[1] * r + s.dir[0] * side * 1.35] as [number, number, number], rot: -s.angle + (side > 0 ? Math.PI : 0) }
  })), [streets])

  const { forest, banks } = useMemo(() => {
    const segs = streets.map((s) => [s.dir[0] * s.start, s.dir[1] * s.start, s.dir[0] * s.end, s.dir[1] * s.end])
    const clear = (x: number, z: number, pad: number) => {
      if (Math.hypot(x, z) < PLAZA_R + 2 + pad) return false
      for (const d of DISTRICTS) {
        const r = d.id === 'winter_forest' ? 3.5 : d.id === 'frozen_pond' ? 7 : d.id === 'elfis_hideout' || d.id === 'memory_tree' ? 4.5 : 7.5
        if (Math.hypot(x - d.position[0], z - d.position[1]) < r + pad) return false
      }
      return segs.every(([ax, az, bx, bz]) => distToSegment(x, z, ax, az, bx, bz) > 2.4 + pad)
    }
    const forest = forestItems(scatter(11, forestCount, (x, z) => clear(x, z, 0)))
    const banks: InstanceItem[] = scatter(5, 70, (x, z) => clear(x, z, -1.2) && !clear(x, z, -0.2), 30)
      .map(({ x, z, s }) => ({ p: [x, 0, z], s: [0.9 * s, 0.35 * s, 0.7 * s], r: s * 3 }))
    return { forest, banks }
  }, [streets, forestCount])

  return (
    <group name="ground">
      <mesh geometry={GEO.plane} material={lambert('#eef4fa')} scale={[140, 140, 1]} rotation-x={-Math.PI / 2} receiveShadow />
      {/* cobbled plaza with a walking ring around the tree */}
      <mesh geometry={GEO.circle} material={lambert('#cfd8e3')} scale={PLAZA_R} rotation-x={-Math.PI / 2} position-y={0.01} receiveShadow />
      <mesh geometry={GEO.ring} material={lambert('#b9c4d2')} scale={7.2} rotation-x={-Math.PI / 2} position-y={0.02} receiveShadow />
      <mesh geometry={GEO.circle} material={lambert('#f3f8fd')} scale={3.6} rotation-x={-Math.PI / 2} position-y={0.03} receiveShadow />
      {streets.map(({ d, dir, start, end, angle }) => {
        const len = end - start
        const mid = start + len / 2
        return (
          <mesh key={d.id} geometry={GEO.plane} material={lambert('#d3dce7')} scale={[len, 2.3, 1]}
            position={[dir[0] * mid, 0.015, dir[1] * mid]} rotation={[-Math.PI / 2, 0, angle]} receiveShadow />
        )
      })}
      {lamps.map((p, i) => <Lamp key={i} position={p} />)}
      {canes.map((c, i) => <CandyCane key={i} position={c.p} rotation={c.rot} scale={0.9} />)}
      <Instanced items={banks} geometry={GEO.sphereLo} material={lambert('#f7fbff')} receiveShadow />
      <Instanced items={forest.trunks} geometry={GEO.cylLo} material={lambert('#5a3a24')} />
      <Instanced items={forest.low} geometry={GEO.coneLo} material={lambert('#1b5e3a')} castShadow />
      <Instanced items={forest.high} geometry={GEO.coneLo} material={lambert('#21704a')} castShadow />
      <Instanced items={forest.snow} geometry={GEO.coneLo} material={lambert('#f4f9ff')} />
    </group>
  )
}
