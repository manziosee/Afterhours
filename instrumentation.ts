import type { Instrumentation } from 'next'

/** Every unhandled server error (pages, API routes, server actions) lands in the dashboard's Errors page. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { logError } = await import('./lib/server/log')
  const err = error as Error & { digest?: string }
  logError({
    source: 'server',
    message: err.message || 'Unknown server error',
    detail: `${context.routerKind} router · ${context.routeType} · ${context.routePath}\n${request.method} ${request.path}\n\n${err.stack ?? ''}`,
    path: request.path,
    digest: err.digest ?? null,
  })
}
