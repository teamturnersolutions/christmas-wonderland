/**
 * Village simulation: pure TypeScript, no React or three.js.
 * Deterministic paths + behaviour states + seeded randomness. The renderer reads agents each frame.
 */
import { buildGraph, findPath, type Archetype, type PathGraph, type PathNode } from './paths'
import { mulberry32, pick, range, weighted, type Rng } from './rng'

export type ElfState = 'walk' | 'work' | 'idle' | 'social' | 'celebrate' | 'play'

export interface SimParams {
  movement_speed: number
  population_density: number
  activity_frequency: number
  mischief_level: number
  idle_frequency: number
  delivery_frequency: number
  environmental_activity: number
}

export const DEFAULT_PARAMS: SimParams = {
  movement_speed: 1, population_density: 0.6, activity_frequency: 0.5, mischief_level: 0.2,
  idle_frequency: 0.4, delivery_frequency: 0.4, environmental_activity: 0.5,
}

export interface Agent {
  id: number
  seed: number
  archetype: Archetype
  isElfis: boolean
  x: number
  z: number
  heading: number
  state: ElfState
  /** Seconds remaining in a non-walking state. */
  timer: number
  /** Seconds spent in the current state (drives animation phase). */
  stateTime: number
  path: number[]
  node: number
  carrying: boolean
  /** Per-elf walking pace multiplier for variety. */
  pace: number
  /** Agent this elf is chatting with, if any. */
  partner: number
}

/** Population mix, in priority order. Elves earlier in the list stay visible at low density. */
const MIX: Archetype[] = [
  'toymaker', 'runner', 'decorator', 'baker', 'resident', 'vendor', 'cleaner', 'supervisor',
  'runner', 'toymaker', 'resident', 'decorator', 'baker', 'runner', 'cleaner', 'toymaker',
]

const BASE_SPEED = 1.6 // world units per second

export class VillageSim {
  readonly graph: PathGraph
  readonly agents: Agent[]
  params: SimParams = { ...DEFAULT_PARAMS }
  /** Global multiplier applied by temporary events (e.g. a parade). */
  private rng: Rng
  private byKind: Map<string, number[]>
  elapsed = 0

  constructor(maxElves: number, seed = 2026) {
    this.graph = buildGraph()
    this.rng = mulberry32(seed)
    this.byKind = new Map()
    for (const n of this.graph.nodes) {
      push(this.byKind, `kind:${n.kind}`, n.id)
      for (const w of n.workers) push(this.byKind, `work:${w}`, n.id)
    }
    this.agents = []
    for (let i = 0; i < maxElves; i++) this.agents.push(this.spawn(i, MIX[i % MIX.length], false))
    this.agents.push(this.spawn(maxElves, 'resident', true)) // Elfis is always last
  }

  /** Number of regular elves currently active given population density. Elfis is extra. */
  activeCount(): number {
    const regular = this.agents.length - 1
    return Math.max(1, Math.round(regular * this.params.population_density))
  }

  isActive(a: Agent): boolean {
    return a.isElfis || a.id < this.activeCount()
  }

  setParams(p: Partial<SimParams>) {
    this.params = { ...this.params, ...p }
  }

  step(dt: number) {
    dt = Math.min(dt, 0.1)
    this.elapsed += dt
    for (const a of this.agents) {
      if (!this.isActive(a)) continue
      a.stateTime += dt
      if (a.state === 'walk') this.walk(a, dt)
      else {
        a.timer -= dt * (0.6 + this.params.activity_frequency)
        if (a.timer <= 0) this.chooseNext(a)
      }
    }
  }

  /** Trigger a short village-wide celebration (used by events and tests). */
  celebrate(seconds = 4) {
    for (const a of this.agents) {
      if (!this.isActive(a)) continue
      this.setState(a, 'celebrate', seconds)
    }
  }

  // ---------------------------------------------------------------------------

  private spawn(id: number, archetype: Archetype, isElfis: boolean): Agent {
    const rng = this.rng
    const start = pick(rng, this.graph.nodes)
    const a: Agent = {
      id, seed: Math.floor(rng() * 1e9), archetype, isElfis,
      x: start.x + range(rng, -0.4, 0.4), z: start.z + range(rng, -0.4, 0.4), heading: rng() * Math.PI * 2,
      state: 'idle', timer: range(rng, 0, 3), stateTime: 0, path: [], node: start.id, carrying: false,
      pace: range(rng, 0.85, 1.15), partner: -1,
    }
    return a
  }

  private setState(a: Agent, state: ElfState, seconds: number) {
    if (a.partner >= 0 && state !== 'social') {
      const p = this.agents[a.partner]
      if (p && p.partner === a.id) p.partner = -1
      a.partner = -1
    }
    a.state = state
    a.timer = seconds
    a.stateTime = 0
  }

  private walk(a: Agent, dt: number) {
    const target = this.graph.nodes[a.path[0]]
    if (!target) return this.arrive(a)
    const speed = BASE_SPEED * this.params.movement_speed * a.pace * (a.carrying ? 0.9 : 1)
    const dx = target.x - a.x, dz = target.z - a.z
    const dist = Math.hypot(dx, dz)
    const stepLen = speed * dt
    a.heading = turnToward(a.heading, Math.atan2(dx, dz), dt * 8)
    if (dist <= stepLen) {
      a.x = target.x
      a.z = target.z
      a.node = target.id
      a.path.shift()
      if (!a.path.length) this.arrive(a)
    } else {
      a.x += (dx / dist) * stepLen
      a.z += (dz / dist) * stepLen
    }
  }

  private arrive(a: Agent) {
    const node = this.graph.nodes[a.node]
    const p = this.params
    const rng = this.rng

    // Gift runners: pick up at workshop/factory, deliver to houses.
    if (a.archetype === 'runner') {
      if (node.kind === 'pickup') a.carrying = true
      else if (node.kind === 'dropoff' && a.carrying) {
        a.carrying = false
        return this.setState(a, 'celebrate', 1.2)
      }
      return this.setState(a, 'idle', range(rng, 0.3, 1.5) * (1.4 - p.delivery_frequency))
    }

    if (a.isElfis) {
      return this.setState(a, rng() < 0.5 + p.mischief_level * 0.4 ? 'play' : 'idle', range(rng, 2, 5))
    }

    if (node.workers.includes(a.archetype)) {
      return this.setState(a, 'work', range(rng, 4, 9) * (1.3 - p.activity_frequency * 0.8))
    }

    const nearby = this.findIdleNeighbour(a)
    const choice = weighted(rng, {
      idle: p.idle_frequency * 2,
      social: nearby ? 1.5 : 0,
      celebrate: p.mischief_level * 0.6,
      play: node.kind === 'play' ? 1.5 : p.mischief_level * 0.4,
      walk: 0.6 + p.activity_frequency,
    })
    if (choice === 'walk') return this.chooseNext(a)
    if (choice === 'social' && nearby) {
      const t = range(rng, 3, 6)
      this.setState(a, 'social', t)
      this.setState(nearby, 'social', t)
      a.partner = nearby.id
      nearby.partner = a.id
      a.heading = Math.atan2(nearby.x - a.x, nearby.z - a.z)
      nearby.heading = Math.atan2(a.x - nearby.x, a.z - nearby.z)
      return
    }
    this.setState(a, choice as ElfState, range(rng, 1.5, 4) * (choice === 'idle' ? 1 + p.idle_frequency : 1))
  }

  private findIdleNeighbour(a: Agent): Agent | undefined {
    return this.agents.find((b) => b !== a && this.isActive(b) && !b.isElfis && b.state === 'idle' && b.partner < 0
      && Math.hypot(b.x - a.x, b.z - a.z) < 2.2)
  }

  private chooseNext(a: Agent) {
    const rng = this.rng
    let goal: number
    const own = this.byKind.get(`work:${a.archetype}`) ?? []
    if (a.archetype === 'runner') {
      goal = pick(rng, this.byKind.get(a.carrying ? 'kind:dropoff' : 'kind:pickup')!)
    } else if (a.isElfis) {
      goal = pick(rng, [...(this.byKind.get('kind:play') ?? []), ...(this.byKind.get('kind:social') ?? [])])
    } else if (own.length && rng() < 0.45 + this.params.activity_frequency * 0.45) {
      goal = pick(rng, own)
    } else {
      goal = pick(rng, [...(this.byKind.get('kind:social') ?? []), ...(this.byKind.get('kind:play') ?? []), ...(this.byKind.get('kind:path') ?? [])])
    }
    const path = findPath(this.graph, a.node, goal)
    path.shift() // current node
    if (!path.length) return this.setState(a, 'idle', 1)
    this.setState(a, 'walk', 0)
    a.path = path
  }
}

function push(map: Map<string, number[]>, key: string, v: number) {
  const list = map.get(key)
  if (list) list.push(v)
  else map.set(key, [v])
}

function turnToward(current: number, target: number, maxStep: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI
  if (diff < -Math.PI) diff += Math.PI * 2
  return current + Math.max(-maxStep, Math.min(maxStep, diff))
}

export type { PathNode }
