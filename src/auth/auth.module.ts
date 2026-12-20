import { Module } from '@nestjs/common'
import { AuthController } from './auth.controller.js'
import { AuthRepository } from './auth.repository.js'
import { AuthService } from './auth.service.js'
import { GoogleOidcService } from './google-oidc.service.js'

@Module({
  controllers: [AuthController],
  providers: [AuthService, AuthRepository, GoogleOidcService],
  exports: [AuthService],
})
export class AuthModule {}
