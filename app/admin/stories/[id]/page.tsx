import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { prisma } from '@/lib/db'
import { deleteStory } from '@/lib/actions/stories'
import { StoryEditor } from '@/components/admin/story-editor'
import { PageTitle } from '@/components/admin/ui'

export const metadata: Metadata = { title: 'Edit story' }

export default async function EditStoryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const [{ id }, { saved }] = await Promise.all([params, searchParams])
  const story = await prisma.story.findUnique({ where: { id } })
  if (!story) notFound()
  return (
    <>
      <PageTitle title="Edit story">
        <Link className="ad-button" href="/admin/stories">All stories</Link>
        <form action={deleteStory}><input type="hidden" name="id" value={story.id} /><button className="ad-button is-danger" type="submit"><Trash2 size={14} /> Delete</button></form>
      </PageTitle>
      <StoryEditor
        savedMessage={saved}
        story={{ id: story.id, title: story.title, slug: story.slug, description: story.description, category: story.category, format: story.format, image: story.image ?? '', tags: story.tags.join(', '), body: story.body, weeklyPick: story.weeklyPick, status: story.status }}
      />
    </>
  )
}
