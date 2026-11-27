import { useState } from 'react'
import { ApiError, api } from '../../api/client'
import { useWorld } from '../../config/worldStore'

const MODES = [
  { key: 'cozy', label: 'Cozy Christmas', icon: '☕' },
  { key: 'busy', label: 'Busy Season', icon: '📦' },
  { key: 'panic', label: 'Panic Mode', icon: '🚨' },
  { key: 'silent', label: 'Silent Night', icon: '🌙' },
]
const ATMOS = [
  { key: 'blizzard', label: 'Blizzard' }, { key: 'golden_hour', label: 'Golden Hour' },
  { key: 'northern_lights', label: 'Northern Lights' }, { key: 'silent_night', label: 'Silent Night' },
  { key: 'christmas_morning', label: 'Snowy Christmas Morning' },
]

/** Phase 1: persisted modes/presets broadcast live. Full sliders, events and ops board arrive in Phase 6. */
export function VillageControl() {
  const config = useWorld((s) => s.config)
  const [duration, setDuration] = useState(10)
  const [error, setError] = useState<string | null>(null)
  const call = (p: Promise<unknown>) => p.then(() => setError(null)).catch((e) => setError(e instanceof ApiError ? e.message : 'Failed'))

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-xl bg-berry-700 p-3">{error}</p>}
      <section className="rounded-3xl bg-pine-950/70 border border-holo/30 p-5 space-y-4">
        <h2 className="font-display text-xl text-holo">Village operating mode</h2>
        <p className="text-sm">Current: <b>{config?.mode ?? '…'}</b>
          {config?.mode_expires_at && <> — returns to <b>{config.previous_mode}</b> at {new Date(config.mode_expires_at).toLocaleTimeString()}</>}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {MODES.map((m) => (
            <button key={m.key} onClick={() => call(api.send('POST', '/admin/world/mode', { mode: m.key, duration_minutes: m.key === 'panic' ? duration : null }))}
              className={`rounded-2xl py-4 border-2 ${config?.mode === m.key ? 'border-holo bg-holo/15' : 'border-snow/15 bg-pine-900'}`}>
              <span className="text-2xl block" aria-hidden>{m.icon}</span>{m.label}
            </button>
          ))}
        </div>
        <label className="block text-sm">Panic Mode lasts {duration} minutes, then the village calms down automatically
          <input type="range" min={1} max={60} value={duration} onChange={(e) => setDuration(+e.target.value)} className="w-full accent-berry-500" />
        </label>
      </section>
      <section className="rounded-3xl bg-pine-950/70 border border-holo/30 p-5 space-y-4">
        <h2 className="font-display text-xl text-holo">Atmosphere presets</h2>
        <div className="flex flex-wrap gap-2">
          {ATMOS.map((a) => (
            <button key={a.key} onClick={() => call(api.send('POST', `/admin/world/atmosphere/${a.key}`))} className="rounded-full bg-pine-800 px-4 py-2">{a.label}</button>
          ))}
        </div>
        <p className="text-xs text-snow/50">These settings are saved and pushed live to every open device. You'll see their effect once the 3D plaza arrives in Phase 2.</p>
      </section>
    </div>
  )
}
