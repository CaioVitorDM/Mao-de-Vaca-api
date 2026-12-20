import { Controller, Get, Module } from '@nestjs/common'
import { DatabaseModule } from './database.js'
import { AuthModule } from './auth/auth.module.js'
import { FinanceService, FINANCE_REPOSITORY } from './application/finance.service.js'
import { PostgresFinanceRepository } from './infrastructure/persistence/postgres-finance.repository.js'
import { FinanceController } from './presentation/finance.controller.js'
import { FinanceGuard } from './presentation/finance.guard.js'

@Controller('api/v1')
class HealthController {
  @Get('health')
  health() { return { status: 'ok' } }
}

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [FinanceController, HealthController],
  providers: [
    FinanceService, FinanceGuard,
    { provide: FINANCE_REPOSITORY, useClass: PostgresFinanceRepository },
  ],
})
export class AppModule {}
