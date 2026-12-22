import { boxOfficeImage, ogSize } from '@/components/og/box-office-image'
import { getBoxOffice } from '@/lib/live/movies'

export const alt = 'Weekend box office top 10'
export const size = ogSize
export const contentType = 'image/png'
export const revalidate = 86400

export default async function Image({ params }: { params: Promise<{ week: string }> }) {
  const { week } = await params
  return boxOfficeImage(await getBoxOffice(5, /^\d{4}W\d{1,2}$/i.test(week) ? week : undefined))
}
