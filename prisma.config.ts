import { defineConfig } from 'prisma/config'

// Prisma 7 no longer reads .env on its own; load it locally when present (Vercel injects env vars directly).
try { process.loadEnvFile('.env') } catch { /* no .env file */ }

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Migrations need a direct (non-pooled) connection when the provider offers one.
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL || process.env.POSTGRES_URL || '' },
})
