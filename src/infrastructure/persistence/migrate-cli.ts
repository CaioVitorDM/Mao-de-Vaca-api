import { Pool } from 'pg'
import { migrate } from './migrate.js'

async function main() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is required')
  const pool = new Pool({ connectionString })
  try {
    await migrate(pool)
  } finally {
    await pool.end()
  }
}

void main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
