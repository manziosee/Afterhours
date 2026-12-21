import type { MetadataRoute } from 'next'
import { getPublishedEntries } from '@/lib/stories'
import { absoluteUrl, CATEGORIES, categoryHref } from '@/lib/site'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await getPublishedEntries()
  const latest = entries[0]?.data.date ? new Date(entries[0].data.date) : new Date()

  return [
    { url: absoluteUrl('/'), lastModified: latest, changeFrequency: 'daily', priority: 1 },
    ...CATEGORIES.map((category) => {
      const newest = entries.find((entry) => entry.data.category === category)
      return {
        url: absoluteUrl(categoryHref(category)),
        lastModified: newest ? new Date(newest.data.date) : latest,
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      }
    }),
    ...entries.map((entry) => ({
      url: absoluteUrl(`/stories/${entry.slug}`),
      lastModified: new Date(entry.data.date),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
      images: entry.data.image ? [entry.data.image] : undefined,
    })),
  ]
}
