import type { Pool } from 'pg'
import { initialMigration } from './migrations/001-initial.js'

import { authMigration } from './migrations/002-auth.js'

const migrations = [initialMigration, authMigration]

export async function migrate(pool: Pool): Promise<void> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('SELECT pg_advisory_xact_lock(748129310)')
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (id text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())')
    const applied = await client.query<{ id: string }>('SELECT id FROM schema_migrations')
    const ids = new Set(applied.rows.map(row => row.id))
    for (const migration of migrations) {
      if (ids.has(migration.id)) continue
      await client.query(migration.sql)
      await client.query('INSERT INTO schema_migrations(id) VALUES ($1)', [migration.id])
    }
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
