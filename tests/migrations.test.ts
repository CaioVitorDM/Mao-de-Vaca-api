import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  migrations,
  pendingMigrations,
} from '../src/infrastructure/persistence/migrations/index.js'

test('banco novo executa uma migration por tabela', () => {
  assert.equal(pendingMigrations(new Set()).length, 10)
  assert.equal(new Set(migrations.map((m) => m.id)).size, migrations.length)
})

test('banco legado preserva migrations já aplicadas', () => {
  assert.deepEqual(
    pendingMigrations(new Set(['001-initial', '002-auth'])).map((m) => m.id),
    ['009-create-investment-contributions', '010-create-portfolio-valuations'],
  )
  assert.deepEqual(
    pendingMigrations(new Set(['001-initial'])).map((m) => m.id),
    [
      '002-create-auth-identities',
      '003-create-auth-sessions',
      '004-create-auth-flows',
      '009-create-investment-contributions',
      '010-create-portfolio-valuations',
    ],
  )
})

test('banco com migrations individuais executa apenas as faltantes', () => {
  const applied = new Set(migrations.slice(0, 4).map((m) => m.id))
  assert.deepEqual(
    pendingMigrations(applied).map((m) => m.id),
    [
      '005-create-finance-transactions',
      '006-create-finance-rules',
      '007-create-finance-assets',
      '008-create-finance-payments',
      '009-create-investment-contributions',
      '010-create-portfolio-valuations',
    ],
  )
})
