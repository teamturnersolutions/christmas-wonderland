import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AudioControls } from './AudioControls'
import { useAudioSettings } from './audio'
import { createProgress } from './progress'
import { useExperience } from './registry'

/**
 * Unified Experience Host for all village side-games.
 * Loads the plugin from `/games/<id>/<entry>` using its JSON schema manifest and
 * connects exit, audio settings, progress storage, and pause/resume over postMessage.
 */
export default function ExperienceShell() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { loading, def } = useExperience(id)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [ready, setReady] = useState(false)
  const [showAudio, setShowAudio] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const audio = useAudioSettings()
  const exit = () => navigate(def?.district?.id ? `/wonderland?focus=${def.district.id}` : '/wonderland')

  const postToGame = (msg: Record<string, unknown>) => {
    const win = frameRef.current?.contentWindow
    if (win) win.postMessage({ source: 'cw-host', ...msg }, window.location.origin)
  }

  // Push audio changes live to the embedded game
  useEffect(() => {
    if (!ready) return
    postToGame({
      type: 'audio',
      audio: { master: audio.master, music: audio.music, sfx: audio.sfx, muted: audio.muted },
    })
  }, [ready, audio.master, audio.music, audio.sfx, audio.muted])

  // Forward tab visibility (pause/resume) to the game
  useEffect(() => {
    const onVis = () => postToGame({ type: 'lifecycle', event: document.hidden ? 'pause' : 'resume' })
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  // Handle plugin bridge messages
  useEffect(() => {
    if (!def) return
    const progress = createProgress(def.id)
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return
      const msg = e.data
      if (!msg || msg.source !== 'cw-experience' || msg.id !== def.id) return

      if (msg.type === 'ready') {
        setReady(true)
        const s = useAudioSettings.getState()
        postToGame({ type: 'audio', audio: { master: s.master, music: s.music, sfx: s.sfx, muted: s.muted } })
      } else if (msg.type === 'exit') {
        navigate(def.district?.id ? `/wonderland?focus=${def.district.id}` : '/wonderland')
      } else if (msg.type === 'progress:get') {
        postToGame({ type: 'progress:data', reqId: msg.reqId, data: progress.get(null) })
      } else if (msg.type === 'progress:set') {
        progress.set(msg.data)
      } else if (msg.type === 'error') {
        setError(msg.message ?? 'Something tripped over a candy cane.')
      }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [def, navigate])

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-pine-950 text-center p-6">
        <p className="font-display text-2xl text-gold-300">Opening the cottage door… ✨</p>
      </div>
    )
  }

  if (!def || error) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-pine-950 text-center p-6">
        <div className="space-y-3">
          <p className="text-5xl">🚧</p>
          <p className="font-display text-2xl text-gold-300">
            {error ?? 'This house is still being built by the elves!'}
          </p>
          <Link to="/wonderland" className="inline-block rounded-full bg-berry-500 px-6 py-3">Back to the village</Link>
        </div>
      </div>
    )
  }

  const src = `/games/${def.id}/${def.entry}`

  return (
    <div className="fixed inset-0 z-50 bg-pine-950 text-snow overflow-hidden" style={{ touchAction: 'none' }}>
      {!ready && (
        <div className="absolute inset-0 grid place-items-center text-center pointer-events-none z-10">
          <div>
            <p className="text-6xl animate-bounce">{def.emoji}</p>
            <p className="font-display text-2xl text-gold-300 mt-3">Opening {def.name}…</p>
          </div>
        </div>
      )}

      <iframe
        ref={frameRef}
        src={src}
        title={def.name}
        className="w-full h-full border-0"
        allow="autoplay"
        onLoad={() => setReady(true)}
      />

      {/* Standardized host controls across every village experience */}
      <div className="absolute top-2 left-2 right-2 flex justify-between pointer-events-none z-40">
        <button onClick={exit} className="pointer-events-auto rounded-full bg-pine-950/85 border border-gold-500/40 px-4 py-2 text-sm backdrop-blur">
          ◀ Village
        </button>
        <div className="flex gap-2 pointer-events-auto">
          <button onClick={() => setShowAudio((v) => !v)} aria-label="Sound settings"
            className="rounded-full bg-pine-950/85 border border-gold-500/40 size-10 text-lg backdrop-blur">
            {audio.muted ? '🔇' : '🔊'}
          </button>
        </div>
      </div>

      {showAudio && (
        <div className="absolute top-14 right-2 z-50 w-64 rounded-2xl bg-pine-950/95 border border-gold-500/40 p-4 shadow-2xl backdrop-blur">
          <AudioControls compact />
        </div>
      )}
    </div>
  )
}
