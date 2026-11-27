import { Link } from 'react-router-dom'
import { Countdown } from '../countdown/CountdownDisplay'

const tiles = [
  { to: '/elfis', title: "Where's Elfis?", body: 'Found our sneaky elf? Snap a photo!', icon: '🧝', accent: 'bg-berry-500' },
  { to: '/memories', title: 'Christmas Memories', body: 'Our family scrapbook, year after year.', icon: '📸', accent: 'bg-pine-500' },
  { to: '/wonderland', title: 'Wonderland', body: 'The North Pole metropolis (being built!).', icon: '🏘️', accent: 'bg-gold-500 text-pine-950' },
  { to: '/studio', title: 'Candy Cane Studio', body: 'North Pole operations center.', icon: '🍭', accent: 'bg-snow text-berry-700' },
]

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="pt-4">
        <h1 className="font-display text-center text-4xl sm:text-6xl text-gold-500 drop-shadow mb-6">Welcome to the North Pole</h1>
        <Countdown />
      </section>
      <section className="grid sm:grid-cols-2 gap-4">
        {tiles.map((t) => (
          <Link key={t.to} to={t.to}
            className="group rounded-3xl border border-gold-500/25 bg-pine-900/70 p-5 flex gap-4 items-center hover:border-gold-500/70 transition">
            <span className={`grid place-items-center size-14 rounded-2xl text-3xl ${t.accent}`} aria-hidden>{t.icon}</span>
            <span>
              <span className="block font-display text-xl text-snow group-hover:text-gold-300">{t.title}</span>
              <span className="block text-sm text-snow/70">{t.body}</span>
            </span>
          </Link>
        ))}
      </section>
    </div>
  )
}
