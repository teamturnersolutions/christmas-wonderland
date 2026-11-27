import { useCallback, useEffect, useState } from 'react'
import { ApiError, api } from '../../api/client'
import type { AdminHint, Discovery } from '../../api/types'
import { useSeason } from '../countdown/useSeason'

interface ElfisConfig { hiding_location: string; hiding_status: string; difficulty: string; celebration_style: string }
const panel = 'rounded-3xl bg-pine-950/70 border border-holo/30 p-5 space-y-4'
const input = 'w-full rounded-xl bg-snow text-pine-950 px-3 py-2'

export function ElfisControl() {
  const season = useSeason()
  const [cfg, setCfg] = useState<ElfisConfig | null>(null)
  const [hints, setHints] = useState<AdminHint[]>([])
  const [discoveries, setDiscoveries] = useState<Discovery[]>([])
  const [msg, setMsg] = useState<string | null>(null)
  const [showLocation, setShowLocation] = useState(false)
  const blankHint = { day: season?.season.today ?? '', order: 1, type: 'riddle', difficulty: 'medium', text: '', release_time: '' }
  const [draft, setDraft] = useState(blankHint)

  const load = useCallback(() => {
    api.get<ElfisConfig>('/admin/elfis/config').then(setCfg)
    api.get<AdminHint[]>('/admin/elfis/hints').then(setHints)
    api.get<Discovery[]>('/admin/elfis/discoveries').then(setDiscoveries)
  }, [])
  useEffect(load, [load])
  useEffect(() => { if (season && !draft.day) setDraft((d) => ({ ...d, day: season.season.today })) }, [season, draft.day])

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 2500) }
  const fail = (e: unknown) => flash(e instanceof ApiError ? e.message : 'Something went wrong')

  async function saveCfg() {
    if (!cfg) return
    await api.send('PUT', '/admin/elfis/config', cfg).then(() => flash('Saved ✓')).catch(fail)
  }

  async function addHint() {
    // release_time is local wall-clock in the household timezone (assumes this device uses the same zone)
    const release_at = draft.release_time ? new Date(`${draft.day}T${draft.release_time}`).toISOString() : null
    await api.send('POST', '/admin/elfis/hints', { day: draft.day, order: draft.order, type: draft.type, difficulty: draft.difficulty, text: draft.text, release_at })
      .then(() => { setDraft({ ...blankHint, day: draft.day, order: draft.order + 1 }); load(); flash('Hint added ✓') }).catch(fail)
  }

  async function setStatus(d: Discovery, status: 'active' | 'void') {
    await api.send('PATCH', `/admin/elfis/discoveries/${d.id}`, { status }).then(load).catch(fail)
  }

  return (
    <div className="space-y-6">
      {msg && <div className="fixed top-16 right-4 z-50 rounded-xl bg-holo text-pine-950 px-4 py-2">{msg}</div>}

      {cfg && (
        <section className={panel}>
          <h2 className="font-display text-xl text-holo">Today's hiding spot <span className="text-xs text-snow/50">(secret — never shown to kids)</span></h2>
          <div className="relative">
            <textarea value={cfg.hiding_location} onChange={(e) => setCfg({ ...cfg, hiding_location: e.target.value })} rows={2}
              className={`${input} ${showLocation ? '' : 'blur-sm focus:blur-none'}`} placeholder="e.g. Top of the bookshelf, behind the snow globe" />
            <button onClick={() => setShowLocation((s) => !s)} className="text-xs underline text-snow/70">{showLocation ? 'Hide' : 'Reveal'}</button>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <label>Status
              <select value={cfg.hiding_status} onChange={(e) => setCfg({ ...cfg, hiding_status: e.target.value })} className={input}>
                <option value="hidden">Hidden</option><option value="found">Found</option><option value="resting">Resting (no hunt today)</option>
              </select>
            </label>
            <label>Hint difficulty
              <select value={cfg.difficulty} onChange={(e) => setCfg({ ...cfg, difficulty: e.target.value })} className={input}>
                <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
              </select>
            </label>
          </div>
          <button onClick={saveCfg} className="rounded-full bg-berry-500 px-6 py-2">Save</button>
        </section>
      )}

      <section className={panel}>
        <h2 className="font-display text-xl text-holo">Hints</h2>
        <p className="text-sm text-snow/60">Hints for a day appear in order. Leave the time blank to show at midnight; set a time to release later (make later hints more revealing).</p>
        <div className="grid sm:grid-cols-4 gap-3">
          <label>Day<input type="date" value={draft.day} onChange={(e) => setDraft({ ...draft, day: e.target.value })} className={input} /></label>
          <label>Order<input type="number" min={1} max={20} value={draft.order} onChange={(e) => setDraft({ ...draft, order: +e.target.value })} className={input} /></label>
          <label>Type
            <select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })} className={input}>
              <option value="riddle">Riddle</option><option value="poem">Poem</option><option value="funny">Funny clue</option>
              <option value="directional">Directional</option><option value="age">Little-kid clue</option>
            </select>
          </label>
          <label>Release time<input type="time" value={draft.release_time} onChange={(e) => setDraft({ ...draft, release_time: e.target.value })} className={input} /></label>
        </div>
        <textarea value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} rows={3} className={input}
          placeholder="I'm somewhere sweet where cookies sleep…" />
        <button onClick={addHint} disabled={!draft.text || !draft.day} className="rounded-full bg-berry-500 px-6 py-2 disabled:opacity-40">Add hint</button>
        <ul className="divide-y divide-snow/10">
          {hints.map((h) => (
            <li key={h.id} className="py-3 flex gap-3 items-start">
              <span className="text-xs text-holo whitespace-nowrap">{h.day} #{h.order}<br />{h.release_at ? new Date(h.release_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'midnight'}</span>
              <span className="flex-1 whitespace-pre-line"><span className="text-xs uppercase text-gold-300 mr-2">{h.type}</span>{h.text}</span>
              <button onClick={() => api.send('DELETE', `/admin/elfis/hints/${h.id}`).then(load).catch(fail)} className="text-berry-500 text-sm">Delete</button>
            </li>
          ))}
        </ul>
      </section>

      <section className={panel}>
        <h2 className="font-display text-xl text-holo">Discoveries</h2>
        <p className="text-sm text-snow/60">Voiding a discovery hides it from the scrapbook and lets the family submit a replacement photo for that day.</p>
        {discoveries.length === 0 && <p className="text-snow/60">No discoveries yet this season.</p>}
        <ul className="grid sm:grid-cols-2 gap-3">
          {discoveries.map((d) => (
            <li key={d.id} className={`flex gap-3 rounded-2xl bg-pine-900 p-3 ${d.status === 'void' ? 'opacity-50' : ''}`}>
              {d.entry && <img src={d.entry.thumb_url} alt="" className="size-20 object-cover rounded-lg" />}
              <div className="flex-1 text-sm">
                <p className="font-semibold">{d.discovery_date}</p>
                <p>{d.discoverer_name || 'Someone'} — {d.caption || 'no caption'}</p>
                <button onClick={() => setStatus(d, d.status === 'void' ? 'active' : 'void')} className="mt-1 underline text-gold-300">
                  {d.status === 'void' ? 'Restore' : 'Void / replace'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
