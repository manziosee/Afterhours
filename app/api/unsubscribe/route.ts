import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { checkUnsubscribe } from '@/lib/server/newsletter'

async function unsubscribe(request: Request) {
  const url = new URL(request.url)
  const email = (url.searchParams.get('e') ?? '').toLowerCase()
  if (!email || !(await checkUnsubscribe(email, url.searchParams.get('t') ?? ''))) return false
  await prisma.newsletterSubscriber.deleteMany({ where: { email } })
  await prisma.user.updateMany({ where: { email }, data: { newsletter: false } })
  return true
}

/** One-click unsubscribe from mail apps (RFC 8058). */
export async function POST(request: Request) {
  return (await unsubscribe(request)) ? new Response(null, { status: 200 }) : NextResponse.json({ error: 'Invalid link' }, { status: 400 })
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  return NextResponse.redirect(new URL(`/unsubscribe${url.search}`, url))
}
