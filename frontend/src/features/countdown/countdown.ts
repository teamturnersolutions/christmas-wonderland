/** Pure countdown math (unit-tested). Targets are absolute instants computed by the server in the household timezone. */
export interface Remaining {
  total: number
  days: number
  hours: number
  minutes: number
  seconds: number
}

export function remaining(targetMs: number, nowMs: number): Remaining {
  const total = Math.max(0, targetMs - nowMs)
  const s = Math.floor(total / 1000)
  return {
    total,
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  }
}

/** Server clock offset so a device with a wrong clock still counts correctly. */
export function clockOffset(serverNowIso: string, deviceNowMs: number): number {
  const server = Date.parse(serverNowIso)
  return Number.isFinite(server) ? server - deviceNowMs : 0
}

export function greeting(daysLeft: number, isChristmas: boolean): string {
  if (isChristmas) return 'Merry Christmas! 🎄 Santa has been!'
  if (daysLeft === 0) return "It's Christmas Eve! Listen for sleigh bells…"
  if (daysLeft <= 7) return 'The elves are working double shifts!'
  if (daysLeft <= 24) return 'The North Pole is buzzing with excitement!'
  return 'The workshop is warming up for another magical season.'
}
