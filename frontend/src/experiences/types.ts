/**
 * Village Experience Manager: the standard contract every Wonderland house implements.
 *
 * A house (experience) is a lazily loaded React component that receives an ExperienceHost.
 * The host owns everything shared across houses: navigation back to the village, the audio bus
 * and volume settings, local progress storage, lifecycle (pause when the app is backgrounded),
 * loading and error handling. Houses never touch the router, global audio or other houses' data.
 */
import type { ComponentType } from 'react'
import type { AudioBus } from './audio'

export type LifecycleEvent = 'pause' | 'resume'

export interface ProgressStore {
  /** Read this house's saved progress (or the fallback on first visit). */
  get<T>(fallback: T): T
  set<T>(value: T): void
  update<T>(fallback: T, fn: (current: T) => T): T
}

export interface ExperienceHost {
  /** Experience id, e.g. "jingle-keys". */
  readonly id: string
  /** Leave the house and return to the village (focused on this house's building). */
  exit(): void
  /** Shared Web Audio graph with master/music/effects volume and mute. */
  readonly audio: AudioBus
  /** Per-house progress saved on this device. */
  readonly progress: ProgressStore
  /** Subscribe to pause/resume (e.g. the tab was hidden). Returns an unsubscribe function. */
  onLifecycle(cb: (e: LifecycleEvent) => void): () => void
  /** Report a recoverable problem (logged; never includes personal data). */
  reportError(err: unknown, context?: string): void
}

export interface ExperienceProps {
  host: ExperienceHost
}

export interface ExperienceDefinition {
  id: string
  name: string
  emoji: string
  tagline: string
  /** Village district that hosts this experience (used for "Exit to village"). */
  district?: string
  load: () => Promise<{ default: ComponentType<ExperienceProps> }>
}
