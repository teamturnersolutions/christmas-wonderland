import { useWorld } from '../../config/worldStore'

const modeNames: Record<string, string> = { cozy: 'Cozy Christmas', busy: 'Busy Season', panic: 'Panic Mode!', silent: 'Silent Night' }

/** Phase 2 will mount the React Three Fiber world here. Until then, show the live config it will consume. */
export default function WonderlandPage() {
  const { config, connected } = useWorld()
  return (
    <div className="max-w-xl mx-auto text-center space-y-5">
      <h1 className="font-display text-4xl text-gold-500">The North Pole Metropolis</h1>
      <p className="text-snow/80">
        The 3D Christmas Plaza is the next thing being built (Phase 2). The elves have poured the foundations —
        below is the live village status it will run on.
      </p>
      <div className="rounded-3xl bg-pine-950/70 border border-holo/40 p-5 text-left">
        <div className="flex justify-between text-sm">
          <span className="text-holo">Village status</span>
          <span className={connected ? 'text-holo' : 'text-snow/50'}>{connected ? '● live' : '○ reconnecting'}</span>
        </div>
        <p className="font-display text-2xl mt-2">{config ? modeNames[config.mode] ?? config.mode : '…'}</p>
        {config?.mode_expires_at && (
          <p className="text-sm text-gold-300">Returns to {modeNames[config.previous_mode ?? 'cozy']} at {new Date(config.mode_expires_at).toLocaleTimeString()}</p>
        )}
      </div>
    </div>
  )
}
