import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ConflictException, NotFoundException } from '@nestjs/common'
import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'
import { FinanceSnapshotService } from '../src/application/finance/finance-snapshot.service.js'
import { FinanceCollectionService } from '../src/application/finance/finance-collection.service.js'
import { PaymentService } from '../src/application/finance/payment.service.js'
import { FinanceSnapshotDto } from '../src/presentation/dto/finance-snapshot.dto.js'
import type { FinanceRepository, FinanceSnapshot } from '../src/domain/finance.js'

const empty = (): FinanceSnapshot => ({ transactions: [], rules: [], assets: [], paid: [] })
const transaction = {
  id: 't1',
  name: 'Salário',
  date: '2025-01-01',
  value: 100,
  kind: 'Receita' as const,
  category: 'Salário',
}

class MemoryRepository implements FinanceRepository {
  data = new Map<string, FinanceSnapshot>()
  async load(id: string) {
    return this.data.get(id) ?? empty()
  }
  async save(id: string, value: FinanceSnapshot) {
    this.data.set(id, value)
  }
  async update(
    id: string,
    change: (s: FinanceSnapshot) => FinanceSnapshot | Promise<FinanceSnapshot>,
  ) {
    const next = await change(await this.load(id))
    await this.save(id, next)
    return next
  }
}

test('operações isolam dados por usuário e detectam conflitos', async () => {
  const repository = new MemoryRepository()
  const service = new FinanceCollectionService(repository)
  const snapshots = new FinanceSnapshotService(repository)
  await service.change('a', 'transactions', 'create', transaction.id, transaction)
  assert.equal((await snapshots.load('a')).transactions.length, 1)
  assert.equal((await snapshots.load('b')).transactions.length, 0)
  await assert.rejects(
    service.change('a', 'transactions', 'create', transaction.id, transaction),
    ConflictException,
  )
  await assert.rejects(
    service.change('b', 'transactions', 'delete', transaction.id),
    NotFoundException,
  )
  await service.change('a', 'transactions', 'delete', transaction.id)
  assert.equal((await snapshots.load('a')).transactions.length, 0)
})

test('pagamentos são idempotentes', async () => {
  const repository = new MemoryRepository()
  const service = new PaymentService(repository)
  const snapshots = new FinanceSnapshotService(repository)
  await service.setPaid('a', 'rent-2025-01', true)
  await service.setPaid('a', 'rent-2025-01', true)
  assert.deepEqual((await snapshots.load('a')).paid, ['rent-2025-01'])
  await service.setPaid('a', 'rent-2025-01', false)
  assert.deepEqual((await snapshots.load('a')).paid, [])
})

test('DTO rejeita datas inválidas e valores negativos', async () => {
  const dto = plainToInstance(FinanceSnapshotDto, {
    ...empty(),
    transactions: [{ ...transaction, date: '2025-02-30', value: -1 }],
  })
  assert.ok((await validate(dto)).length > 0)
  const valid = plainToInstance(FinanceSnapshotDto, { ...empty(), transactions: [transaction] })
  assert.equal((await validate(valid)).length, 0)
})
