import { describe, expect, it } from 'vitest'
// @ts-expect-error plain JS module in the games container
import { createSession, judgeTap, summarize, sweepMissed } from '../../../games/jingle-keys/engine.js'
// @ts-expect-error plain JS module in the games container
import { SONGS } from '../../../games/jingle-keys/songs.js'

describe('Jingle Keys rhythm engine', () => {
  it('scores a perfect hit and increments combo', () => {
    const s = createSession(SONGS[0], 'jam')
    const first = s.notes[0]
    const hit = judgeTap(s, first.lane, first.time + 0.02)
    expect(hit).not.toBeNull()
    expect(hit?.rating).toBe('perfect')
    expect(s.score).toBe(100)
    expect(s.combo).toBe(1)
  })

  it('ignores taps on the wrong lane', () => {
    const s = createSession(SONGS[0], 'jam')
    const first = s.notes[0]
    const wrongLane = (first.lane + 1) % 5
    expect(judgeTap(s, wrongLane, first.time)).toBeNull()
    expect(s.score).toBe(0)
  })

  it('keeps combo in Santa Practice when a note is missed', () => {
    const s = createSession(SONGS[0], 'practice')
    const first = s.notes[0]
    expect(judgeTap(s, first.lane, first.time)).not.toBeNull()
    const second = s.notes[1]
    const missed = sweepMissed(s, second.time + 1.0)
    expect(missed.length).toBeGreaterThanOrEqual(1)
    expect(s.combo).toBe(1)
  })

  it('resets combo on miss in Jingle Jam and summarizes accuracy', () => {
    const s = createSession(SONGS[0], 'jam')
    const first = s.notes[0]
    judgeTap(s, first.lane, first.time)
    sweepMissed(s, s.notes[1].time + 1.0)
    expect(s.combo).toBe(0)
    expect(s.bestCombo).toBe(1)
    const summary = summarize(s)
    expect(summary.accuracy).toBeGreaterThan(0)
    expect(summary.stars).toBeGreaterThanOrEqual(1)
  })
})
