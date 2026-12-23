import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { logError } from '@/lib/server/log'

const signupSchema = z.object({
  email: z.string().trim().email().max(254),
  website: z.string().max(500).optional().default(''),
}).strict()

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get('content-length') ?? 0)
  if (contentLength > 8_000) {
    return NextResponse.json({ message: 'That signup could not be processed.' }, { status: 413 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ message: 'Enter a valid email address.' }, { status: 400 })
  }

  const parsed = signupSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ message: 'Enter a valid email address.' }, { status: 400 })
  }

  if (parsed.data.website) {
    return NextResponse.json({ message: 'You’re on the list.' })
  }

  try {
    const email = parsed.data.email.toLowerCase()
    await prisma.newsletterSubscriber.upsert({ where: { email }, update: {}, create: { email, source: 'website' } })
    return NextResponse.json({ message: 'You’re on the list. Thanks for being here.' })
  } catch (error) {
    logError({ source: 'api', message: `Newsletter signup failed: ${(error as Error).message}`, path: '/api/newsletter' })
    return NextResponse.json({ message: 'We couldn’t save your signup just now. Please try again.' }, { status: 503 })
  }
}
