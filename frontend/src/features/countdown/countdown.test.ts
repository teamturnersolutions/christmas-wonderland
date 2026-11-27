import { describe, expect, it } from 'vitest'
import { clockOffset, remaining } from './countdown'

describe('countdown', () => {
  it('splits remaining time', () => {
    const target = Date.parse('2026-12-25T00:00:00-05:00')
    const now = Date.parse('2026-11-27T00:30:15-05:00')
    expect(remaining(target, now)).toMatchObject({ days: 27, hours: 23, minutes: 29, seconds: 45 })
  })
  it('never goes negative', () => {
    expect(remaining(0, 1000).total).toBe(0)
  })
  it('handles DST-free absolute instants', () => {
    // Nov 1 2026 DST ends; target is an absolute instant so math is unaffected
    const r = remaining(Date.parse('2026-12-25T05:00:00Z'), Date.parse('2026-10-25T04:00:00Z'))
    expect(r.days).toBe(61)
    expect(r.hours).toBe(1)
  })
  it('computes clock offset', () => {
    expect(clockOffset('2026-01-01T00:00:10Z', Date.parse('2026-01-01T00:00:00Z'))).toBe(10000)
  })
})
