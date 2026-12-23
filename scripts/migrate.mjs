// Runs during `pnpm build`: applies any new database migrations before Next.js builds.
// Skipped when no database is configured, so the site still builds without one.
import { execSync } from 'node:child_process'

const url = process.env.DIRECT_URL || process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL || process.env.POSTGRES_URL
if (!url) {
  console.log('[db] No DATABASE_URL set: skipping migrations. The site builds, but nothing is recorded and the dashboard is offline.')
  process.exit(0)
}
console.log('[db] Applying migrations…')
execSync('prisma migrate deploy', { stdio: 'inherit', env: { ...process.env, DIRECT_URL: url } })
