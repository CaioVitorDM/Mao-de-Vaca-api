export function databaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL is required')

  // IDEs often export JDBC URLs. The pg driver expects a PostgreSQL URI.
  const value = env.DATABASE_URL.replace(/^jdbc:/, '')
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error('DATABASE_URL must be a PostgreSQL connection URI')
  }
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !url.hostname ||
    !url.pathname.slice(1)
  ) {
    throw new Error('DATABASE_URL must be a PostgreSQL connection URI')
  }
  if (!url.username && env.POSTGRES_USER) url.username = env.POSTGRES_USER
  if (!url.password && env.POSTGRES_PASSWORD) url.password = env.POSTGRES_PASSWORD
  return url.toString()
}
