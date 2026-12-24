import type { Metadata } from 'next'
import Link from 'next/link'
import { StoryEditor } from '@/components/admin/story-editor'
import { PageTitle } from '@/components/admin/ui'

export const metadata: Metadata = { title: 'New story' }

export default function NewStoryPage() {
  return (
    <>
      <PageTitle title="New story"><Link className="ad-button" href="/admin/stories">All stories</Link></PageTitle>
      <StoryEditor story={{ title: '', slug: '', description: '', category: '', format: '', image: '', tags: '', body: '', weeklyPick: false, status: 'draft' }} />
    </>
  )
}
