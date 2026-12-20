import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ConflictException, NotFoundException } from '@nestjs/common'
import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'
import { FinanceService } from '../src/application/finance.service.js'
import { FinanceSnapshotDto } from '../src/presentation/finance.dto.js'
import type { FinanceRepository, FinanceSnapshot } from '../src/domain/finance.js'

const empty = (): FinanceSnapshot => ({ transactions: [], rules: [], assets: [], paid: [] })
const transaction = { id: 't1', name: 'Salário', date: '2025-01-01', value: 100, kind: 'Receita' as const, category: 'Salário' }

class MemoryRepository implements FinanceRepository {
  data = new Map<string, FinanceSnapshot>()
  async load(id: string) { return this.data.get(id) ?? empty() }
  async save(id: string, value: FinanceSnapshot) { this.data.set(id, value) }
  async update(id: string, change: (s: FinanceSnapshot) => FinanceSnapshot | Promise<FinanceSnapshot>) {
    const next = await change(await this.load(id))
    await this.save(id, next)
    return next
  }
}

test('operações isolam dados por usuário e detectam conflitos', async () => {
  const service = new FinanceService(new MemoryRepository())
  await service.change('a', 'transactions', 'create', transaction.id, transaction)
  assert.equal((await service.load('a')).transactions.length, 1)
  assert.equal((await service.load('b')).transactions.length, 0)
  await assert.rejects(service.change('a', 'transactions', 'create', transaction.id, transaction), ConflictException)
  await assert.rejects(service.change('b', 'transactions', 'delete', transaction.id), NotFoundException)
  await service.change('a', 'transactions', 'delete', transaction.id)
  assert.equal((await service.load('a')).transactions.length, 0)
})

test('pagamentos são idempotentes', async () => {
  const service = new FinanceService(new MemoryRepository())
  await service.payment('a', 'rent-2025-01', true)
  await service.payment('a', 'rent-2025-01', true)
  assert.deepEqual((await service.load('a')).paid, ['rent-2025-01'])
  await service.payment('a', 'rent-2025-01', false)
  assert.deepEqual((await service.load('a')).paid, [])
})

test('DTO rejeita datas inválidas e valores negativos', async () => {
  const dto = plainToInstance(FinanceSnapshotDto, { ...empty(), transactions: [{ ...transaction, date: '2025-02-30', value: -1 }] })
  assert.ok((await validate(dto)).length > 0)
  const valid = plainToInstance(FinanceSnapshotDto, { ...empty(), transactions: [transaction] })
  assert.equal((await validate(valid)).length, 0)
})
