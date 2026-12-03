/**
 * JSON-driven Experience Registry.
 * Discovers side-game plugins from `/games/manifest.json` and each plugin's
 * `experience.json` (conforming to `games/schema/experience.schema.json`).
 */
import { useEffect, useState } from 'react'

export interface ExperienceManifest {
  schemaVersion: '1.0'
  id: string
  name: string
  emoji: string
  tagline: string
  category?: string
  district: {
    id: string
    name: string
    actionLabel: string
  }
  entry: string
  controls?: ('touch' | 'mouse' | 'keyboard')[]
  capabilities?: {
    audio?: boolean
    progress?: boolean
    pause?: boolean
  }
}

let cached: ExperienceManifest[] | null = null
let inflight: Promise<ExperienceManifest[]> | null = null

export async function fetchExperiences(): Promise<ExperienceManifest[]> {
  if (cached) return cached
  if (inflight) return inflight
  inflight = (async () => {
    try {
      const res = await fetch('/games/manifest.json', { cache: 'no-cache' })
      if (!res.ok) return []
      const root = (await res.json()) as { experiences?: string[] }
      const ids = Array.isArray(root.experiences) ? root.experiences : []
      const items = await Promise.all(
        ids.map(async (id) => {
          try {
            const r = await fetch(`/games/${id}/experience.json`, { cache: 'no-cache' })
            if (!r.ok) return null
            const doc = (await r.json()) as ExperienceManifest
            return doc?.id && doc?.entry && doc?.district ? doc : null
          } catch {
            return null
          }
        }),
      )
      cached = items.filter((x): x is ExperienceManifest => x !== null)
      return cached
    } catch {
      return []
    } finally {
      inflight = null
    }
  })()
  return inflight
}

export function useExperiences(): ExperienceManifest[] {
  const [list, setList] = useState<ExperienceManifest[]>(cached ?? [])
  useEffect(() => {
    let alive = true
    fetchExperiences().then((items) => { if (alive) setList(items) })
    return () => { alive = false }
  }, [])
  return list
}

export function useExperience(id: string | undefined) {
  const list = useExperiences()
  const [loading, setLoading] = useState(!cached)
  useEffect(() => {
    if (cached) { setLoading(false); return }
    fetchExperiences().finally(() => setLoading(false))
  }, [])
  return { loading, def: list.find((e) => e.id === id) ?? null }
}
