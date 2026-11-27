import { useMemo } from 'react'

/** Lightweight CSS snowfall for 2D screens (the 3D world has its own). */
export function Snowfall({ count = 40 }: { count?: number }) {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        size: 2 + Math.random() * 4,
        duration: 8 + Math.random() * 10,
        delay: -Math.random() * 18,
        drift: (Math.random() - 0.5) * 80,
        opacity: 0.4 + Math.random() * 0.5,
        key: i,
      })),
    [count],
  )
  return (
    <div aria-hidden>
      {flakes.map((f) => (
        <span
          key={f.key}
          className="snowflake"
          style={{
            left: `${f.left}vw`, width: f.size, height: f.size, opacity: f.opacity,
            animationDuration: `${f.duration}s`, animationDelay: `${f.delay}s`,
            ['--drift' as string]: `${f.drift}px`,
          }}
        />
      ))}
    </div>
  )
}

export function Confetti({ count = 80 }: { count?: number }) {
  const colors = ['#d7263d', '#f2c14e', '#1f7a4d', '#f8f6f0', '#5ee7ff']
  const bits = useMemo(
    () => Array.from({ length: count }, (_, i) => ({
      key: i, left: Math.random() * 100, delay: Math.random() * 0.8, dx: (Math.random() - 0.5) * 200,
      color: colors[i % colors.length],
    })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [count],
  )
  return (
    <div aria-hidden>
      {bits.map((b) => (
        <span key={b.key} className="confetti"
          style={{ left: `${b.left}vw`, background: b.color, animationDelay: `${b.delay}s`, ['--dx' as string]: `${b.dx}px` }} />
      ))}
    </div>
  )
}
