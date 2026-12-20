import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common'
import type { Asset, FinanceRepository, FinanceSnapshot } from '../../domain/finance.js'
import { recordAssetContribution } from './asset-contribution.js'
import { FINANCE_REPOSITORY } from './finance-repository.token.js'

type Collection = 'transactions' | 'rules' | 'assets'
type Item = FinanceSnapshot[Collection][number]

@Injectable()
export class FinanceCollectionService {
  constructor(@Inject(FINANCE_REPOSITORY) private readonly repository: FinanceRepository) {}

  async list(userId: string, collection: Collection) {
    return (await this.repository.load(userId))[collection]
  }

  async change(
    userId: string,
    collection: Collection,
    action: 'create' | 'replace' | 'delete',
    id: string,
    item?: Item,
  ) {
    return this.repository.update(userId, (snapshot) => {
      const items: Item[] = snapshot[collection]
      const exists = items.some((entry) => entry.id === id)

      if (action === 'create' && exists) throw new ConflictException('ID already exists')
      if (action !== 'create' && !exists) throw new NotFoundException()
      if (collection === 'assets' && action === 'create') {
        return recordAssetContribution(snapshot, item as Asset)
      }

      const next =
        action === 'create'
          ? [...items, item!]
          : action === 'delete'
            ? items.filter((entry) => entry.id !== id)
            : items.map((entry) => (entry.id === id ? item! : entry))

      return { ...snapshot, [collection]: next }
    })
  }
}
