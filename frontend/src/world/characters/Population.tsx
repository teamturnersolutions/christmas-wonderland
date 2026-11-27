import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { VillageSim, type Agent, type SimParams } from '../simulation/village'
import { Elf } from './Elf'

export function Population({ maxElves, params, selectedElf, onSelectElf }: {
  maxElves: number; params: SimParams; selectedElf: number | null; onSelectElf: (a: Agent) => void
}) {
  const sim = useMemo(() => new VillageSim(maxElves), [maxElves])
  useEffect(() => { sim.setParams(params) }, [sim, params])
  // Negative priority: step the simulation before elves read their positions this frame.
  useFrame((_, dt) => sim.step(dt), -1)
  return (
    <group>
      {sim.agents.map((a) => <Elf key={a.id} agent={a} sim={sim} selected={selectedElf === a.id} onSelect={onSelectElf} />)}
    </group>
  )
}
