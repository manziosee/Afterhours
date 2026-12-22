import type { Metadata } from 'next'
import { PosterReveal } from '@/components/play/poster-reveal'
import { PageShell } from '@/components/page-shell'
import { getDailyGame } from '@/lib/game'
import { site } from '@/lib/site'

export const revalidate = 600

export const metadata: Metadata = {
  title: 'Poster Reveal — the daily movie guessing game',
  description: 'A new film every day. Guess it from a blurred poster in six tries — each miss sharpens the picture and unlocks a clue. Free, no sign-up.',
  alternates: { canonical: '/play' },
  openGraph: { title: `Poster Reveal — daily movie game | ${site.name}`, description: 'Guess the film from a blurred poster in six tries. A new one every day.', url: '/play' },
}

export default async function PlayPage() {
  const game = await getDailyGame()
  return (
    <PageShell active="Movies" accent="#ff5e62" crumbs={[{ name: 'Home', href: '/' }, { name: 'Play', href: '/play' }]}>
      <section className="detail-hero play-hero">
        <span className="section-kicker"><i className="pulse-dot" />DAILY GAME · NEW FILM AT MIDNIGHT UTC</span>
        <h1>Poster <em>Reveal</em></h1>
        <p>Name today&apos;s film in six tries. Every miss sharpens the poster and unlocks a clue. Keep your streak alive and share your score.</p>
      </section>
      <section className="section-wrap play-wrap">
        {game ? <PosterReveal game={game} /> : <p className="live-empty">Today&apos;s poster is being printed — check back in a few minutes.</p>}
      </section>
    </PageShell>
  )
}
