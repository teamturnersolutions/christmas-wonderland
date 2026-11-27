import { useEffect, useState } from 'react'
import { ApiError, api } from '../../api/client'
import { ElfisControl } from './ElfisControl'
import { VillageControl } from './VillageControl'

export default function StudioPage() {
  const [admin, setAdmin] = useState<boolean | null>(null)
  const [tab, setTab] = useState<'elfis' | 'village'>('elfis')

  useEffect(() => { api.get<{ admin: boolean }>('/auth/status').then((r) => setAdmin(r.admin)).catch(() => setAdmin(false)) }, [])

  if (admin === null) return <p className="text-center">Opening the operations center…</p>
  if (!admin) return <PinPad onSuccess={() => setAdmin(true)} />

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl sm:text-4xl text-gold-500">🍭 Candy Cane Studio</h1>
        <button onClick={() => api.send('POST', '/auth/logout').then(() => setAdmin(false))} className="text-sm underline text-snow/70">Lock studio</button>
      </div>
      <div className="flex gap-2">
        {(['elfis', 'village'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`rounded-full px-5 py-2 border ${tab === t ? 'bg-holo/20 border-holo text-holo' : 'border-snow/20'}`}>
            {t === 'elfis' ? 'Elfis Control' : 'Village Control'}
          </button>
        ))}
      </div>
      {tab === 'elfis' ? <ElfisControl /> : <VillageControl />}
    </div>
  )
}

function PinPad({ onSuccess }: { onSuccess: () => void }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(p: string) {
    setBusy(true)
    try {
      await api.send('POST', '/auth/login', { pin: p })
      onSuccess()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not reach the server.')
      setPin('')
    } finally {
      setBusy(false)
    }
  }

  const press = (d: string) => { setError(null); setPin((p) => (p.length < 12 ? p + d : p)) }

  return (
    <div className="max-w-xs mx-auto text-center space-y-5">
      <h1 className="font-display text-3xl text-gold-500">Candy Cane Studio</h1>
      <p className="text-snow/70">Grown-ups only! Enter the North Pole PIN.</p>
      <div className="h-12 text-3xl tracking-[0.5em]" aria-live="polite" aria-label={`${pin.length} digits entered`}>{'•'.repeat(pin.length) || ' '}</div>
      {error && <p role="alert" className="text-berry-500 bg-snow rounded-xl py-1">{error}</p>}
      <div className="grid grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} onClick={() => press(d)} className="h-16 rounded-2xl bg-pine-800 text-2xl">{d}</button>
        ))}
        <button onClick={() => setPin((p) => p.slice(0, -1))} className="h-16 rounded-2xl bg-pine-900 text-xl" aria-label="Delete">⌫</button>
        <button onClick={() => press('0')} className="h-16 rounded-2xl bg-pine-800 text-2xl">0</button>
        <button onClick={() => submit(pin)} disabled={pin.length < 4 || busy} className="h-16 rounded-2xl bg-berry-500 text-xl disabled:opacity-40">OK</button>
      </div>
    </div>
  )
}
