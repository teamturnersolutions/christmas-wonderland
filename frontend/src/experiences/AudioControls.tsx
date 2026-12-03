import { useAudioSettings } from './audio'

/** Shared volume controls (master mute + music/effects sliders) for any house. */
export function AudioControls({ compact = false }: { compact?: boolean }) {
  const s = useAudioSettings()
  return (
    <div className={`flex flex-col gap-3 ${compact ? 'text-sm' : 'text-base'}`}>
      <button onClick={() => s.update({ muted: !s.muted })}
        className={`rounded-full px-4 py-2 font-semibold ${s.muted ? 'bg-berry-500' : 'bg-pine-700'}`}>
        {s.muted ? '🔇 Sound off' : '🔊 Sound on'}
      </button>
      {(['music', 'sfx'] as const).map((k) => (
        <label key={k} className="flex items-center gap-3">
          <span className="w-20">{k === 'music' ? '🎵 Music' : '🔔 Effects'}</span>
          <input type="range" min={0} max={1} step={0.05} value={s[k]} disabled={s.muted}
            onChange={(e) => s.update({ [k]: +e.target.value })} className="flex-1 accent-gold-500" aria-label={`${k} volume`} />
        </label>
      ))}
    </div>
  )
}
