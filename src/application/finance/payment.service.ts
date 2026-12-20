import { Inject, Injectable } from '@nestjs/common'
import type { FinanceRepository } from '../../domain/finance.js'
import { FINANCE_REPOSITORY } from './finance-repository.token.js'

@Injectable()
export class PaymentService {
  constructor(@Inject(FINANCE_REPOSITORY) private readonly repository: FinanceRepository) {}

  setPaid(userId: string, key: string, paid: boolean) {
    return this.repository.update(userId, (snapshot) => ({
      ...snapshot,
      paid: paid
        ? [...new Set([...snapshot.paid, key])]
        : snapshot.paid.filter((value) => value !== key),
    }))
  }
}
