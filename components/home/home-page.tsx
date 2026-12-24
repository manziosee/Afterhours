import Link from 'next/link'
import { ArrowDownRight, ArrowUpRight, AudioLines, CalendarDays, Clapperboard, Gamepad2, Globe2, Search, Ticket } from 'lucide-react'
import { CurrentYear } from '@/components/current-year'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { CATEGORIES, categoryHref, categoryMeta } from '@/lib/site'
import { NewsletterForm } from './newsletter-form'
import { StoryBrowser } from './story-browser'
import { ForYou } from './for-you'
import type { StorySummary } from './types'
import { headlineForToday, pickForToday, todayKey } from '@/lib/daily'

export function HomePage({ stories, rightNow }: { stories: StorySummary[]; rightNow?: React.ReactNode }) {
  // Everything here changes once a day: the cover story, the headline and tonight's picks.
  const today = todayKey()
  const daily = stories.find((story) => story.slug === `today-${today}`)
  const editorial = stories.filter((story) => !story.slug.startsWith('today-'))
  const freshToday = editorial.find((story) => story.date === today)
  const cover = freshToday ?? pickForToday(editorial.slice(0, 12), 1)[0] ?? stories[0]
  const pool = [...editorial.filter((story) => story.weeklyPick), ...editorial.filter((story) => !story.weeklyPick)].filter((story) => story.slug !== cover?.slug)
  const picks = pickForToday(pool.slice(0, 15), 3)
  const headline = headlineForToday()
  const ticker = ['MOVIES', 'MUSIC', 'SPORT', 'ENTERTAINMENT', 'ART', 'CULTURE', 'GOOD TASTE IS A GROUP PROJECT', 'MAKE A NIGHT OF IT']

  return (
    <main className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <section className="hero" id="top">
        <div className="hero-copy"><div className="eyebrow"><span className="live-dot" /> INDEPENDENT CULTURE JOURNAL <CurrentYear format="volume" /></div><h1>{headline.lines[0]}<br />{headline.lines[1]} <em>{headline.accent}</em></h1><div className="hero-bottom"><p>{headline.deck}</p><a className="round-link" href="#dispatches" aria-label="Explore the latest stories"><ArrowDownRight size={24} /></a></div></div>
        <Link className="hero-image" href={cover ? `/stories/${cover.slug}` : '#dispatches'} aria-label={cover ? `Read ${cover.title}` : 'Explore the latest stories'}><img src={cover?.image.replace(/w=\d+/, 'w=1400') || '/images/afterhours-feature.png'} alt="" fetchPriority="high" /><span className="hero-image-tag">THE COVER STORY <span>{cover?.date === today ? 'NEW TODAY' : 'TODAY’S PICK'}</span></span><div className="hero-feature"><span>{cover ? `${cover.format} / ${cover.category}` : 'THE LATEST'}</span><h2>{cover?.title || 'The things we feel together'}</h2><span className="feature-cta">STEP INSIDE <ArrowUpRight size={16} /></span></div></Link>
      </section>

      {daily && (
        <Link href={`/stories/${daily.slug}`} className="daily-brief section-wrap">
          <span className="daily-brief-tag"><span className="live-dot" /> TODAY’S BRIEFING</span>
          <strong>{daily.title}</strong>
          <span className="daily-brief-cta">Read in 2 minutes <ArrowUpRight size={15} /></span>
        </Link>
      )}

      <div className="ticker" aria-hidden="true"><div className="ticker-track">{[...ticker, ...ticker].map((item, index) => <span key={index} className="ticker-item"><span>{item}</span><b>•</b></span>)}</div></div>

      <ForYou stories={stories} />

      {rightNow}

      <section className="quick-links section-wrap" aria-label="Daily features">
        <Link prefetch={false} href="/play" className="quick-tile tile-play"><Gamepad2 size={22} /><strong>Poster Reveal</strong><span>Today&apos;s movie game — guess the film from a blurred poster.</span></Link>
        <Link prefetch={false} href="/this-week" className="quick-tile"><CalendarDays size={22} /><strong>This week</strong><span>The week in film, music, sport and the internet.</span></Link>
        <Link prefetch={false} href="/box-office" className="quick-tile"><Ticket size={22} /><strong>Box office</strong><span>The weekend top 10 and every weekend of the year.</span></Link>
        <Link prefetch={false} href="/charts/rw" className="quick-tile"><Globe2 size={22} /><strong>World charts</strong><span>Top songs in Rwanda, Kenya, Nigeria, the UK and more.</span></Link>
        <Link prefetch={false} href={`/year/${new Date().getUTCFullYear()}`} className="quick-tile"><Clapperboard size={22} /><strong>Year in review</strong><span>The biggest films and most-read stories of the year.</span></Link>
        <Link prefetch={false} href="/search" className="quick-tile"><Search size={22} /><strong>Search</strong><span>Find any team, film, artist or story.</span></Link>
      </section>

      <section className="scenes section-wrap" aria-labelledby="scenes-title">
        <div className="section-heading"><div><span className="section-kicker">WHAT ARE YOU IN THE MOOD FOR?</span><h2 id="scenes-title">Pick your <em>scene</em></h2></div><p>Six doors into the night.<br />Each one leads somewhere good.</p></div>
        <div className="scene-grid">
          {CATEGORIES.map((category) => {
            const meta = categoryMeta[category]
            const inCategory = stories.filter((story) => story.category === category)
            const lead = inCategory[0]
            return (
              <Link key={category} href={categoryHref(category)} prefetch={false} className="scene-card" style={{ '--accent': meta.accent } as React.CSSProperties}>
                {lead && <img src={lead.image} alt="" loading="lazy" />}
                <span className="scene-count font-mono">{inCategory.length.toString().padStart(2, '0')} STORIES</span>
                <div><h3>{category}</h3><p>{meta.blurb}</p></div>
                <span className="scene-arrow"><ArrowUpRight size={20} /></span>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="weekly-picks section-wrap" aria-labelledby="weekly-picks-title">
        <div className="section-heading"><div><span className="section-kicker">A FRESH EDIT, EVERY WEEK</span><h2 id="weekly-picks-title">Tonight&apos;s <em>picks</em></h2></div><p>Three things to take<br />with you into the night.</p></div>
        {picks.length ? <div className="picks-grid">{picks.map((story, index) => <Link className="pick-card" href={`/stories/${story.slug}`} key={story.slug} style={{ '--accent': categoryMeta[story.category].accent } as React.CSSProperties}><span className="pick-number font-mono">PICK 0{index + 1}</span><img src={story.image} alt="" loading="lazy" /><span className="pick-category"><i />{story.category} <ArrowUpRight size={14} /></span><h3>{story.title}</h3><p>{story.detail}</p></Link>)}</div> : <p className="empty-picks">The next edit is on its way. Check back soon.</p>}
      </section>

      <StoryBrowser stories={stories} />

      <section className="manifesto" id="about"><div className="manifesto-mark"><AudioLines size={24} /></div><span>THE AFTERHOURS POINT OF VIEW</span><h2>Culture isn&apos;t a feed.<br />It&apos;s a <em>feeling.</em></h2><p>We follow the things that move us — the films, the records, the games and the people making them. No hot takes, no noise. Just good finds, passed between friends.</p><a href="#newsletter">JOIN THE WEEKLY EDIT <ArrowUpRight size={15} /></a><div className="manifesto-note">INDEPENDENT BY NATURE<br />OPEN LATE BY DESIGN</div></section>

      <section className="newsletter" id="newsletter"><div><span className="section-kicker">A NOTE FROM US TO YOU</span><h2>Good things,<br /><em>weekly.</em></h2><p>One email a week: what to watch, hear, play and go to. Free, and easy to leave.</p></div><NewsletterForm /></section>
      <SiteFooter />
    </main>
  )
}
