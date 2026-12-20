import { randomUUID } from 'node:crypto'
import { addAssetContribution, normalizeTicker } from '../../domain/assets.js'
import type { Asset, FinanceSnapshot } from '../../domain/finance.js'

export function recordAssetContribution(
  snapshot: FinanceSnapshot,
  contribution: Asset,
): FinanceSnapshot {
  const existing = snapshot.assets.find(
    (asset) => normalizeTicker(asset.ticker) === normalizeTicker(contribution.ticker),
  )

  return {
    ...snapshot,
    assets: addAssetContribution(snapshot.assets, contribution),
    contributions: [
      ...(snapshot.contributions ?? []),
      {
        id: randomUUID(),
        assetId: existing?.id ?? contribution.id,
        date: new Date().toISOString().slice(0, 10),
        amount: contribution.invested,
      },
    ],
  }
}
