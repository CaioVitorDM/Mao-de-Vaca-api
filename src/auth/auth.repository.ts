import { Inject, Injectable } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import type { Pool } from 'pg'
import { DB_POOL } from '../database.js'
import { hash } from './auth-crypto.js'

type Flow = { nonce: string; verifier: string }
type Identity = { issuer: string; subject: string; email: string | null }

@Injectable()
export class AuthRepository {
  constructor(@Inject(DB_POOL) private readonly db: Pool) {}

  async createFlow(state: string, binding: string, flow: Flow) {
    await this.db.query('DELETE FROM auth_flows WHERE expires_at <= now()')
    await this.db.query('DELETE FROM auth_sessions WHERE expires_at <= now()')
    await this.db.query(
      `INSERT INTO auth_flows (state_hash, binding_hash, provider, nonce, verifier, expires_at)
       VALUES ($1, $2, 'google', $3, $4, now() + interval '10 minutes')`,
      [hash(state), hash(binding), flow.nonce, flow.verifier],
    )
  }

  async consumeFlow(state: string, binding: string): Promise<Flow | undefined> {
    const result = await this.db.query<Flow>(
      `DELETE FROM auth_flows
       WHERE state_hash = $1 AND binding_hash = $2 AND provider = 'google' AND expires_at > now()
       RETURNING nonce, verifier`,
      [hash(state), hash(binding)],
    )
    return result.rows[0]
  }

  async createSession(identity: Identity, token: string) {
    const connection = await this.db.connect()
    try {
      await connection.query('BEGIN')
      await connection.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [
        JSON.stringify([identity.issuer, identity.subject]),
      ])
      const found = await connection.query<{ user_id: string }>(
        'SELECT user_id FROM auth_identities WHERE issuer = $1 AND subject = $2',
        [identity.issuer, identity.subject],
      )
      let userId = found.rows[0]?.user_id
      if (!userId) {
        userId = randomUUID()
        await connection.query('INSERT INTO users(id, email) VALUES ($1, $2)', [
          userId,
          identity.email,
        ])
        await connection.query(
          'INSERT INTO auth_identities(issuer, subject, user_id) VALUES ($1, $2, $3)',
          [identity.issuer, identity.subject, userId],
        )
      }

      await connection.query(
        "INSERT INTO auth_sessions(token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '7 days')",
        [hash(token), userId],
      )
      await connection.query('COMMIT')
    } catch (error) {
      await connection.query('ROLLBACK')
      throw error
    } finally {
      connection.release()
    }
  }

  async findSession(token: string) {
    const result = await this.db.query<{ id: string; email: string | null; createdAt: Date }>(
      `SELECT u.id, u.email, u.created_at AS "createdAt" FROM auth_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [hash(token)],
    )
    return result.rows[0]
  }

  async deleteSession(token: string) {
    await this.db.query('DELETE FROM auth_sessions WHERE token_hash = $1', [hash(token)])
  }
}
