import { createInvestmentContributions } from './009-create-investment-contributions.js'
import { createPortfolioValuations } from './010-create-portfolio-valuations.js'
import { createUsers } from './001-create-users.js'
import { createAuthIdentities } from './002-create-auth-identities.js'
import { createAuthSessions } from './003-create-auth-sessions.js'
import { createAuthFlows } from './004-create-auth-flows.js'
import { createFinanceTransactions } from './005-create-finance-transactions.js'
import { createFinanceRules } from './006-create-finance-rules.js'
import { createFinanceAssets } from './007-create-finance-assets.js'
import { createFinancePayments } from './008-create-finance-payments.js'

export type Migration = {
  id: string
  sql: string
  coveredBy?: string[]
}

// Execution order follows table dependencies. Legacy IDs cover the original schemas.
export const migrations: Migration[] = [
  createUsers,
  createAuthIdentities,
  createAuthSessions,
  createAuthFlows,
  createFinanceTransactions,
  createFinanceRules,
  createFinanceAssets,
  createFinancePayments,
  createInvestmentContributions,
  createPortfolioValuations,
]

export function pendingMigrations(applied: ReadonlySet<string>): Migration[] {
  return migrations.filter(
    (migration) =>
      !applied.has(migration.id) && !migration.coveredBy?.some((id) => applied.has(id)),
  )
}
