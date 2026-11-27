import { useEffect, useState } from 'react'
import { api } from '../../api/client'
import type { Season } from '../../api/types'
import { clockOffset } from './countdown'

const KEY = 'cw.season'
interface Cached { season: Season; offset: number }

function readCache(): Cached | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Cached) : null
  } catch {
    return null
  }
}

/** Season info from the server, cached for offline use, plus the server clock offset. */
export function useSeason() {
  const [state, setState] = useState<Cached | null>(readCache)
  useEffect(() => {
    let alive = true
    api.get<Season>('/season/current')
      .then((season) => {
        const next = { season, offset: clockOffset(season.server_now, Date.now()) }
        localStorage.setItem(KEY, JSON.stringify(next))
        if (alive) setState(next)
      })
      .catch(() => { /* offline: keep cached */ })
    return () => { alive = false }
  }, [])
  return state
}

export function useNow(offset: number, intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now() + offset)
  useEffect(() => {
    setNow(Date.now() + offset)
    const id = setInterval(() => setNow(Date.now() + offset), intervalMs)
    return () => clearInterval(id)
  }, [offset, intervalMs])
  return now
}
