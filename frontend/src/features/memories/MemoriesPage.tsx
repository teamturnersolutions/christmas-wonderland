import { useEffect, useState } from 'react'
import { api } from '../../api/client'
import type { Entry } from '../../api/types'

interface SeasonSummary { year: number; is_active: boolean; entry_count: number }

export default function MemoriesPage() {
  const [seasons, setSeasons] = useState<SeasonSummary[]>([])
  const [year, setYear] = useState<number | null>(null)
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    api.get<SeasonSummary[]>('/seasons').then((s) => {
      setSeasons(s)
      setYear((y) => y ?? s.find((x) => x.is_active)?.year ?? s[0]?.year ?? null)
    }).catch(() => setError(true))
  }, [])

  useEffect(() => {
    if (year == null) return
    setEntries(null)
    api.get<{ entries: Entry[] }>(`/memories?season=${year}`).then((r) => setEntries(r.entries)).catch(() => setError(true))
  }, [year])

  useEffect(() => {
    if (open == null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
      if (e.key === 'ArrowRight') setOpen((i) => (i! + 1) % entries!.length)
      if (e.key === 'ArrowLeft') setOpen((i) => (i! - 1 + entries!.length) % entries!.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, entries])

  const current = open != null && entries ? entries[open] : null

  return (
    <div className="space-y-6">
      <h1 className="font-display text-center text-4xl sm:text-5xl text-gold-500">Christmas Memories</h1>
      {seasons.length > 1 && (
        <div className="flex justify-center gap-2 flex-wrap">
          {seasons.map((s) => (
            <button key={s.year} onClick={() => setYear(s.year)}
              className={`rounded-full px-4 py-2 ${s.year === year ? 'bg-berry-500' : 'bg-pine-800'}`}>{s.year}</button>
          ))}
        </div>
      )}
      {error && !entries && <p className="text-center text-snow/70">The scrapbook is offline and nothing was saved yet on this device.</p>}
      {entries && entries.length === 0 && (
        <p className="text-center text-snow/70">No memories yet for {year}. Find Elfis to add the first photo!</p>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
        {entries?.map((e, i) => (
          <button key={e.id} onClick={() => setOpen(i)} className={`polaroid text-left transition hover:rotate-0 ${i % 2 ? 'rotate-2' : '-rotate-2'}`}>
            <img src={e.thumb_url} alt={e.caption || 'Christmas memory'} loading="lazy" className="w-full aspect-square object-cover" />
            <span className="block mt-2 font-display text-sm truncate">{e.kind === 'elfis' ? '🧝 ' : ''}{e.caption || new Date(e.taken_at).toLocaleDateString()}</span>
          </button>
        ))}
      </div>

      {current && (
        <div role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={() => setOpen(null)}
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4">
          <img src={current.image_url} alt={current.caption} className="max-h-[78vh] max-w-full object-contain rounded" onClick={(e) => e.stopPropagation()} />
          <div className="mt-4 text-center" onClick={(e) => e.stopPropagation()}>
            <p className="font-display text-xl">{current.caption}</p>
            <p className="text-sm text-snow/70">
              {current.kind === 'elfis' ? 'Elfis found' : 'Added'}{current.contributor_name ? ` by ${current.contributor_name}` : ''} · {new Date(current.taken_at).toLocaleString()}
            </p>
            <div className="mt-3 flex gap-3 justify-center">
              <button onClick={() => setOpen((open! - 1 + entries!.length) % entries!.length)} className="rounded-full bg-pine-800 px-5 py-2">‹ Prev</button>
              <a href={current.image_url} download className="rounded-full bg-pine-800 px-5 py-2">Download</a>
              <button onClick={() => setOpen((open! + 1) % entries!.length)} className="rounded-full bg-pine-800 px-5 py-2">Next ›</button>
            </div>
          </div>
          <button onClick={() => setOpen(null)} className="absolute top-4 right-4 text-3xl" aria-label="Close">✕</button>
        </div>
      )}
    </div>
  )
}
