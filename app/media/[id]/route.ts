import { prisma } from '@/lib/db'

/** Uploaded images. They never change, so browsers and Vercel's CDN can keep them forever. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const media = await prisma.media.findUnique({ where: { id } }).catch(() => null)
  if (!media) return new Response('Not found', { status: 404 })
  return new Response(new Uint8Array(media.data), {
    headers: { 'Content-Type': media.mime, 'Content-Length': String(media.size), 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
  })
}
