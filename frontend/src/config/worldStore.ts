import { useEffect } from 'react'
import { create } from 'zustand'
import { api } from '../api/client'
import type { WorldConfig } from '../api/types'

/**
 * World Configuration store. The 3D world (Phase 2+) reads ONLY from here;
 * Candy Cane Studio writes through the API, and the server pushes updates via SSE.
 */
interface WorldState {
  config: WorldConfig | null
  connected: boolean
  set: (c: WorldConfig) => void
}

export const useWorld = create<WorldState>((set, get) => ({
  config: null,
  connected: false,
  set: (c) => {
    const cur = get().config
    if (!cur || c.version >= cur.version) set({ config: c })
  },
}))

export function useWorldSync() {
  useEffect(() => {
    const store = useWorld.getState()
    api.get<WorldConfig>('/world/config').then(store.set).catch(() => {})
    const es = new EventSource('/api/v1/stream')
    es.addEventListener('world', (e) => store.set(JSON.parse((e as MessageEvent).data)))
    es.onopen = () => {
      useWorld.setState({ connected: true })
      api.get<WorldConfig>('/world/config').then(store.set).catch(() => {})
    }
    es.onerror = () => useWorld.setState({ connected: false })
    return () => es.close()
  }, [])
}
