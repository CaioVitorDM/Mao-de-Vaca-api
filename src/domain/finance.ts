export type Transaction = {
  id: string
  name: string
  date: string
  value: number
  kind: 'Despesa' | 'Receita'
  category: string
  ruleId?: string
  paymentKey?: string
}

export type Recurrence = Pick<Transaction, 'id' | 'kind' | 'name' | 'value' | 'category'> & {
  series?: string
  start: string
  until?: string
}

export type Asset = { id: string; name: string; ticker: string; type: string; invested: number }

export type Contribution = { id: string; assetId: string; date: string; amount: number }
export type PortfolioValuation = { month: string; value: number }

export type FinanceSnapshot = {
  transactions: Transaction[]
  rules: Recurrence[]
  assets: Asset[]
  paid: string[]
  contributions?: Contribution[]
  valuations?: PortfolioValuation[]
}

export interface FinanceRepository {
  load(userId: string): Promise<FinanceSnapshot>
  save(userId: string, snapshot: FinanceSnapshot): Promise<void>
  update(
    userId: string,
    change: (snapshot: FinanceSnapshot) => FinanceSnapshot | Promise<FinanceSnapshot>,
  ): Promise<FinanceSnapshot>
}
