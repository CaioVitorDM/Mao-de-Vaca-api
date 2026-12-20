import { Inject, Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common'
import { createHash, randomBytes, randomUUID, createPrivateKey } from 'node:crypto'
import type { Pool } from 'pg'
import * as oidc from 'openid-client'
import { SignJWT } from 'jose'
import { DB_POOL } from '../database.js'

export const providers = ['google', 'apple', 'microsoft'] as const
export type Provider = typeof providers[number]
export function isProvider(value: string): value is Provider {
  return providers.includes(value as Provider)
}
export const hash = (value: string) => createHash('sha256').update(value).digest('hex')
const random = () => randomBytes(32).toString('base64url')

@Injectable()
export class AuthService {
  constructor(@Inject(DB_POOL) private readonly db: Pool) {}

  private origin(): string {
    const raw = process.env.PUBLIC_ORIGIN
    if (!raw) throw new ServiceUnavailableException('Authentication is not configured')
    const url = new URL(raw)
    if (url.origin !== raw || (url.protocol !== 'https:' && !(process.env.NODE_ENV !== 'production' && url.hostname === 'localhost' && url.protocol === 'http:'))) {
      throw new ServiceUnavailableException('Invalid public origin')
    }
    return raw
  }

  private async configuration(provider: Provider): Promise<oidc.Configuration> {
    const prefix = provider.toUpperCase()
    const clientId = process.env[`${prefix}_CLIENT_ID`]
    if (!clientId) throw new ServiceUnavailableException('Provider unavailable')
    let issuer: string
    let secret = process.env[`${prefix}_CLIENT_SECRET`]
    if (provider === 'google') issuer = 'https://accounts.google.com'
    else if (provider === 'apple') {
      issuer = 'https://appleid.apple.com'
      const team = process.env.APPLE_TEAM_ID
      const keyId = process.env.APPLE_KEY_ID
      const key = process.env.APPLE_PRIVATE_KEY
      if (!team || !keyId || !key) throw new ServiceUnavailableException('Provider unavailable')
      secret = await new SignJWT({})
        .setProtectedHeader({ alg: 'ES256', kid: keyId })
        .setIssuer(team).setSubject(clientId).setAudience(issuer)
        .setIssuedAt().setExpirationTime('5m')
        .sign(createPrivateKey(key.replace(/\\n/g, '\n')))
    } else {
      const tenant = process.env.MICROSOFT_TENANT_ID
      if (!tenant || !/^[a-zA-Z0-9.-]+$/.test(tenant) || ['common', 'organizations', 'consumers'].includes(tenant.toLowerCase())) {
        throw new ServiceUnavailableException('A specific Microsoft tenant is required')
      }
      issuer = `https://login.microsoftonline.com/${tenant}/v2.0`
    }
    if (!secret) throw new ServiceUnavailableException('Provider unavailable')
    const config = await oidc.discovery(new URL(issuer), clientId, secret)
    oidc.enableNonRepudiationChecks(config)
    return config
  }

  async start(provider: Provider) {
    const origin = this.origin()
    const config = await this.configuration(provider)
    const state = oidc.randomState()
    const nonce = oidc.randomNonce()
    const verifier = oidc.randomPKCECodeVerifier()
    const binding = random()
    await this.db.query('DELETE FROM auth_flows WHERE expires_at <= now()')
    await this.db.query('DELETE FROM auth_sessions WHERE expires_at <= now()')
    await this.db.query(
      'INSERT INTO auth_flows(state_hash, binding_hash, provider, nonce, verifier, expires_at) VALUES ($1,$2,$3,$4,$5,now() + interval \'10 minutes\')',
      [hash(state), hash(binding), provider, nonce, verifier],
    )
    const url = oidc.buildAuthorizationUrl(config, {
      redirect_uri: `${origin}/api/v1/auth/${provider}/callback`,
      scope: provider === 'apple' ? 'name email' : 'openid email profile',
      state, nonce,
      code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
      code_challenge_method: 'S256',
      ...(provider === 'apple' ? { response_mode: 'form_post' } : {}),
    })
    return { url: url.href, binding }
  }

  async callback(provider: Provider, params: Record<string, unknown>, binding?: string) {
    const origin = this.origin()
    if (typeof params.state !== 'string' || !binding) throw new UnauthorizedException()
    // Atomic consumption prevents replay, including concurrent callbacks.
    const result = await this.db.query<{ nonce: string; verifier: string }>(
      'DELETE FROM auth_flows WHERE state_hash=$1 AND binding_hash=$2 AND provider=$3 AND expires_at>now() RETURNING nonce,verifier',
      [hash(params.state), hash(binding), provider],
    )
    const flow = result.rows[0]
    if (!flow) throw new UnauthorizedException()
    const config = await this.configuration(provider)
    const url = new URL(`${origin}/api/v1/auth/${provider}/callback`)
    for (const [key, value] of Object.entries(params)) {
      if (typeof value === 'string') url.searchParams.set(key, value)
    }
    const tokens = await oidc.authorizationCodeGrant(config, url, {
      pkceCodeVerifier: flow.verifier, expectedState: params.state, expectedNonce: flow.nonce,
      idTokenExpected: true,
    })
    const claims = tokens.claims()
    if (!claims?.sub || !claims.iss) throw new UnauthorizedException()
    const token = random()
    const connection = await this.db.connect()
    try {
      await connection.query('BEGIN')
      // Serialize creation for this issuer/subject without linking accounts by email.
      await connection.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [JSON.stringify([claims.iss, claims.sub])])
      const found = await connection.query<{ user_id: string }>(
        'SELECT user_id FROM auth_identities WHERE issuer=$1 AND subject=$2', [claims.iss, claims.sub],
      )
      let userId = found.rows[0]?.user_id
      if (!userId) {
        userId = randomUUID()
        const email = claims.email_verified === true && typeof claims.email === 'string' ? claims.email : null
        await connection.query('INSERT INTO users(id,email) VALUES ($1,$2)', [userId, email])
        await connection.query('INSERT INTO auth_identities(issuer,subject,user_id) VALUES ($1,$2,$3)', [claims.iss, claims.sub, userId])
      }
      await connection.query(
        "INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES ($1,$2,now() + interval '7 days')", [hash(token), userId],
      )
      await connection.query('COMMIT')
    } catch (error) {
      await connection.query('ROLLBACK')
      throw error
    } finally {
      connection.release()
    }
    return token
  }

  async me(token?: string) {
    if (!token) throw new UnauthorizedException()
    const result = await this.db.query<{ id: string; email: string | null }>(
      'SELECT u.id,u.email FROM auth_sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now()', [hash(token)],
    )
    if (!result.rows[0]) throw new UnauthorizedException()
    return result.rows[0]
  }

  async logout(token?: string) {
    if (token) await this.db.query('DELETE FROM auth_sessions WHERE token_hash=$1', [hash(token)])
  }
}
