import { Link } from 'react-router-dom'
import { useExperiences } from '../experiences/registry'
import { DISTRICTS } from '../world/districts/registry'

/** 2D map shown when WebGL is unavailable or the 3D renderer fails. Everything stays usable. */
export function WorldFallback({ reason }: { reason: string }) {
  const experiences = useExperiences()
  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="rounded-2xl bg-pine-950/70 border border-gold-500/30 p-4 text-center text-sm text-snow/80">
        {reason} Here's the North Pole map instead.
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {DISTRICTS.map((d) => {
          const exp = experiences.find((e) => e.district.id === d.id)
          const action = exp ? { label: exp.district.actionLabel, to: `/play/${exp.id}` } : d.action
          return (
            <div key={d.id} className="rounded-3xl bg-pine-900/80 border border-gold-500/25 p-5 space-y-2">
              <p className="text-4xl" aria-hidden>{d.emoji}</p>
              <h2 className="font-display text-xl text-gold-300">{d.name}</h2>
              <p className="text-sm text-snow/75">{d.description}</p>
              {action && <Link to={action.to} className="inline-block mt-2 rounded-full bg-berry-500 px-4 py-2 text-sm">{action.label}</Link>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
