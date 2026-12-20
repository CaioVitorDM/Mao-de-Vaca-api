import { test } from 'node:test'
import assert from 'node:assert/strict'
import { databaseUrl } from '../src/database-config.js'

test('aceita URL JDBC PostgreSQL e credenciais separadas', () => {
  const url = new URL(
    databaseUrl({
      DATABASE_URL: 'jdbc:postgresql://localhost:5432/finance',
      POSTGRES_USER: 'app',
      POSTGRES_PASSWORD: 'a@b',
    }),
  )
  assert.equal(url.protocol, 'postgresql:')
  assert.equal(url.username, 'app')
  assert.equal(decodeURIComponent(url.password), 'a@b')
})

test('preserva credenciais da URL e rejeita configuração inválida', () => {
  const url = new URL(
    databaseUrl({ DATABASE_URL: 'postgresql://app:pass@localhost/db', POSTGRES_USER: 'other' }),
  )
  assert.equal(url.username, 'app')
  assert.throws(() => databaseUrl({}), /DATABASE_URL is required/)
  assert.throws(() => databaseUrl({ DATABASE_URL: 'mysql://localhost/db' }), /PostgreSQL/)
})
