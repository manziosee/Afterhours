<div align="center">

<img src="app/icon.svg" alt="Afterhours logo" width="96" height="96" />

# Afterhours

### Live scores, trending films, today's charts & a new art gallery every day.

An independent culture journal for **movies · music · sport · entertainment · art**.<br/>
Hand-written stories, plus live data that keeps itself up to date.

<p>
  <a href="https://nextjs.org"><img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" /></a>
  <a href="https://react.dev"><img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" /></a>
  <a href="https://tailwindcss.com"><img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" /></a>
  <a href="https://www.typescriptlang.org"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" /></a>
  <a href="https://vercel.com"><img alt="Deploy on Vercel" src="https://img.shields.io/badge/Deploy-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" /></a>
</p>

<a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmanziosee%2FAfterhours&env=DATABASE_URL,ADMIN_EMAILS,CRON_SECRET&envDescription=Postgres%20URL%2C%20admin%20emails%20and%20a%20cron%20secret%20%E2%80%94%20see%20README">
  <img src="https://vercel.com/button" alt="Deploy with Vercel" />
</a>

<br/><br/>

<img src="docs/home.png" alt="Afterhours home page" width="100%" />

</div>

---

## ✨ What's inside

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>⚽ Sport — <i>Match centre</i></h3>
      Live scores & fixtures for the <b>Premier League, LaLiga, Serie A, Champions League, NFL, NBA, NHL</b> and <b>NCAA men's & women's basketball and football</b>. Scores refresh in the browser while games are live. Also has <b>full league tables</b> for every league (conferences included), the <b>AP Top 25 / CFP rankings</b>, a <b>transfer & trade market</b> feed and the latest headlines.
    </td>
    <td width="50%"><img src="docs/sport.png" alt="Live scores" /></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/movies.png" alt="Trending movies" /></td>
    <td width="50%" valign="top">
      <h3>🎬 Movies — <i>What everyone's watching</i></h3>
      This weekend's <b>box office top 10</b> (grosses, theaters, totals), the <b>most-watched films and TV at home</b>, upcoming cinema releases and industry news.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🎧 Music — <i>Most played</i></h3>
      Today's <b>top songs and albums</b>, the <b>most-watched music videos</b>, and fresh music news.
    </td>
    <td width="50%"><img src="docs/music.png" alt="Music charts" /></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/art.png" alt="Daily art gallery" /></td>
    <td width="50%" valign="top">
      <h3>🖼️ Art — <i>Eight paintings, one day only</i></h3>
      A <b>new gallery of masterpieces every day</b> hung on a dark gallery wall, a <b>"Beyond the canvas"</b> collection of sculpture, drawings, ceramics and prints, Wikimedia's <b>picture of the day</b>, <b>artists born today</b>, plus art and design news.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🧠 Culture — <i>Stay curious</i></h3>
      What the world is doing right now: <b>Google's trending searches</b>, the <b>most-read Wikipedia articles</b>, <b>in the news</b> and <b>on this day</b>, the <b>most-played games on Steam</b>, and the <b>bestselling books & audiobooks</b>.
    </td>
    <td width="50%"><img src="docs/culture.png" alt="Culture hub" /></td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>💰 Money — <i>Follow the money</i></h3>
      How the markets moved today: the <b>S&amp;P 500, Dow, Nasdaq, FTSE, DAX and Nikkei</b>, <b>big tech stocks</b>, <b>gold, oil and coffee</b>, the <b>top 12 cryptocurrencies</b> with 7-day charts, the <b>crypto Fear &amp; Greed index</b>, the most-searched coins, and a <b>currency converter</b> for the Rwandan franc, shillings, naira, rand, euro and more.
    </td>
    <td width="50%"><img src="docs/money.png" alt="Money hub" /></td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📖 Stories — <i>written with care</i></h3>
      Long-form pieces written in markdown, with a reading-progress bar, one-tap sharing to <b>WhatsApp, X, Facebook & Telegram</b>, related stories and a newsletter signup.
    </td>
    <td width="50%"><img src="docs/story.png" alt="Story page" /></td>
  </tr>
</table>

## 🧭 Pages & features

| Page | What it does |
| :-- | :-- |
| `/sport/[league]` | One page per league (Premier League, LaLiga, Serie A, Bundesliga, Ligue 1, Champions League, NFL, NBA, NHL, MLB, NCAA): scores, the table, every team, news |
| `/sport/[league]/team/[team]` | Team pages: next match, fixtures, results, form guide, news and a **Follow** button |
| `/sport/[league]/match/[id]` | Match centre: live score (auto-refreshing), timeline of goals and cards, team stats, lineups, top performers, report, and a **score share image** |
| Sport hub | **My teams** (followed teams, saved in the browser), **F1, UFC, ATP/WTA tennis and golf** (PGA Tour, LPGA, DP World Tour), and **Around the world**: cricket, rugby, volleyball, field hockey and table tennis |
| `/movies/[id]` | Film pages: synopsis, **trailer**, rating, runtime, Apple TV price; with `TMDB_API_KEY`, also **where to stream**, cast and score |
| `/box-office` · `/box-office/[week]` | This weekend's top 10 and **every weekend of the year**, each with its own share image |
| `/music/artist/[id]` | Artist pages: top songs with **30-second previews**, and their albums |
| `/charts/[country]` | Apple Music top 25 for **Rwanda, Kenya, Uganda, Tanzania, Nigeria, Ghana, South Africa, UK, France, Germany, US** |
| `/play` | **Poster Reveal**, a daily movie game: guess the film from a blurred poster, keep a streak, share your score |
| `/this-week` · `/year/[year]` | The week in one page, and a **year in review** (top films, record weekends, most-read stories by month) |
| `/search` | **Search anyone or anything**: a top-result profile, the latest news from across the web, everyone else with that name (search "Drake" and get the rapper, the quarterback, the explorer…), plus matching teams, films, artists and stories |
| `/topic/[name]` | A page for any person or topic: profile, photo, live headlines, related pages and namesakes |
| `/category/money` | Stocks, crypto, commodities, exchange rates and business news |
| Everywhere | **Dark mode** toggle, **installable app** (offline-ready), song previews on every chart |

## 📡 Live data sources

| Section | What you see | Source | Refreshes |
| :-- | :-- | :-- | :-- |
| ⚽ Sport | Scores, match centres, team pages, full standings, AP/CFP rankings, F1, UFC, tennis, golf, cricket, rugby, transfers & trades | ESPN | every 1 min |
| 🌍 World sports | Volleyball, field hockey and table tennis results · headlines for each sport | TheSportsDB · ESPN · Google News | 15 min |
| 💰 Money | Indices, stocks & commodities · Crypto prices & Fear & Greed · Trending coins · Exchange rates · Business & crypto news | Yahoo Finance · CoinGecko · Alternative.me · ExchangeRate-API · CNBC · MarketWatch · BBC · Cointelegraph · Decrypt | 10–60 min |
| 🔎 Search | Profiles and namesakes · Latest news on any topic | Wikipedia · Google News | 10–15 min |
| 🎬 Movies | Weekend box office & archive · Film pages with trailers · Trending chart · Top TV · Coming soon* · Where to watch* · News | Box Office Mojo · iTunes · TMDB* · Variety · The Hollywood Reporter | 15–60 min |
| 🎧 Music | Most-played songs & albums in 11 countries · Song previews · Artist pages · Top music videos · News | Apple Music · iTunes · Billboard · Pitchfork | 15–60 min |
| 🖼️ Art | Daily gallery & collections (CC0) · Picture of the day · Artists born today · Art & design news | Cleveland Museum of Art · Wikimedia · Wikipedia · ARTnews · The Art Newspaper · The Guardian · Dezeen | daily / 15 min |
| 🧠 Culture | Trending searches · Most read · In the news · On this day · Most-played games · Top books & audiobooks · News | Google Trends · Wikipedia · Steam · Apple Books · The Guardian · NPR | 15–60 min |
| 🍿 Entertainment | Top TV shows · Top podcasts · TV, streaming & showbiz news | iTunes · Apple Podcasts · Variety · The Hollywood Reporter · Billboard | 15–60 min |

<sub>* "Coming soon to cinemas", streaming services, cast and YouTube trailers appear once a free `TMDB_API_KEY` is set (film pages fall back to the iTunes trailer without it). If a source is ever unavailable, only that section shows a short message; the rest of the site keeps working.</sub>

## 🚀 Quick start

```bash
git clone https://github.com/manziosee/Afterhours.git
cd Afterhours
pnpm install
pnpm dev            # → http://localhost:3000
```

Production build:

```bash
pnpm build && pnpm start
```

## 🔐 Environment variables

Copy `.env.example` to `.env`. The site runs without any of them; accounts and the dashboard need the database.

| Variable | What it does |
| :-- | :-- |
| `DATABASE_URL` | Postgres connection string (Neon, Supabase, Prisma Postgres…). Stores accounts, visits, searches, suggestions, errors and collected headlines. |
| `DIRECT_URL` | Optional non-pooled connection used only for migrations. |
| `ADMIN_EMAILS` | Comma-separated emails allowed into `/admin`. |
| `ADMIN_TIMEZONE` | Timezone for "today" on the dashboard. Default `Africa/Kigali`. |
| `CRON_SECRET` | Random string that protects the nightly clean-up job (which also sends the Monday report) and `/api/cron/scores`. |
| `RESEND_API_KEY` | Free key from [resend.com](https://resend.com). Turns on password-reset emails, sending the newsletter, email alerts, the weekly report and replying to suggestions. |
| `EMAIL_FROM` | Sender, e.g. `Afterhours <hello@yourdomain.com>`, on a domain verified in Resend. |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Optional. Keys for score alerts; generated automatically and kept in the database if not set. |
| `NEXT_PUBLIC_SITE_URL` | Your public domain, used for the sitemap, canonical links and share images. Detected automatically on Vercel. |
| `TMDB_API_KEY` | Free key from [themoviedb.org](https://www.themoviedb.org/settings/api). Turns on **Coming soon to cinemas**, **where to watch**, cast and YouTube trailers on film pages. |

## 📊 Accounts & admin dashboard

- **`/join`, `/login`, `/account`**: readers create an account (name, favourite sections, newsletter), sign in, edit their profile, change their password or delete their account. The header's **Join the edit** button becomes their initial once signed in.
- **`/suggest`**: anyone can send an idea, a request or a bug report.
- **`/admin`**: only for emails in `ADMIN_EMAILS`. Sign up at `/join` with that email and you land on the dashboard.

| Dashboard page | What it shows |
| :-- | :-- |
| Home | Visitors today vs yesterday by the hour, people reading right now, totals, and page views, visitors, sign-ups and searches for today / yesterday / 7 / 30 / 90 days against the period before |
| What people read | Movies, Music, Sport… up to Money, every page and story with reading time, and what each country reads most |
| Audience & shares | Countries, cities, devices, browsers, how people found the site, share-button clicks and visits from shared links (WhatsApp, X, Facebook, Telegram, copied links) |
| Users & logins | Every member, sortable (newest, last sign-in, last seen, most sign-ins, name), search, every sign-in and failed attempt, CSV export |
| Searches | Top searches, searches that found nothing, the latest searches |
| Suggestions | Messages from `/suggest`, with status (new, planned, done, dismissed) and private notes |
| News & sources | New headlines per hour and minute, each publisher feed's health and speed, and which publishers readers click through to |
| Errors | Server crashes, backend failures, browser errors and sources that didn't answer, grouped, with details |
| Bandwidth & system | Data served to readers, data pulled from feeds, page load time, database size, setup checklist |

Tracking is first-party: a small script sends each page view to `/api/track` (no cookies, bots ignored). Country and city come from Vercel's location headers, so they show on the deployed site, not locally.

### Database

The schema lives in [`prisma/schema.prisma`](prisma/schema.prisma). `pnpm build` runs `prisma migrate deploy` before building whenever a database is set, so **pushing to GitHub deploys the backend and updates the database**. After changing the schema locally run `pnpm db:migrate --name what-changed` and commit the new folder in `prisma/migrations/`. `pnpm db:studio` opens a table browser.

## ✍️ Publishing a story

Add a markdown file to `content/stories/`. The file name becomes the URL.

```md
---
title: The ninety minutes we share
description: Why watching football together turns a match into a ritual.
date: '2026-12-21'
status: published          # or draft
category: Sport            # Movies · Music · Sport · Entertainment · Art · Culture · Money
format: READ / 6 MIN
weeklyPick: true           # appears in "Tonight's picks"
image: https://images.unsplash.com/...
tags: [football, watch parties]
---

Your story in markdown…
```

## 🔎 Built for discovery

- 🗺️ Automatic **sitemap** (450+ pages: leagues, teams, films, artists, charts, box office weeks), robots rules and an installable **web app manifest**
- 🖼️ A **share image** generated for every story and page, plus live **match scores** and **box office** cards

  <img src="docs/social-card.png" alt="Generated social card" width="420" />

- 🧠 Structured data for Google (Article, Breadcrumb, SportsEvent, SportsTeam, Movie, MusicGroup, WebSite with site search)
- 🧭 A page for every category, canonical URLs and internal links between stories
- 📱 Mobile-first layout with a working menu, saved stories and lazy-loaded images

## 🗂️ Project structure

```text
app/
  page.tsx                 Home: hero, "Right now", scenes, picks, stories
  category/[slug]/         Category pages with their live sections
  stories/[slug]/          Story pages + share images
  sport/[league]/…         League, team and match pages (+ score share image)
  movies/[id]/             Film pages with trailer & where to watch
  box-office/[week]/       Weekend box office archive (+ share image)
  music/artist/[id]/       Artist pages with song previews
  charts/[country]/        Apple Music charts by country
  play/ · this-week/ · year/[year]/ · search/
  join/ · login/ · account/ · suggest/   Accounts and suggestions
  admin/                   Admin dashboard (home, content, audience, users, searches, suggestions, news, errors, system)
  api/track/               Page views, clicks, shares, searches and browser errors
  api/cron/cleanup/        Nightly clean-up (vercel.json)
  api/scores/ · api/search/  Live scores and site search endpoints
  pwa-icon/[size]/         App icons for installing the site
  icon.svg · apple-icon    App icons
components/
  live/                    Scoreboard, news, posters, charts, gallery
  home/ · story/           Page sections, share bar, reading progress
content/stories/           Markdown stories
prisma/                    Database schema and migrations
lib/
  db/ · auth.ts            Prisma client, passwords and sessions
  admin/ · analytics/      Dashboard queries and traffic classification
  actions/                 Server actions (join, sign in, account, suggestions, admin)
  live/                    Data fetchers (sports, teams, matches, F1/UFC/tennis, movies, music, art, culture, RSS)
  game.ts · search.ts      Daily Poster Reveal game and site search
  follows.ts               "My teams" (saved in the browser)
  content.ts · site.ts     Markdown loader, categories & site config
```

## ▲ Deploying to Vercel

1. Click **Deploy with Vercel** above, or import the repo at [vercel.com/new](https://vercel.com/new). Next.js is detected automatically.
2. Add a Postgres database: Vercel project → **Storage** → **Create database** (Neon or Prisma Postgres) → connect it to the project. This sets `DATABASE_URL` for you.
3. Add `ADMIN_EMAILS` (your email) and `CRON_SECRET` under **Settings → Environment Variables**, then **Redeploy**. Optionally add `TMDB_API_KEY`.
4. Open `/join`, sign up with your admin email, and you are taken to `/admin`.
5. Once it's live, submit `https://<your-domain>/sitemap.xml` in **Google Search Console**.

## 🙏 Credits

Live data from **ESPN**, **Box Office Mojo**, **Apple / iTunes**, **TMDB**, **Variety**, **The Hollywood Reporter**, **Billboard**, **Pitchfork**, **ARTnews**, **The Art Newspaper**, **The Guardian**, **NPR**, **Dezeen**, **Wikipedia / Wikimedia Commons**, **Google Trends**, **Google News**, **Steam**, **TheSportsDB**, **Yahoo Finance**, **CoinGecko**, **Alternative.me**, **ExchangeRate-API**, **CNBC**, **MarketWatch**, **BBC**, **Cointelegraph**, **Decrypt** and the **Cleveland Museum of Art Open Access** program (CC0). Every headline links back to its original publisher. Brand icons from [Simple Icons](https://simpleicons.org).

<div align="center">
<br/>
<sub>Made for the culture curious · Open late by design 🌙</sub>
</div>
