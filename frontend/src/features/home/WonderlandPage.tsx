import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../../api/client'
import { useWorld } from '../../config/worldStore'
import { useExperiences } from '../../experiences/registry'
import { WorldFallback } from '../../fallback/WorldFallback'
import { useModelManifest } from '../../world/assets/manifest'
import type { Focus } from '../../world/camera/CameraRig'
import { DISTRICTS, DISTRICT_BY_ID, type DistrictId } from '../../world/districts/registry'
import { detectTier, getQualityPref, hasWebGL, lowerTier, setQualityPref, type QualityPref, type Tier } from '../../world/quality'
import { archetypeLabel, type Archetype } from '../../world/simulation/paths'
import { DEFAULT_PARAMS, type Agent, type SimParams } from '../../world/simulation/village'
import { DEFAULT_ATMOSPHERE, type AtmosphereParams } from '../../world/types'

const WorldCanvas = lazy(() => import('../../world/WorldCanvas'))

type Selection =
  | { kind: 'district'; id: DistrictId }
  | { kind: 'elf'; id: number; archetype: Archetype; isElfis: boolean }
  | null

const MODE_BADGE: Record<string, string> = { cozy: '☕ Cozy Christmas', busy: '📦 Busy Season', panic: '🚨 PANIC MODE!', silent: '🌙 Silent Night' }

const ELF_LINES: Record<Archetype, string> = {
  toymaker: 'Tap, tap, tap! Another wooden train is almost ready.',
  runner: 'Racing presents from the workshop to every cottage in town.',
  baker: 'Smells like gingerbread. Taste-testing is part of the job.',
  decorator: 'No branch left un-tinselled!',
  cleaner: 'Keeping the streets clear so the sleigh can land.',
  vendor: 'Hot cocoa! Get your hot cocoa!',
  resident: 'Just enjoying a snowy stroll around Wonderland.',
  supervisor: 'Checking the list. Then checking it twice.',
}

function focusOn(id: DistrictId, n: number): Focus {
  const d = DISTRICT_BY_ID[id]
  return { x: d.position[0], z: d.position[1], view: d.view, n }
}

class WorldErrorBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onError() }
  render() { return this.state.failed ? null : this.props.children }
}

export default function WonderlandPage() {
  const config = useWorld((s) => s.config)
  const [webgl] = useState(hasWebGL)
  const [failed, setFailed] = useState<string | null>(null)
  const [pref, setPref] = useState<QualityPref>(getQualityPref)
  const [tier, setTier] = useState<Tier>(detectTier)
  const [selection, setSelection] = useState<Selection>(null)
  const [focus, setFocus] = useState<Focus>(() => focusOn('plaza', 0))
  const [memoryCount, setMemoryCount] = useState(0)
  const [showHelp, setShowHelp] = useState(() => !localStorage.getItem('cw.worldHelpSeen'))
  const [params] = useSearchParams()
  const exportMode = params.has('export')
  // ?live=1 re-checks for new Blender exports every few seconds (handy while editing models).
  const manifest = useModelManifest(params.has('live'))
  const experiences = useExperiences()

  // Focus a specific district when returning from an experience (?focus=jingle_keys)
  useEffect(() => {
    const f = params.get('focus') as DistrictId | null
    if (f && DISTRICT_BY_ID[f]) {
      setSelection(f === 'plaza' ? null : { kind: 'district', id: f })
      setFocus((prev) => focusOn(f, prev.n + 1))
    }
  }, [params])

  useEffect(() => {
    api.get<{ entries: unknown[] }>('/memories').then((r) => setMemoryCount(r.entries.length)).catch(() => {})
  }, [])

  // Stable object identities so the world only reacts when config actually changes.
  const simulation = useMemo<SimParams>(() => ({ ...DEFAULT_PARAMS, ...(config?.simulation as Partial<SimParams>) }), [config?.simulation])
  const atmosphere = useMemo<AtmosphereParams>(() => ({ ...DEFAULT_ATMOSPHERE, ...(config?.atmosphere as Partial<AtmosphereParams>) }), [config?.atmosphere])

  const goTo = useCallback((id: DistrictId) => {
    setSelection(id === 'plaza' ? null : { kind: 'district', id })
    setFocus((f) => focusOn(id, f.n + 1))
  }, [])
  const selectDistrict = useCallback((id: DistrictId) => {
    setSelection({ kind: 'district', id })
    setFocus((f) => focusOn(id, f.n + 1))
  }, [])
  const selectElf = useCallback((a: Agent) => setSelection({ kind: 'elf', id: a.id, archetype: a.archetype, isElfis: a.isElfis }), [])
  const onDecline = useCallback(() => { if (getQualityPref() === 'auto') setTier((t) => lowerTier(t)) }, [])
  const onLost = useCallback(() => setFailed('The 3D view stopped unexpectedly.'), [])

  function changeQuality(p: QualityPref) {
    setQualityPref(p)
    setPref(p)
    setTier(detectTier())
  }

  function zoom(factor: number) {
    setFocus((f) => ({ ...f, view: Math.max(6, Math.min(70, f.view * factor)), n: f.n + 1 }))
  }

  if (!webgl) return <WorldFallback reason="This device can't show the 3D world." />
  if (failed) return <WorldFallback reason={failed} />

  const district = selection?.kind === 'district' ? DISTRICT_BY_ID[selection.id] : null
  const districtExp = district ? experiences.find((e) => e.district.id === district.id) : null
  const districtAction = districtExp
    ? { label: districtExp.district.actionLabel, to: `/play/${districtExp.id}` }
    : district?.action

  return (
    <div className="fixed inset-x-0 top-14 bottom-[calc(4rem+env(safe-area-inset-bottom))] sm:bottom-0 z-10 bg-pine-950">
      <WorldErrorBoundary onError={() => setFailed('The 3D view had a problem loading.')}>
        <Suspense fallback={<div className="absolute inset-0 grid place-items-center text-snow/80">Building the North Pole… 🎄</div>}>
          <WorldCanvas
            tier={tier}
            simulation={simulation}
            atmosphere={atmosphere}
            memoryCount={memoryCount}
            manifest={exportMode ? { files: {} } : manifest}
            exportMode={exportMode}
            focus={focus}
            selectedDistrict={selection?.kind === 'district' ? selection.id : null}
            selectedElf={selection?.kind === 'elf' ? selection.id : null}
            onSelectDistrict={selectDistrict}
            onSelectElf={selectElf}
            onDecline={onDecline}
            onContextLost={onLost}
          />
        </Suspense>
      </WorldErrorBoundary>

      {/* Quick navigation */}
      <nav aria-label="Districts" className="absolute top-2 inset-x-2 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {DISTRICTS.map((d) => (
          <button key={d.id} onClick={() => goTo(d.id)}
            className={`shrink-0 rounded-full px-3 py-2 text-sm backdrop-blur border ${selection?.kind === 'district' && selection.id === d.id ? 'bg-berry-500 border-berry-500' : 'bg-pine-950/70 border-gold-500/30'}`}>
            <span aria-hidden>{d.emoji}</span> {d.name}
          </button>
        ))}
      </nav>

      {config && (
        <div className={`absolute top-14 left-2 rounded-full px-3 py-1 text-xs backdrop-blur ${config.mode === 'panic' ? 'bg-berry-500 animate-pulse' : 'bg-pine-950/70'}`}>
          {MODE_BADGE[config.mode] ?? config.mode}
        </div>
      )}

      {/* Camera controls */}
      <div className="absolute right-2 bottom-2 flex flex-col gap-2">
        <button onClick={() => zoom(0.75)} aria-label="Zoom in" className="size-12 rounded-full bg-pine-950/80 border border-gold-500/30 text-2xl">＋</button>
        <button onClick={() => zoom(1.33)} aria-label="Zoom out" className="size-12 rounded-full bg-pine-950/80 border border-gold-500/30 text-2xl">－</button>
        <button onClick={() => goTo('plaza')} aria-label="Back to Christmas Plaza" className="size-12 rounded-full bg-berry-500 text-xl">🎄</button>
      </div>

      <label className="absolute left-2 bottom-2 text-[0.7rem] text-snow/70 bg-pine-950/70 rounded-full px-3 py-1">
        Quality{' '}
        <select value={pref} onChange={(e) => changeQuality(e.target.value as QualityPref)} className="bg-pine-950">
          <option value="auto">Auto ({tier})</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
        </select>
      </label>

      {showHelp && !selection && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-16 max-w-sm w-[80%] rounded-2xl bg-pine-950/85 border border-gold-500/30 p-4 text-sm text-center">
          <p>Drag to explore · pinch or scroll to zoom · tap a building or an elf.</p>
          <p className="text-snow/60 mt-1">Keep an eye out for Elfis: green pigtails and golden bells!</p>
          <button onClick={() => { localStorage.setItem('cw.worldHelpSeen', '1'); setShowHelp(false) }} className="mt-2 rounded-full bg-berry-500 px-4 py-1">Got it</button>
        </div>
      )}

      {selection && (
        <aside className="absolute inset-x-2 bottom-16 sm:inset-x-auto sm:right-16 sm:bottom-2 sm:w-80 rounded-3xl bg-pine-950/90 backdrop-blur border border-gold-500/40 p-5 shadow-2xl">
          <button onClick={() => setSelection(null)} aria-label="Close" className="absolute top-3 right-4 text-xl text-snow/70">✕</button>
          {district && (
            <>
              <p className="text-3xl" aria-hidden>{district.emoji}</p>
              <h2 className="font-display text-2xl text-gold-300">{district.name}</h2>
              <p className="text-sm text-snow/80 mt-1">{district.description}</p>
              {district.id === 'memory_tree' && <p className="text-xs text-gold-300 mt-2">{memoryCount} {memoryCount === 1 ? 'memory' : 'memories'} on the tree this season.</p>}
              {districtAction && <Link to={districtAction.to} className="inline-block mt-3 rounded-full bg-berry-500 px-5 py-2">{districtAction.label}</Link>}
            </>
          )}
          {selection.kind === 'elf' && selection.isElfis && (
            <>
              <p className="text-3xl" aria-hidden>🧝✨</p>
              <h2 className="font-display text-2xl text-gold-300">You spotted Elfis!</h2>
              <p className="text-sm text-snow/80 mt-1">Elfis loves exploring Wonderland. But where are they hiding in <em>your</em> house today?</p>
              <Link to="/elfis" className="inline-block mt-3 rounded-full bg-berry-500 px-5 py-2">Play Where's Elfis?</Link>
            </>
          )}
          {selection.kind === 'elf' && !selection.isElfis && (
            <>
              <p className="text-3xl" aria-hidden>🧝</p>
              <h2 className="font-display text-2xl text-gold-300">{archetypeLabel(selection.archetype)}</h2>
              <p className="text-sm text-snow/80 mt-1">{ELF_LINES[selection.archetype]}</p>
            </>
          )}
        </aside>
      )}
    </div>
  )
}
