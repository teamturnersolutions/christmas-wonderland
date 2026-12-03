/**
 * Walkable path graph built from the district registry:
 * a ring around the giant tree, spokes (streets) out to each district entrance,
 * and tagged activity spots near each entrance.
 */
import { DISTRICTS, districtRotation, entrancePoint, type DistrictId } from '../districts/registry'

export type Archetype = 'toymaker' | 'runner' | 'baker' | 'decorator' | 'cleaner' | 'vendor' | 'resident' | 'supervisor'
export type SpotKind = 'path' | 'work' | 'pickup' | 'dropoff' | 'social' | 'play'

export interface PathNode {
  id: number
  x: number
  z: number
  district: DistrictId
  kind: SpotKind
  /** Archetypes that work at this spot. */
  workers: Archetype[]
  edges: number[]
}

export const RING_RADIUS = 6.2
const RING_NODES = 12

interface SpotDef { dx: number; dz: number; kind: SpotKind; workers?: Archetype[] }

/** Activity spots in a district's local frame (+z faces the plaza, origin = entrance). */
const SPOTS: Partial<Record<DistrictId, SpotDef[]>> = {
  plaza: [],
  workshop: [
    { dx: -2.2, dz: 0.8, kind: 'work', workers: ['toymaker'] },
    { dx: 2.2, dz: 0.8, kind: 'work', workers: ['toymaker', 'supervisor'] },
    { dx: 0, dz: 1.8, kind: 'pickup', workers: ['supervisor'] },
  ],
  toy_factory: [
    { dx: -2, dz: 0.8, kind: 'work', workers: ['toymaker'] },
    { dx: 2, dz: 1.0, kind: 'pickup' },
  ],
  market: [
    { dx: -2.4, dz: -0.6, kind: 'work', workers: ['vendor', 'baker'] },
    { dx: 2.4, dz: -0.6, kind: 'work', workers: ['baker', 'vendor'] },
    { dx: 0, dz: 1.4, kind: 'social' },
  ],
  residential: [
    { dx: -2.8, dz: -0.4, kind: 'dropoff', workers: ['resident'] },
    { dx: 2.8, dz: -0.4, kind: 'dropoff', workers: ['resident'] },
    { dx: 0, dz: 1.2, kind: 'social', workers: ['resident'] },
  ],
  winter_forest: [
    { dx: -2, dz: 0.5, kind: 'work', workers: ['cleaner'] },
    { dx: 2, dz: 0.5, kind: 'play' },
  ],
  frozen_pond: [
    { dx: -2.6, dz: 0.4, kind: 'play' },
    { dx: 2.6, dz: 0.4, kind: 'play', workers: ['cleaner'] },
  ],
  elfis_hideout: [{ dx: 1.6, dz: 0.8, kind: 'play' }],
  memory_tree: [{ dx: -1.4, dz: 0.8, kind: 'work', workers: ['decorator'] }],
  jingle_keys: [
    { dx: -1.8, dz: 0.6, kind: 'social' },
    { dx: 1.8, dz: 0.6, kind: 'play' },
  ],
}

export interface PathGraph {
  nodes: PathNode[]
  /** Streets: [ringNodeId, entranceNodeId] pairs, used to draw roads. */
  streets: [number, number][]
}

export function buildGraph(): PathGraph {
  const nodes: PathNode[] = []
  const add = (x: number, z: number, district: DistrictId, kind: SpotKind, workers: Archetype[] = []) => {
    const n: PathNode = { id: nodes.length, x, z, district, kind, workers, edges: [] }
    nodes.push(n)
    return n
  }
  const link = (a: PathNode, b: PathNode) => {
    if (!a.edges.includes(b.id)) a.edges.push(b.id)
    if (!b.edges.includes(a.id)) b.edges.push(a.id)
  }

  // Ring around the giant tree. Decorators work on the ring; cleaners sweep it.
  const ring: PathNode[] = []
  for (let i = 0; i < RING_NODES; i++) {
    const a = (i / RING_NODES) * Math.PI * 2
    const workers: Archetype[] = i % 3 === 0 ? ['decorator'] : i % 3 === 1 ? ['cleaner'] : []
    ring.push(add(Math.cos(a) * RING_RADIUS, Math.sin(a) * RING_RADIUS, 'plaza', workers.length ? 'work' : 'social', workers))
  }
  ring.forEach((n, i) => link(n, ring[(i + 1) % RING_NODES]))

  const streets: [number, number][] = []
  for (const d of DISTRICTS) {
    if (d.id === 'plaza') continue
    const [ex, ez] = entrancePoint(d)
    const door = add(ex, ez, d.id, 'path')
    // Nearest ring node becomes the start of the street.
    const nearest = ring.reduce((best, n) => (Math.hypot(n.x - ex, n.z - ez) < Math.hypot(best.x - ex, best.z - ez) ? n : best))
    link(nearest, door)
    streets.push([nearest.id, door.id])

    const rot = districtRotation(d)
    const cos = Math.cos(rot), sin = Math.sin(rot)
    for (const s of SPOTS[d.id] ?? []) {
      // local (+x right, +z toward plaza) -> world
      const wx = ex + s.dx * cos + s.dz * sin
      const wz = ez - s.dx * sin + s.dz * cos
      link(door, add(wx, wz, d.id, s.kind, s.workers))
    }
  }
  return { nodes, streets }
}

/** Breadth-first shortest path (graph is small and unweighted enough). */
export function findPath(graph: PathGraph, from: number, to: number): number[] {
  if (from === to) return [from]
  const prev = new Map<number, number>([[from, -1]])
  const queue = [from]
  while (queue.length) {
    const cur = queue.shift()!
    for (const next of graph.nodes[cur].edges) {
      if (prev.has(next)) continue
      prev.set(next, cur)
      if (next === to) {
        const path = [to]
        let p = cur
        while (p !== -1) { path.unshift(p); p = prev.get(p)! }
        return path
      }
      queue.push(next)
    }
  }
  return [from]
}

const ARCHETYPE_LABEL: Record<Archetype, string> = {
  toymaker: 'Toy maker', runner: 'Gift runner', baker: 'Baker', decorator: 'Decorator', cleaner: 'Snow cleaner',
  vendor: 'Market vendor', resident: 'Resident elf', supervisor: 'Workshop supervisor',
}
export const archetypeLabel = (a: Archetype) => ARCHETYPE_LABEL[a]
