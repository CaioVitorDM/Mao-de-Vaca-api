import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common'
import type { FinanceRepository, FinanceSnapshot } from '../domain/finance.js'

export const FINANCE_REPOSITORY = Symbol('FINANCE_REPOSITORY')
type Collection = 'transactions' | 'rules' | 'assets'
type Item = FinanceSnapshot[Collection][number]

@Injectable()
export class FinanceService {
  constructor(@Inject(FINANCE_REPOSITORY) private readonly repository: FinanceRepository) {}

  load(userId: string) { return this.repository.load(userId) }
  save(userId: string, snapshot: FinanceSnapshot) { return this.repository.save(userId, snapshot) }

  async list(userId: string, collection: Collection) {
    return (await this.load(userId))[collection]
  }

  async change(userId: string, collection: Collection, action: 'create' | 'replace' | 'delete', id: string, item?: Item) {
    return this.repository.update(userId, snapshot => {
      const items: Item[] = snapshot[collection]
      const exists = items.some(entry => entry.id === id)
      if (action === 'create' && exists) throw new ConflictException('ID already exists')
      if (action !== 'create' && !exists) throw new NotFoundException()
      const next = action === 'create' ? [...items, item!] : action === 'delete'
        ? items.filter(entry => entry.id !== id) : items.map(entry => entry.id === id ? item! : entry)
      return { ...snapshot, [collection]: next }
    })
  }

  async payment(userId: string, key: string, paid: boolean) {
    return this.repository.update(userId, snapshot => ({
      ...snapshot, paid: paid ? [...new Set([...snapshot.paid, key])] : snapshot.paid.filter(value => value !== key),
    }))
  }
}
