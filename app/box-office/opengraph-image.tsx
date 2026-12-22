import { boxOfficeImage, ogSize } from '@/components/og/box-office-image'
import { getBoxOffice } from '@/lib/live/movies'

export const alt = 'Weekend box office top 10'
export const size = ogSize
export const contentType = 'image/png'
export const revalidate = 3600

export default async function Image() {
  return boxOfficeImage(await getBoxOffice(5))
}
