export interface Season {
  year: number
  timezone: string
  christmas_at: string
  elfis_arrival_at: string
  today: string
  server_now: string
}

export interface Entry {
  id: string
  kind: 'elfis' | 'family'
  caption: string
  contributor_name: string
  taken_at: string
  width: number
  height: number
  status: string
  image_url: string
  thumb_url: string
}

export interface Discovery {
  id: string
  discovery_date: string
  captured_at: string
  discoverer_name: string
  caption: string
  status: 'active' | 'void'
  entry: Entry | null
}

export interface Hint {
  id: string
  order: number
  type: string
  text: string
}

export interface AdminHint extends Hint {
  day: string
  difficulty: string
  release_at: string | null
}

export interface ElfisToday {
  date: string
  arrived: boolean
  hints: Hint[]
  hints_remaining: number
  next_hint_at: string | null
  discovery: Discovery | null
  found_this_season: number
}

export interface WorldConfig {
  mode: string
  previous_mode: string | null
  mode_expires_at: string | null
  simulation: Record<string, number>
  atmosphere: Record<string, number | boolean>
  version: number
}
