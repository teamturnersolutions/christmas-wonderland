import { describe, expect, it } from 'vitest'
import { buildGraph, findPath } from './paths'
import { VillageSim } from './village'

function run(sim: VillageSim, seconds: number, dt = 1 / 30) {
  for (let t = 0; t < seconds; t += dt) sim.step(dt)
}

describe('path graph', () => {
  it('connects every district to the plaza', () => {
    const g = buildGraph()
    const districts = new Set(g.nodes.map((n) => n.district))
    expect(districts.size).toBe(10)
    for (const n of g.nodes) expect(findPath(g, 0, n.id).at(-1)).toBe(n.id)
  })
})

describe('village simulation', () => {
  it('is deterministic for a seed', () => {
    const a = new VillageSim(20, 7), b = new VillageSim(20, 7)
    run(a, 20); run(b, 20)
    expect(a.agents.map((x) => [x.x.toFixed(3), x.state])).toEqual(b.agents.map((x) => [x.x.toFixed(3), x.state]))
  })

  it('produces varied behaviours', () => {
    const sim = new VillageSim(30, 1)
    const seen = new Set<string>()
    for (let i = 0; i < 1800; i++) { sim.step(1 / 30); sim.agents.forEach((a) => seen.add(a.state)) }
    for (const s of ['walk', 'work', 'idle']) expect(seen).toContain(s)
    expect(sim.agents.some((a) => a.archetype === 'runner')).toBe(true)
  })

  it('runners deliver gifts', () => {
    const sim = new VillageSim(16, 3)
    sim.setParams({ delivery_frequency: 1, movement_speed: 2 })
    let carried = false
    for (let i = 0; i < 3000 && !carried; i++) { sim.step(1 / 30); carried = sim.agents.some((a) => a.carrying) }
    expect(carried).toBe(true)
  })

  it('population density controls active elves', () => {
    const sim = new VillageSim(40, 1)
    sim.setParams({ population_density: 0.25 })
    expect(sim.activeCount()).toBe(10)
    sim.setParams({ population_density: 1 })
    expect(sim.activeCount()).toBe(40)
  })

  it('panic mode moves elves further than cozy mode', () => {
    const distance = (speed: number) => {
      const sim = new VillageSim(20, 5)
      sim.setParams({ movement_speed: speed, activity_frequency: 1, idle_frequency: 0 })
      const start = sim.agents.map((a) => [a.x, a.z])
      let total = 0
      for (let i = 0; i < 600; i++) {
        sim.step(1 / 30)
        sim.agents.forEach((a, j) => { total += Math.hypot(a.x - start[j][0], a.z - start[j][1]); start[j] = [a.x, a.z] })
      }
      return total
    }
    expect(distance(3)).toBeGreaterThan(distance(0.8) * 1.8)
  })
})
