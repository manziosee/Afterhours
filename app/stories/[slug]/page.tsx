import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArticleView } from '@/components/story/article-view'
import { getStory } from '@/lib/content'
import { getPublishedEntries } from '@/lib/stories'

type RouteProps = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  const entries = await getPublishedEntries()
  return entries.map((entry) => ({ slug: entry.slug }))
}

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const { slug } = await params
  const story = await getStory(slug)
  if (!story || story.data.status !== 'published') return { title: 'Story not found', robots: { index: false } }

  return {
    title: story.title,
    description: story.data.description,
    keywords: [...story.data.tags, story.data.category.toLowerCase()],
    alternates: { canonical: `/stories/${slug}` },
    openGraph: {
      type: 'article',
      url: `/stories/${slug}`,
      title: story.title,
      description: story.data.description,
      publishedTime: story.data.date,
      section: story.data.category,
      tags: story.data.tags,
    },
    twitter: {
      card: 'summary_large_image',
      title: story.title,
      description: story.data.description,
    },
  }
}

export default async function StoryPage({ params }: RouteProps) {
  const { slug } = await params
  const [story, entries] = await Promise.all([getStory(slug), getPublishedEntries()])
  if (!story || story.data.status !== 'published') notFound()

  // Same-category stories first, then the newest from elsewhere, so readers always have a next click.
  const others = entries.filter((entry) => entry.slug !== slug)
  const related = [
    ...others.filter((entry) => entry.data.category === story.data.category),
    ...others.filter((entry) => entry.data.category !== story.data.category),
  ].slice(0, 3)

  return <ArticleView story={story} related={related} />
}
