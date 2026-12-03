/**
 * District registry: plain data shared by the 3D world, the simulation's path graph,
 * the quick-nav UI and the 2D fallback. No three.js imports here.
 */
export type DistrictId =
  | 'plaza' | 'workshop' | 'toy_factory' | 'market' | 'residential'
  | 'winter_forest' | 'frozen_pond' | 'elfis_hideout' | 'memory_tree' | 'jingle_keys'

export interface District {
  id: DistrictId
  name: string
  emoji: string
  /** World-space centre on the ground plane (x, z). */
  position: [number, number]
  /** Distance from centre to the front door/entrance, along the district's facing direction. */
  entrance: number
  /** World units that should fit across the smaller screen dimension when focused. */
  view: number
  /** Optional Y-rotation override for the district's front (default: face the plaza). */
  facing?: number
  /** Extra visual-only rotation of the scenery (paths are unaffected), e.g. to show stall fronts to the camera. */
  turn?: number
  description: string
  action?: { label: string; to: string }
}

export const DISTRICTS: District[] = [
  { id: 'plaza', name: 'Christmas Plaza', emoji: '🎄', position: [0, 0], entrance: 0, view: 30,
    description: 'The heart of Wonderland. The giant tree is lit every night, and elves gather here to decorate and celebrate.' },
  { id: 'workshop', name: "Santa's Workshop", emoji: '🔨', position: [-16, -10], entrance: 4.2, view: 17,
    description: 'Toy makers hammer, paint and wrap around the clock. The supervisors keep an eye on the Nice List.',
    action: { label: 'Open Candy Cane Studio', to: '/studio' } },
  { id: 'toy_factory', name: 'Toy Factory', emoji: '🧸', position: [16, -10], entrance: 4.0, view: 17,
    description: 'Chimneys puff, gears turn, and finished toys roll out to the gift delivery station.' },
  { id: 'market', name: 'Christmas Market', emoji: '🍪', position: [16, 10], entrance: 3.2, view: 16, turn: Math.PI,
    description: 'Hot cocoa, gingerbread and peppermint bark. The bakers never seem to run out.' },
  { id: 'residential', name: 'Elf Residential District', emoji: '🏡', position: [-16, 10], entrance: 3.2, view: 19,
    description: 'Cosy cottages where elves rest after a long shift. Gift runners make deliveries here all day.' },
  { id: 'winter_forest', name: 'Winter Forest', emoji: '🌲', position: [0, -21], entrance: 2.5, view: 20,
    description: 'Snowy pines and quiet trails. Snow cleaners start their rounds here every morning.' },
  { id: 'frozen_pond', name: 'Frozen Pond', emoji: '⛸️', position: [0, 18], entrance: 5.0, view: 18,
    description: 'Perfect ice for skating and the occasional snowball ambush.' },
  { id: 'elfis_hideout', name: "Elfis's Hideout", emoji: '🧝', position: [-12, 22], entrance: 2.4, view: 11, facing: Math.PI / 2,
    description: "Elfis's secret clubhouse. Have you found the real Elfis today?",
    action: { label: "Play Where's Elfis?", to: '/elfis' } },
  { id: 'memory_tree', name: 'Family Memory Tree', emoji: '📸', position: [12, 22], entrance: 2.6, view: 13,
    description: 'Every family photo becomes an ornament. The tree grows with every memory.',
    action: { label: 'Open Christmas Memories', to: '/memories' } },
  { id: 'jingle_keys', name: 'Jingle Keys Cottage', emoji: '🎹', position: [21, 0], entrance: 3.4, view: 15,
    description: 'A musical cottage where Christmas friends dance across oversized piano keys!' },
]

export const DISTRICT_BY_ID = Object.fromEntries(DISTRICTS.map((d) => [d.id, d])) as Record<DistrictId, District>

export const WORLD_BOUNDS = 30

/** Y-rotation that turns a district's +Z face toward the plaza (or its configured facing). */
export function districtRotation(d: District): number {
  if (d.facing !== undefined) return d.facing
  const [x, z] = d.position
  return x === 0 && z === 0 ? 0 : Math.atan2(-x, -z)
}

/** Front-door position (x, z) of a district. */
export function entrancePoint(d: District): [number, number] {
  const r = districtRotation(d)
  return [d.position[0] + Math.sin(r) * d.entrance, d.position[1] + Math.cos(r) * d.entrance]
}