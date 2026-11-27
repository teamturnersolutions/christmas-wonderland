/** Adaptive rendering quality. Detected from device hints, overridable, and lowered at runtime if FPS drops. */
export type Tier = 'low' | 'medium' | 'high'

export interface TierSettings {
  dpr: [number, number]
  elves: number
  snow: number
  forest: number
  shadows: boolean
  antialias: boolean
}

export const TIERS: Record<Tier, TierSettings> = {
  low: { dpr: [1, 1], elves: 14, snow: 700, forest: 110, shadows: false, antialias: false },
  medium: { dpr: [1, 1.5], elves: 26, snow: 1600, forest: 180, shadows: false, antialias: true },
  high: { dpr: [1, 2], elves: 40, snow: 3000, forest: 260, shadows: true, antialias: true },
}

const KEY = 'cw.quality'
export type QualityPref = Tier | 'auto'

export function getQualityPref(): QualityPref {
  const v = localStorage.getItem(KEY)
  return v === 'low' || v === 'medium' || v === 'high' ? v : 'auto'
}

export function setQualityPref(p: QualityPref) {
  if (p === 'auto') localStorage.removeItem(KEY)
  else localStorage.setItem(KEY, p)
}

export function detectTier(): Tier {
  const pref = getQualityPref()
  if (pref !== 'auto') return pref
  const nav = navigator as Navigator & { deviceMemory?: number }
  const mem = nav.deviceMemory ?? 8
  const cores = nav.hardwareConcurrency ?? 4
  const coarse = window.matchMedia?.('(pointer: coarse)').matches
  const mobile = coarse || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)
  if (mobile) return cores >= 8 && mem >= 6 ? 'medium' : 'low'
  return cores >= 8 && mem >= 8 ? 'high' : 'medium'
}

export function lowerTier(t: Tier): Tier {
  return t === 'high' ? 'medium' : 'low'
}

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}
