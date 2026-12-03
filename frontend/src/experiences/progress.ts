import type { ProgressStore } from './types'

/** Progress saved on this device (localStorage), namespaced per experience. */
export function createProgress(id: string): ProgressStore {
  const key = `cw.progress.${id}`
  const read = <T,>(fallback: T): T => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? { ...fallback, ...JSON.parse(raw) } : fallback
    } catch {
      return fallback
    }
  }
  return {
    get: read,
    set: (value) => {
      try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage full / private mode */ }
    },
    update(fallback, fn) {
      const next = fn(read(fallback))
      this.set(next)
      return next
    },
  }
}
