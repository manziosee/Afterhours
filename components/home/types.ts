import type { Category } from '@/lib/site'

export type StorySummary = {
  slug: string
  title: string
  detail: string
  category: Category
  image: string
  format: string
  date: string
  weeklyPick: boolean
}
