/** Shared audio bus for all houses: one AudioContext, master/music/effects gains, persisted volume settings. */
import { create } from 'zustand'

export interface AudioSettings {
  master: number
  music: number
  sfx: number
  muted: boolean
}

const KEY = 'cw.audio'
const DEFAULTS: AudioSettings = { master: 0.9, music: 0.55, sfx: 0.9, muted: false }

function load(): AudioSettings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return { ...DEFAULTS }
  }
}

interface AudioSettingsState extends AudioSettings {
  update: (p: Partial<AudioSettings>) => void
}

export const useAudioSettings = create<AudioSettingsState>((set, get) => ({
  ...load(),
  update: (p) => {
    set(p)
    const { master, music, sfx, muted } = get()
    localStorage.setItem(KEY, JSON.stringify({ master, music, sfx, muted }))
    audioBus.apply()
  },
}))

type AudioCtor = typeof AudioContext

export class AudioBus {
  ctx: AudioContext | null = null
  master: GainNode | null = null
  music: GainNode | null = null
  sfx: GainNode | null = null

  get supported(): boolean {
    return typeof window !== 'undefined' && !!(window.AudioContext || (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext)
  }

  /** Create the context lazily (browsers only allow sound after a user gesture). */
  ensure(): AudioContext | null {
    if (this.ctx) return this.ctx
    if (!this.supported) return null
    const Ctor: AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: AudioCtor }).webkitAudioContext
    const ctx = new Ctor({ latencyHint: 'interactive' })
    this.master = ctx.createGain()
    this.music = ctx.createGain()
    this.sfx = ctx.createGain()
    this.music.connect(this.master)
    this.sfx.connect(this.master)
    this.master.connect(ctx.destination)
    this.ctx = ctx
    this.apply()
    return ctx
  }

  /** Call from a click/tap/keypress handler to start or resume audio. */
  async unlock(): Promise<AudioContext | null> {
    const ctx = this.ensure()
    if (ctx && ctx.state !== 'running') {
      try { await ctx.resume() } catch { /* still blocked; the game runs silently */ }
    }
    return ctx
  }

  apply() {
    const ctx = this.ctx
    if (!ctx || !this.master || !this.music || !this.sfx) return
    const s = useAudioSettings.getState()
    const t = ctx.currentTime
    this.master.gain.setTargetAtTime(s.muted ? 0 : s.master, t, 0.02)
    this.music.gain.setTargetAtTime(s.music, t, 0.02)
    this.sfx.gain.setTargetAtTime(s.sfx, t, 0.02)
  }

  /** Freeze all audio (and the audio clock) e.g. while paused. */
  suspend() {
    if (this.ctx?.state === 'running') void this.ctx.suspend()
  }

  async resume() {
    if (this.ctx && this.ctx.state !== 'running') {
      try { await this.ctx.resume() } catch { /* ignore */ }
    }
  }
}

export const audioBus = new AudioBus()
