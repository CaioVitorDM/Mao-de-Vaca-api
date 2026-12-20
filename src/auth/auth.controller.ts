import { BadRequestException, Controller, ForbiddenException, Get, Param, Post, Req, Res, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common'
import type { Request, Response, CookieOptions } from 'express'
import { AuthService, isProvider } from './auth.service.js'

const production = process.env.NODE_ENV === 'production'
const sessionName = production ? '__Host-session' : 'session'
const flowName = production ? '__Host-oidc-flow' : 'oidc-flow'
const sessionOptions: CookieOptions = { httpOnly: true, secure: production, sameSite: 'lax', path: '/' }
function cookie(req: Request, name: string): string | undefined {
  const matches = (req.headers.cookie ?? '').split(';').map(part => part.trim()).filter(part => part.startsWith(name + '='))
  if (matches.length !== 1) return undefined
  const value = matches[0].slice(name.length + 1)
  return /^[A-Za-z0-9_-]{43}$/.test(value) ? value : undefined
}
export function sessionToken(req: Request) { return cookie(req, sessionName) }
export function assertSameOrigin(req: Request) {
  const origin = process.env.PUBLIC_ORIGIN
  if (!origin || req.get('origin') !== origin) throw new ForbiddenException()
}

@Controller('api/v1/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('me')
  me(@Req() req: Request) { return this.auth.me(sessionToken(req)) }

  @Post('logout')
  async logout(@Req() req: Request, @Res() res: Response) {
    assertSameOrigin(req)
    await this.auth.logout(sessionToken(req))
    res.clearCookie(sessionName, sessionOptions).status(204).end()
  }

  @Get(':provider')
  async start(@Param('provider') provider: string, @Res() res: Response) {
    if (!isProvider(provider)) throw new BadRequestException()
    const { url, binding } = await this.auth.start(provider)
    // Apple posts its callback cross-site and requires SameSite=None over HTTPS.
    const apple = provider === 'apple'
    if (apple && !production && !process.env.PUBLIC_ORIGIN?.startsWith('https://')) {
      throw new ServiceUnavailableException('Apple requires HTTPS')
    }
    res.cookie(flowName, binding, { ...sessionOptions, sameSite: apple ? 'none' : 'lax', secure: production || apple, maxAge: 600_000 })
    res.set('Cache-Control', 'no-store').redirect(302, url)
  }

  @Get(':provider/callback')
  async callbackGet(@Param('provider') provider: string, @Req() req: Request, @Res() res: Response) {
    return this.finish(provider, req.query, req, res)
  }

  @Post(':provider/callback')
  async callbackPost(@Param('provider') provider: string, @Req() req: Request, @Res() res: Response) {
    return this.finish(provider, req.body, req, res)
  }

  private async finish(provider: string, params: unknown, req: Request, res: Response) {
    if (!isProvider(provider) || !params || typeof params !== 'object' || Array.isArray(params)) throw new UnauthorizedException()
    let token: string
    try {
      token = await this.auth.callback(provider, params as Record<string, unknown>, cookie(req, flowName))
    } catch {
      throw new UnauthorizedException('Authentication failed')
    }
    res.clearCookie(flowName, { ...sessionOptions, secure: production || provider === 'apple', sameSite: provider === 'apple' ? 'none' : 'lax' })
    res.cookie(sessionName, token, { ...sessionOptions, maxAge: 7 * 24 * 60 * 60 * 1000 })
    res.set('Cache-Control', 'no-store').redirect(303, '/')
  }
}
