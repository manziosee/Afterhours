import type { StorySummary } from '@/components/home/types'
import { getAllStories, type StoryEntry } from '@/lib/content'

export async function getPublishedEntries() {
  return (await getAllStories())
    .filter((entry) => entry.data.status === 'published')
    .sort((a, b) => b.data.date.localeCompare(a.data.date))
}

export function toSummary(entry: StoryEntry): StorySummary {
  return {
    slug: entry.slug,
    title: entry.title,
    detail: entry.data.description,
    category: entry.data.category,
    image: entry.data.image || '/images/afterhours-feature.png',
    format: entry.data.format,
    date: entry.data.date,
    weeklyPick: entry.data.weeklyPick,
  }
}

export async function getStorySummaries() {
  return (await getPublishedEntries()).map(toSummary)
}
