import { Injectable, ServiceUnavailableException } from '@nestjs/common'
import * as oidc from 'openid-client'

@Injectable()
export class GoogleOidcService {
  private origin() {
    const raw = process.env.PUBLIC_ORIGIN
    if (!raw) throw new ServiceUnavailableException('Authentication is not configured')

    const url = new URL(raw)
    const localHttp =
      process.env.NODE_ENV !== 'production' &&
      url.hostname === 'localhost' &&
      url.protocol === 'http:'

    if (url.origin !== raw || (url.protocol !== 'https:' && !localHttp)) {
      throw new ServiceUnavailableException('Invalid public origin')
    }
    return raw
  }

  private async configuration() {
    const clientId = process.env.GOOGLE_CLIENT_ID
    const secret = process.env.GOOGLE_CLIENT_SECRET
    if (!clientId || !secret) {
      throw new ServiceUnavailableException('Google authentication is not configured')
    }

    const config = await oidc.discovery(new URL('https://accounts.google.com'), clientId, secret)
    oidc.enableNonRepudiationChecks(config)
    return config
  }

  async authorize() {
    const redirectUri = `${this.origin()}/api/v1/auth/google/callback`
    const config = await this.configuration()
    const state = oidc.randomState()
    const nonce = oidc.randomNonce()
    const verifier = oidc.randomPKCECodeVerifier()
    const url = oidc.buildAuthorizationUrl(config, {
      redirect_uri: redirectUri,
      scope: 'openid email profile',
      state,
      nonce,
      code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
      code_challenge_method: 'S256',
    })
    return { url: url.href, state, nonce, verifier }
  }

  async verify(
    params: Record<string, unknown>,
    flow: { nonce: string; verifier: string },
    state: string,
  ) {
    const url = new URL(`${this.origin()}/api/v1/auth/google/callback`)
    for (const [key, value] of Object.entries(params)) {
      if (typeof value === 'string') url.searchParams.set(key, value)
    }

    const tokens = await oidc.authorizationCodeGrant(await this.configuration(), url, {
      pkceCodeVerifier: flow.verifier,
      expectedState: state,
      expectedNonce: flow.nonce,
      idTokenExpected: true,
    })
    return tokens.claims()
  }
}
