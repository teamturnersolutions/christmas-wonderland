import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, api, newIdempotencyKey } from '../../api/client'
import type { Discovery, ElfisToday } from '../../api/types'
import { Confetti } from '../../app/effects'
import { Countdown } from '../countdown/CountdownDisplay'
import { remaining } from '../countdown/countdown'
import { useNow, useSeason } from '../countdown/useSeason'
import { CameraCapture } from './CameraCapture'

type Step = 'ask' | 'notyet' | 'camera' | 'preview' | 'celebrate'

const NOT_YET = [
  "Elfis is a master of disguise! Try looking up high — they love a good view.",
  "Keep searching! Elfis giggled when you walked past… you must be close!",
  "Hmm, Elfis might be hiding somewhere cozy. Check where it's warm!",
  "No luck yet? Elfis says: “You'll never find me!” Prove them wrong!",
  "Take a peek somewhere you haven't looked today. Elfis loves surprises!",
]
const HINT_ICON: Record<string, string> = { riddle: '❓', poem: '📜', funny: '😂', directional: '🧭', age: '⭐' }
const NAME_KEY = 'cw.discovererName'

export default function ElfisPage() {
  const [today, setToday] = useState<ElfisToday | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [step, setStep] = useState<Step>('ask')
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [caption, setCaption] = useState('')
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [idemKey, setIdemKey] = useState(newIdempotencyKey)
  const [saved, setSaved] = useState<Discovery | null>(null)
  const notYetMsg = useMemo(() => NOT_YET[Math.floor(Math.random() * NOT_YET.length)], [step]) // eslint-disable-line react-hooks/exhaustive-deps
  const previewUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo])
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl) }, [previewUrl])

  const load = useCallback(() => {
    api.get<ElfisToday>('/elfis/today').then((t) => { setToday(t); setLoadError(false) }).catch(() => setLoadError(true))
  }, [])
  useEffect(load, [load])

  async function submit() {
    if (!photo) return
    setUploading(true)
    setUploadError(null)
    const form = new FormData()
    form.append('photo', photo, 'elfis.jpg')
    form.append('caption', caption)
    form.append('discoverer_name', name)
    if (name) localStorage.setItem(NAME_KEY, name)
    try {
      const d = await api.upload<Discovery>('/elfis/discoveries', form, { 'Idempotency-Key': idemKey })
      setSaved(d)
      setStep('celebrate')
      load()
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        load()
        setStep('ask')
        setUploadError(null)
      } else {
        setUploadError(e instanceof ApiError ? e.message : "We couldn't reach the North Pole. Your photo is still here — try again.")
      }
    } finally {
      setUploading(false)
    }
  }

  function resetFlow() {
    setPhoto(null); setCaption(''); setSaved(null); setUploadError(null); setIdemKey(newIdempotencyKey()); setStep('ask')
  }

  const found = today?.discovery

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="rounded-3xl bg-pine-950/60 border border-gold-500/25 p-4">
        <Countdown compact />
      </div>

      <h1 className="font-display text-center text-4xl sm:text-5xl text-gold-500">Where's Elfis?</h1>

      {today && !today.arrived && <ArrivalBanner />}
      {loadError && !today && <p className="text-center text-snow/70">Can't reach the North Pole right now. Check your Wi-Fi and try again.</p>}

      {step === 'celebrate' && saved && (
        <section className="text-center space-y-5">
          <Confetti />
          <p className="font-display text-4xl text-gold-500">🎉 You found Elfis! 🎉</p>
          {saved.entry && <Polaroid src={saved.entry.image_url} caption={saved.caption || 'Found!'} />}
          <p className="text-snow/80">Saved to our Christmas Memories{saved.discoverer_name ? ` — great job, ${saved.discoverer_name}!` : '!'}</p>
          <div className="flex gap-3 justify-center">
            <Link to="/memories" className="rounded-full bg-pine-500 px-6 py-3">See the scrapbook</Link>
            <button onClick={resetFlow} className="rounded-full border border-gold-500 px-6 py-3">Done</button>
          </div>
        </section>
      )}

      {step !== 'celebrate' && found && (
        <section className="text-center space-y-4">
          <p className="text-2xl">✨ Elfis was already found today{found.discoverer_name ? ` by ${found.discoverer_name}` : ''}! ✨</p>
          {found.entry && <Polaroid src={found.entry.image_url} caption={found.caption || found.discovery_date} />}
          <p className="text-snow/70">Elfis will find a new hiding spot tonight. Come back tomorrow!</p>
        </section>
      )}

      {!found && step === 'ask' && (
        <section className="text-center space-y-6">
          <p className="font-display text-3xl">Have you found Elfis yet?</p>
          <div className="grid sm:grid-cols-2 gap-4">
            <button onClick={() => setStep('camera')}
              className="rounded-3xl bg-berry-500 hover:bg-berry-700 py-8 text-2xl font-bold shadow-xl">YES! I found them! 🎉</button>
            <button onClick={() => setStep('notyet')}
              className="rounded-3xl bg-pine-700 hover:bg-pine-500 py-8 text-2xl font-bold shadow-xl">NOT YET! They're still hiding! 🙈</button>
          </div>
        </section>
      )}

      {!found && step === 'notyet' && (
        <section className="text-center space-y-5">
          <p className="text-2xl">{notYetMsg}</p>
          <button onClick={() => setStep('ask')} className="rounded-full border-2 border-gold-500 px-8 py-3 text-gold-300">I'll keep looking!</button>
        </section>
      )}

      {!found && step === 'camera' && (
        <section className="space-y-4">
          <p className="text-center text-xl">Snap a photo of Elfis right where they're hiding!</p>
          <CameraCapture onCapture={(b) => { setPhoto(b); setStep('preview') }} />
          <button onClick={() => setStep('ask')} className="w-full text-snow/60 py-2">Cancel</button>
        </section>
      )}

      {!found && step === 'preview' && previewUrl && (
        <section className="space-y-4">
          <Polaroid src={previewUrl} caption={caption || 'Elfis spotted!'} />
          <label className="block">
            <span className="text-sm text-snow/70">Who found Elfis? (optional)</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80}
              className="mt-1 w-full rounded-xl bg-snow text-pine-950 px-4 py-3" placeholder="Your name" />
          </label>
          <label className="block">
            <span className="text-sm text-snow/70">Caption (optional)</span>
            <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={500}
              className="mt-1 w-full rounded-xl bg-snow text-pine-950 px-4 py-3" placeholder="Hiding in the cookie jar!" />
          </label>
          {uploadError && <p role="alert" className="rounded-xl bg-berry-700/80 p-3">{uploadError}</p>}
          <div className="flex gap-3">
            <button onClick={() => { setPhoto(null); setStep('camera') }} disabled={uploading}
              className="flex-1 rounded-full border-2 border-gold-500 py-4 text-gold-300 disabled:opacity-50">↺ Retake</button>
            <button onClick={submit} disabled={uploading}
              className="flex-1 rounded-full bg-berry-500 py-4 font-semibold disabled:opacity-60">
              {uploading ? 'Sending to the North Pole…' : uploadError ? 'Try again' : '✓ Use this photo'}
            </button>
          </div>
        </section>
      )}

      {today && today.arrived && !found && (step === 'ask' || step === 'notyet') && (
        <section className="rounded-3xl bg-pine-900/70 border border-gold-500/25 p-5 space-y-3">
          <h2 className="font-display text-2xl text-gold-300">Today's hints</h2>
          {today.hints.length === 0 && <p className="text-snow/70">No hints yet today — you're on your own, detective!</p>}
          {today.hints.map((h) => (
            <p key={h.id} className="rounded-2xl bg-pine-950/60 p-4 whitespace-pre-line">
              <span aria-hidden className="mr-2">{HINT_ICON[h.type] ?? '✨'}</span>{h.text}
            </p>
          ))}
          {today.next_hint_at && (
            <p className="text-sm text-snow/60">Another hint arrives at {new Date(today.next_hint_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.</p>
          )}
        </section>
      )}

      {today && <p className="text-center text-sm text-snow/60">Elfis has been found {today.found_this_season} {today.found_this_season === 1 ? 'time' : 'times'} this season.</p>}
    </div>
  )
}

function ArrivalBanner() {
  const s = useSeason()
  const now = useNow(s?.offset ?? 0)
  if (!s) return null
  const r = remaining(Date.parse(s.season.elfis_arrival_at), now)
  if (r.total === 0) return null
  return (
    <div className="rounded-3xl bg-berry-700/70 border border-gold-500/40 p-4 text-center">
      <p className="font-display text-xl text-gold-300">Elfis arrives on December 1!</p>
      <p className="text-snow/85">Only {r.days} {r.days === 1 ? 'day' : 'days'}, {r.hours} hours and {r.minutes} minutes to go.</p>
    </div>
  )
}

function Polaroid({ src, caption }: { src: string; caption: string }) {
  return (
    <figure className="polaroid mx-auto max-w-sm -rotate-2">
      <img src={src} alt={caption} className="w-full aspect-square object-cover" />
      <figcaption className="mt-3 text-center font-display text-lg">{caption}</figcaption>
    </figure>
  )
}
