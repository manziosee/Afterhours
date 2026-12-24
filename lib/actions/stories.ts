'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getAllStories } from '@/lib/content'
import { CATEGORIES, categoryMeta, type Category } from '@/lib/site'
import { slugify as toSlug } from '@/lib/slug'

export type StoryState = { error?: string; ok?: string; id?: string; slug?: string }

const storySchema = z.object({
  title: z.string().trim().min(3, 'Give the story a title.').max(160),
  slug: z.string().trim().max(90),
  description: z.string().trim().min(10, 'Write a one-line description (at least 10 characters).').max(300),
  category: z.enum(CATEGORIES, { message: 'Pick a section.' }),
  format: z.string().trim().max(40),
  image: z.string().trim().max(2000).refine((value) => !value || value.startsWith('/media/') || /^https:\/\//.test(value), 'The cover must be an uploaded image or an https:// link.'),
  tags: z.string().max(400),
  body: z.string().trim().min(40, 'The story is too short (at least 40 characters).').max(200_000),
})

function readingFormat(body: string) {
  const minutes = Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 220))
  return `READ / ${minutes} MIN`
}

function refresh(slug: string, category?: string) {
  revalidatePath('/')
  revalidatePath(`/stories/${slug}`)
  revalidatePath('/feed.xml')
  revalidatePath('/sitemap.xml')
  revalidatePath('/admin/stories')
  if (category && (CATEGORIES as readonly string[]).includes(category)) revalidatePath(`/category/${categoryMeta[category as Category].slug}`)
}

export async function saveStory(_state: StoryState, form: FormData): Promise<StoryState> {
  const admin = await requireAdmin()
  const intent = String(form.get('intent') ?? 'save') // save | publish | unpublish
  const id = String(form.get('id') ?? '') || null
  const parsed = storySchema.safeParse({
    title: form.get('title') ?? '', slug: form.get('slug') ?? '', description: form.get('description') ?? '', category: form.get('category') ?? '',
    format: form.get('format') ?? '', image: form.get('image') ?? '', tags: form.get('tags') ?? '', body: form.get('body') ?? '',
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, id: id ?? undefined }
  const data = parsed.data
  const slug = toSlug(data.slug || data.title)
  if (!slug) return { error: 'The web address needs letters or numbers.', id: id ?? undefined }

  // The address must not clash with another dashboard story or a markdown story.
  const clash = await prisma.story.findUnique({ where: { slug } })
  if (clash && clash.id !== id) return { error: `Another story already uses /stories/${slug}. Change the web address.`, id: id ?? undefined }
  if (!clash || clash.id !== id) {
    const fileStory = (await getAllStories()).find((entry) => entry.slug === slug && entry.source === 'file')
    if (fileStory) return { error: `A story at /stories/${slug} already exists. Change the web address.`, id: id ?? undefined }
  }

  const existing = id ? await prisma.story.findUnique({ where: { id } }) : null
  const status = intent === 'publish' ? 'published' : intent === 'unpublish' ? 'draft' : existing?.status ?? 'draft'
  const fields = {
    slug,
    title: data.title,
    description: data.description,
    category: data.category,
    format: data.format || readingFormat(data.body),
    image: data.image || null,
    tags: data.tags.split(',').map((tag) => tag.trim().toLowerCase()).filter(Boolean).slice(0, 12),
    body: data.body,
    weeklyPick: form.get('weeklyPick') === 'on',
    status,
    author: existing?.author ?? admin.name,
    publishedAt: status === 'published' ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null,
  }
  const story = existing ? await prisma.story.update({ where: { id: existing.id }, data: fields }) : await prisma.story.create({ data: fields })
  refresh(story.slug, story.category)
  if (existing && existing.slug !== story.slug) refresh(existing.slug, existing.category)
  const message = intent === 'publish' ? 'Published. It’s live on the site now.' : intent === 'unpublish' ? 'Moved back to drafts. It’s no longer on the site.' : status === 'published' ? 'Saved. The live story is updated.' : 'Draft saved.'
  if (!existing) redirect(`/admin/stories/${story.id}?saved=${encodeURIComponent(message)}`)
  return { ok: message, id: story.id, slug: story.slug }
}

export async function deleteStory(form: FormData) {
  await requireAdmin()
  const id = String(form.get('id') ?? '')
  const story = id ? await prisma.story.findUnique({ where: { id } }) : null
  if (story) {
    await prisma.story.delete({ where: { id } })
    refresh(story.slug, story.category)
  }
  redirect('/admin/stories')
}

/** Publish today's automatic briefing now, or rebuild it with the latest data. */
export async function publishDailyBriefing(_: unknown, form: FormData): Promise<{ ok?: string; error?: string }> {
  await requireAdmin()
  const { ensureDailyStory, localDate } = await import('@/lib/server/daily-story')
  if (form.get('rebuild') === '1') await prisma.story.deleteMany({ where: { slug: `today-${localDate()}` } })
  const story = await ensureDailyStory()
  if (story) return { ok: `Published: “${story.title}”` }
  const existing = await prisma.story.findUnique({ where: { slug: `today-${localDate()}` } })
  return existing ? { ok: 'Today’s briefing is already published.' } : { error: 'Not enough live data right now to write it. Try again in a few minutes.' }
}
