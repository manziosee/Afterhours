# Afterhours

An independent culture journal for **movies, music, sport, entertainment and art**. It combines hand-written stories with live data that refreshes on its own: scores, charts, trending films, a daily art gallery and news.

Built with Next.js 16 (App Router), React 19 and Tailwind CSS 4. Ready to deploy on Vercel.

## What's on the site

| Section | Live data | Source |
| --- | --- | --- |
| **Sport** | Live scores & fixtures (Premier League, LaLiga, Serie A, Champions League, NFL, NBA, NHL, College Football), Premier League table, transfer & trade market, headlines | ESPN public API |
| **Movies** | Trending films chart, upcoming releases*, industry news | iTunes charts, TMDB*, Variety, The Hollywood Reporter |
| **Music** | Most-played songs & albums today, music news | Apple Music charts, Billboard, Pitchfork |
| **Art** | A new 8-painting gallery every day (CC0), art-world news | Cleveland Museum of Art Open Access, ARTnews, The Art Newspaper |
| **Entertainment** | TV, streaming & showbiz news, trending films | Variety, The Hollywood Reporter, Billboard |

\* "Coming soon to cinemas" appears only when `TMDB_API_KEY` is set.

Pages use incremental static regeneration. Scores refresh every minute and keep updating in the browser while games are live; other sections refresh every 5–60 minutes. If a source is down, its section shows a friendly message instead of breaking the page.

## Getting started

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm build && pnpm start
```

## Environment variables

Copy `.env.example` to `.env.local`. Every variable is optional.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Your public domain, e.g. `https://afterhours.example`. Used for the sitemap, canonical URLs, RSS and share images. On Vercel the production domain is detected automatically. |
| `TMDB_API_KEY` | Free key from [themoviedb.org](https://www.themoviedb.org/settings/api) (v3 key or v4 read token). Turns on the "Coming soon" movie rail. |
| `DATABASE_URL` | Postgres connection string for newsletter signups (table: `newsletter_subscribers`, see `lib/db/schema.ts`). |

## Writing stories

Stories are markdown files in `content/stories/`. The file name becomes the URL (`/stories/<file-name>`).

```md
---
title: The ninety minutes we share
description: One-line summary used on cards and in search results.
date: '2026-12-21'
status: published        # or draft
category: Sport          # Movies | Music | Sport | Entertainment | Art | Culture
format: READ / 6 MIN
weeklyPick: true         # shows in "Tonight's picks" on the home page
image: https://images.unsplash.com/...
tags:
  - football
---

Story body in markdown…
```

## SEO & sharing

- `sitemap.xml`, `robots.txt`, `feed.xml` (RSS) and a web manifest
- A share image for every story and for the home page, generated with `next/og`
- Structured data for Google (Article, Breadcrumb, CollectionPage, WebSite)
- One page per category, with share buttons for WhatsApp, X, Facebook and Telegram

## Deploying to Vercel

1. Import the repository in Vercel (framework preset: **Next.js**).
2. Optionally add `TMDB_API_KEY`, `DATABASE_URL` and `NEXT_PUBLIC_SITE_URL`.
3. Deploy, then submit `https://<your-domain>/sitemap.xml` in Google Search Console.

## Credits

Live data comes from ESPN, Apple / iTunes, TMDB, Variety, The Hollywood Reporter, Billboard, Pitchfork, ARTnews, The Art Newspaper and the Cleveland Museum of Art Open Access program (CC0). Headlines link back to their original publishers.
