import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common'
import type { Request } from 'express'
import { AuthService } from '../auth/auth.service.js'
import { assertSameOrigin, sessionToken } from '../auth/auth.controller.js'

export type AuthenticatedRequest = Request & { userId: string }

@Injectable()
export class FinanceGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>()
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) assertSameOrigin(req)
    const user = await this.auth.me(sessionToken(req))
    req.userId = user.id
    return true
  }
}
