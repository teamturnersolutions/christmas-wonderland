import { greeting, remaining } from './countdown'
import { useNow, useSeason } from './useSeason'

const units = ['days', 'hours', 'minutes', 'seconds'] as const

export function Countdown({ compact = false }: { compact?: boolean }) {
  const state = useSeason()
  const now = useNow(state?.offset ?? 0)
  if (!state) {
    return <div className="text-center text-snow/70">Checking the North Pole clock…</div>
  }
  const target = Date.parse(state.season.christmas_at)
  const r = remaining(target, now)
  const isChristmas = r.total === 0 && now - target < 86_400_000
  const size = compact ? 'text-3xl sm:text-4xl' : 'text-5xl sm:text-7xl'

  return (
    <section aria-label="Christmas countdown" className="text-center">
      <p className="font-display text-gold-300 tracking-wide text-sm uppercase">
        Christmas {state.season.year} countdown
      </p>
      {isChristmas ? (
        <p className={`font-display ${size} text-gold-500 my-3`}>🎄 Merry Christmas! 🎄</p>
      ) : (
        <div className="mt-3 flex justify-center gap-2 sm:gap-4" role="timer" aria-live="off">
          {units.map((u) => (
            <div key={u} className="min-w-[4.2rem] sm:min-w-[6rem] rounded-2xl bg-pine-950/60 border border-gold-500/30 px-2 py-3 shadow-lg">
              <div className={`font-display ${size} tabular-nums text-snow`}>{String(r[u]).padStart(2, '0')}</div>
              <div className="text-[0.7rem] uppercase tracking-widest text-gold-300/80">{u}</div>
            </div>
          ))}
        </div>
      )}
      {!compact && <p className="mt-4 text-snow/85">{greeting(r.days, isChristmas)}</p>}
    </section>
  )
}
