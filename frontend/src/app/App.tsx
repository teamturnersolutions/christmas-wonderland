import { NavLink, Route, Routes, useMatch } from 'react-router-dom'
import { Snowfall } from './effects'
import { useOnline } from './useOnline'
import HomePage from '../features/home/HomePage'
import ElfisPage from '../features/elfis/ElfisPage'
import MemoriesPage from '../features/memories/MemoriesPage'
import StudioPage from '../features/studio/StudioPage'
import WonderlandPage from '../features/home/WonderlandPage'
import ExperienceShell from '../experiences/ExperienceShell'
import { useWorldSync } from '../config/worldStore'

const nav = [
  { to: '/', label: 'Home', icon: '🏠' },
  { to: '/wonderland', label: 'Wonderland', icon: '🏘️' },
  { to: '/elfis', label: "Where's Elfis?", icon: '🧝' },
  { to: '/memories', label: 'Memories', icon: '📸' },
  { to: '/studio', label: 'Studio', icon: '🍭' },
]

export default function App() {
  const online = useOnline()
  const inExperience = useMatch('/play/:id')
  useWorldSync()
  if (inExperience) {
    return (
      <Routes>
        <Route path="/play/:id" element={<ExperienceShell />} />
      </Routes>
    )
  }
  return (
    <div className="min-h-dvh flex flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))] sm:pb-0">
      <Snowfall />
      <header className="sticky top-0 z-20 backdrop-blur bg-pine-950/70 border-b border-gold-500/20">
        <div className="mx-auto max-w-5xl flex items-center justify-between px-4 h-14">
          <NavLink to="/" className="font-display text-xl text-gold-500">🎄 Christmas Wonderland</NavLink>
          <nav className="hidden sm:flex gap-1" aria-label="Main">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.to === '/'}
                className={({ isActive }) => `px-3 py-2 rounded-full text-sm ${isActive ? 'bg-berry-500 text-white' : 'hover:bg-pine-800'}`}>
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
        {!online && (
          <div className="bg-gold-500 text-pine-950 text-center text-sm py-1">
            You're offline — showing saved North Pole data. New photos need a connection.
          </div>
        )}
      </header>

      <main className="relative z-10 flex-1 mx-auto w-full max-w-5xl px-4 py-6">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/wonderland" element={<WonderlandPage />} />
          <Route path="/elfis" element={<ElfisPage />} />
          <Route path="/memories" element={<MemoriesPage />} />
          <Route path="/studio" element={<StudioPage />} />
          <Route path="/play/:id" element={<ExperienceShell />} />
          <Route path="*" element={<p className="text-center">This path leads off the map! <NavLink className="underline" to="/">Back to the Plaza</NavLink></p>} />
        </Routes>
      </main>

      <nav aria-label="Main" className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-pine-950/95 border-t border-gold-500/20 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'}
              className={({ isActive }) => `flex flex-col items-center justify-center h-16 text-[0.65rem] ${isActive ? 'text-gold-500' : 'text-snow/75'}`}>
              <span className="text-xl" aria-hidden>{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
