import '../../load-env.js'
import { databaseUrl } from '../../database-config.js'
import { Pool } from 'pg'
import { migrate } from './migrate.js'

async function main() {
  const connectionString = databaseUrl()
  const pool = new Pool({ connectionString })
  try {
    await migrate(pool)
  } finally {
    await pool.end()
  }
}

void main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
