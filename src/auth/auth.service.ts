import { Injectable, UnauthorizedException } from '@nestjs/common'
import { randomToken } from './auth-crypto.js'
import { AuthRepository } from './auth.repository.js'
import { GoogleOidcService } from './google-oidc.service.js'

export const providers = ['google'] as const
export type Provider = (typeof providers)[number]

export function isProvider(value: string): value is Provider {
  return providers.some((provider) => provider === value)
}

@Injectable()
export class AuthService {
  constructor(
    private readonly google: GoogleOidcService,
    private readonly repository: AuthRepository,
  ) {}

  async start(_provider: Provider) {
    const flow = await this.google.authorize()
    const binding = randomToken()
    await this.repository.createFlow(flow.state, binding, flow)
    return { url: flow.url, binding }
  }

  async callback(_provider: Provider, params: Record<string, unknown>, binding?: string) {
    if (typeof params.state !== 'string' || !binding) throw new UnauthorizedException()

    // Consume the flow atomically to prevent replay.
    const flow = await this.repository.consumeFlow(params.state, binding)
    if (!flow) throw new UnauthorizedException()

    const claims = await this.google.verify(params, flow, params.state)
    if (!claims?.sub || !claims.iss) throw new UnauthorizedException()

    const token = randomToken()
    await this.repository.createSession(
      {
        issuer: claims.iss,
        subject: claims.sub,
        email:
          claims.email_verified === true && typeof claims.email === 'string' ? claims.email : null,
      },
      token,
    )
    return token
  }

  async me(token?: string) {
    if (!token) throw new UnauthorizedException()
    const session = await this.repository.findSession(token)
    if (!session) throw new UnauthorizedException()
    return session
  }

  async logout(token?: string) {
    if (token) await this.repository.deleteSession(token)
  }
}
