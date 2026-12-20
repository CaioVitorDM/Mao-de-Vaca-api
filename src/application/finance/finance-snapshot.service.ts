import { Inject, Injectable } from '@nestjs/common'
import type { FinanceRepository, FinanceSnapshot } from '../../domain/finance.js'
import { FINANCE_REPOSITORY } from './finance-repository.token.js'

@Injectable()
export class FinanceSnapshotService {
  constructor(@Inject(FINANCE_REPOSITORY) private readonly repository: FinanceRepository) {}

  load(userId: string) {
    return this.repository.load(userId)
  }

  save(userId: string, snapshot: FinanceSnapshot) {
    return this.repository.save(userId, snapshot)
  }
}
