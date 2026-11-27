import { useEffect, useRef, useState } from 'react'

/**
 * Camera capture with a fallback.
 * - Live camera via getUserMedia needs a secure context (HTTPS) and permission.
 * - Otherwise use <input capture>, which opens the native camera / photo picker on most phones.
 */
export function CameraCapture({ onCapture }: { onCapture: (photo: Blob) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const liveSupported = window.isSecureContext && !!navigator.mediaDevices?.getUserMedia

  useEffect(() => {
    if (!liveSupported) return
    let cancelled = false
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } }, audio: false })
      .then((stream) => {
        if (cancelled) return stream.getTracks().forEach((t) => t.stop())
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play().then(() => setReady(true)).catch(() => setReady(true))
        }
      })
      .catch((e: DOMException) => {
        setError(e.name === 'NotAllowedError'
          ? 'Camera permission was denied. You can still pick or take a photo below.'
          : 'The camera is unavailable. You can still pick or take a photo below.')
      })
    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [liveSupported])

  function snap() {
    const v = videoRef.current
    if (!v || !v.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = v.videoWidth
    canvas.height = v.videoHeight
    canvas.getContext('2d')!.drawImage(v, 0, 0)
    canvas.toBlob((b) => b && onCapture(b), 'image/jpeg', 0.9)
  }

  return (
    <div className="space-y-4">
      {liveSupported && !error && (
        <div className="relative overflow-hidden rounded-3xl border-4 border-gold-500/60 bg-black aspect-[3/4] sm:aspect-video">
          <video ref={videoRef} playsInline muted className="absolute inset-0 size-full object-cover" />
          {!ready && <p className="absolute inset-0 grid place-items-center text-snow/70">Warming up the camera…</p>}
        </div>
      )}
      {(!liveSupported || error) && (
        <p className="rounded-2xl bg-pine-950/70 p-4 text-sm text-snow/80">
          {error ?? 'Live camera needs the secure (https) Wonderland address. Use the button below to take or choose a photo.'}
        </p>
      )}
      <div className="flex flex-col sm:flex-row gap-3">
        {liveSupported && !error && (
          <button onClick={snap} disabled={!ready}
            className="flex-1 rounded-full bg-berry-500 py-4 text-lg font-semibold disabled:opacity-50">
            📸 Snap the photo
          </button>
        )}
        <button onClick={() => fileRef.current?.click()}
          className="flex-1 rounded-full border-2 border-gold-500 py-4 text-lg text-gold-300">
          🖼️ Take or choose a photo
        </button>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onCapture(f); e.target.value = '' }} />
      </div>
    </div>
  )
}
