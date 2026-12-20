import { Inject, Injectable } from '@nestjs/common'
import type { Pool, PoolClient } from 'pg'
import { DB_POOL } from '../../database.js'
import type {
  Asset,
  Contribution,
  FinanceRepository,
  FinanceSnapshot,
  Recurrence,
  Transaction,
} from '../../domain/finance.js'

@Injectable()
export class PostgresFinanceRepository implements FinanceRepository {
  constructor(@Inject(DB_POOL) private readonly pool: Pool) {}

  private async locked<T>(
    userId: string,
    operation: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      // Serialize reads and writes for this user across API instances.
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [userId])
      const result = await operation(client)
      await client.query('COMMIT')
      return result
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }

  private async read(client: PoolClient, userId: string): Promise<FinanceSnapshot> {
    const transactions = await client.query<
      Omit<Transaction, 'value' | 'ruleId' | 'paymentKey'> & {
        value: string
        ruleId: string | null
        paymentKey: string | null
      }
    >(
      `SELECT id, name, to_char(date, 'YYYY-MM-DD') AS date, value, kind, category,
       rule_id AS "ruleId", payment_key AS "paymentKey" FROM finance_transactions WHERE user_id = $1 ORDER BY position`,
      [userId],
    )
    const rules = await client.query<
      Omit<Recurrence, 'value' | 'series' | 'until'> & {
        value: string
        series: string | null
        until: string | null
      }
    >(
      `SELECT id, name, value, kind, category, series, to_char(start_date, 'YYYY-MM-DD') AS start,
       until_month AS until FROM finance_rules WHERE user_id = $1 ORDER BY position`,
      [userId],
    )
    const assets = await client.query<Omit<Asset, 'invested'> & { invested: string }>(
      'SELECT id, name, ticker, type, invested FROM finance_assets WHERE user_id = $1 ORDER BY position',
      [userId],
    )
    const paid = await client.query<{ payment_key: string }>(
      'SELECT payment_key FROM finance_paid WHERE user_id = $1 ORDER BY payment_key',
      [userId],
    )
    const contributions = await client.query<Omit<Contribution, 'amount'> & { amount: string }>(
      `SELECT id, asset_id AS "assetId", to_char(date, 'YYYY-MM-DD') AS date, amount
       FROM investment_contributions WHERE user_id=$1 ORDER BY date, id`,
      [userId],
    )
    const valuations = await client.query<{ month: string; value: string }>(
      'SELECT month, value FROM portfolio_valuations WHERE user_id=$1 ORDER BY month',
      [userId],
    )
    return {
      transactions: transactions.rows.map(({ value, ruleId, paymentKey, ...row }) => ({
        ...row,
        value: Number(value),
        ...(ruleId ? { ruleId } : {}),
        ...(paymentKey ? { paymentKey } : {}),
      })),
      rules: rules.rows.map(({ value, series, until, ...row }) => ({
        ...row,
        value: Number(value),
        ...(series ? { series } : {}),
        ...(until ? { until } : {}),
      })),
      assets: assets.rows.map((row) => ({ ...row, invested: Number(row.invested) })),
      paid: paid.rows.map((row) => row.payment_key),
      contributions: contributions.rows.map((row) => ({ ...row, amount: Number(row.amount) })),
      valuations: valuations.rows.map((row) => ({ ...row, value: Number(row.value) })),
    }
  }

  private async write(
    client: PoolClient,
    userId: string,
    snapshot: FinanceSnapshot,
  ): Promise<void> {
    for (const table of [
      'finance_transactions',
      'finance_rules',
      'finance_assets',
      'finance_paid',
    ]) {
      await client.query(`DELETE FROM ${table} WHERE user_id = $1`, [userId])
    }
    for (const [position, t] of snapshot.transactions.entries()) {
      await client.query(
        `INSERT INTO finance_transactions
        (user_id,id,name,date,value,kind,category,rule_id,payment_key,position)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          userId,
          t.id,
          t.name,
          t.date,
          t.value,
          t.kind,
          t.category,
          t.ruleId ?? null,
          t.paymentKey ?? null,
          position,
        ],
      )
    }
    for (const [position, r] of snapshot.rules.entries()) {
      await client.query(
        `INSERT INTO finance_rules
        (user_id,id,name,value,kind,category,series,start_date,until_month,position)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          userId,
          r.id,
          r.name,
          r.value,
          r.kind,
          r.category,
          r.series ?? null,
          r.start,
          r.until ?? null,
          position,
        ],
      )
    }
    for (const [position, a] of snapshot.assets.entries()) {
      await client.query(
        `INSERT INTO finance_assets (user_id,id,name,ticker,type,invested,position)
        VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [userId, a.id, a.name, a.ticker, a.type, a.invested, position],
      )
    }
    // Older clients omit these fields. Preserve their history in that case.
    if (snapshot.contributions) {
      await client.query('DELETE FROM investment_contributions WHERE user_id=$1', [userId])
      for (const c of snapshot.contributions) {
        await client.query(
          'INSERT INTO investment_contributions(user_id,id,asset_id,date,amount) VALUES ($1,$2,$3,$4,$5)',
          [userId, c.id, c.assetId, c.date, c.amount],
        )
      }
    }
    if (snapshot.valuations) {
      await client.query('DELETE FROM portfolio_valuations WHERE user_id=$1', [userId])
      for (const v of snapshot.valuations) {
        await client.query(
          'INSERT INTO portfolio_valuations(user_id,month,value) VALUES ($1,$2,$3)',
          [userId, v.month, v.value],
        )
      }
    }
    for (const key of new Set(snapshot.paid)) {
      await client.query('INSERT INTO finance_paid (user_id,payment_key) VALUES ($1,$2)', [
        userId,
        key,
      ])
    }
  }

  load(userId: string): Promise<FinanceSnapshot> {
    return this.locked(userId, (client) => this.read(client, userId))
  }

  save(userId: string, snapshot: FinanceSnapshot): Promise<void> {
    return this.locked(userId, (client) => this.write(client, userId, snapshot))
  }

  update(
    userId: string,
    change: (snapshot: FinanceSnapshot) => FinanceSnapshot | Promise<FinanceSnapshot>,
  ): Promise<FinanceSnapshot> {
    return this.locked(userId, async (client) => {
      const next = await change(await this.read(client, userId))
      await this.write(client, userId, next)
      return next
    })
  }
}
