import { promises as fs } from 'node:fs'
import path from 'node:path'
import { cache } from 'react'
import matter from 'gray-matter'
import { marked } from 'marked'
import { z } from 'zod'
import { CATEGORIES } from './site'

const STORIES_DIR = path.join(process.cwd(), 'content', 'stories')

const frontmatterSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  date: z.union([z.string(), z.date()]).transform((value) => (value instanceof Date ? value.toISOString().slice(0, 10) : value)),
  status: z.enum(['draft', 'published']).default('published'),
  category: z.enum(CATEGORIES),
  format: z.string().min(1).max(40),
  weeklyPick: z.boolean().default(false),
  image: z.string().optional(),
  tags: z.array(z.string()).default([]),
})

export type StoryEntry = {
  slug: string
  title: string
  body: string
  html: string
  data: z.infer<typeof frontmatterSchema>
  /** Where it was written: a markdown file in the repo, or the dashboard editor. */
  source?: 'file' | 'dashboard'
  id?: string
}

/** Stories written in the dashboard, shaped like the markdown ones. */
async function getDatabaseStories(): Promise<StoryEntry[]> {
  const { dbEnabled, prisma } = await import('./db')
  if (!dbEnabled) return []
  try {
    const rows = await prisma.story.findMany({ orderBy: { updatedAt: 'desc' } })
    return Promise.all(rows.map(async (row) => {
      const parsed = frontmatterSchema.safeParse({
        title: row.title,
        description: row.description,
        date: (row.publishedAt ?? row.updatedAt).toISOString().slice(0, 10),
        status: row.status === 'published' ? 'published' : 'draft',
        category: row.category,
        format: row.format,
        weeklyPick: row.weeklyPick,
        image: row.image ?? undefined,
        tags: row.tags,
      })
      if (!parsed.success) return null
      return { slug: row.slug, title: row.title, body: row.body, html: await marked.parse(row.body), data: parsed.data, source: 'dashboard' as const, id: row.id }
    })).then((entries) => entries.filter((entry): entry is NonNullable<typeof entry> => entry !== null))
  } catch {
    return []
  }
}

export const getAllStories = cache(async (): Promise<StoryEntry[]> => {
  const [files, dashboard] = await Promise.all([getFileStories(), getDatabaseStories()])
  const taken = new Set(files.map((entry) => entry.slug))
  return [...files, ...dashboard.filter((entry) => !taken.has(entry.slug))]
})

const getFileStories = cache(async (): Promise<StoryEntry[]> => {
  const files = (await fs.readdir(STORIES_DIR)).filter((file) => file.endsWith('.md'))
  const entries = await Promise.all(files.map(async (file): Promise<StoryEntry | null> => {
    const raw = await fs.readFile(path.join(STORIES_DIR, file), 'utf8')
    const { data, content } = matter(raw)
    const parsed = frontmatterSchema.safeParse(data)
    if (!parsed.success) {
      console.warn(`Skipping ${file}: invalid frontmatter`, parsed.error.issues)
      return null
    }
    return {
      slug: file.replace(/\.md$/, ''),
      source: 'file',
      title: parsed.data.title,
      body: content,
      html: await marked.parse(content),
      data: parsed.data,
    }
  }))
  return entries.filter((entry): entry is StoryEntry => entry !== null)
})

export async function getStory(slug: string) {
  return (await getAllStories()).find((entry) => entry.slug === slug)
}
