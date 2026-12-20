import { test } from 'node:test'
import assert from 'node:assert/strict'
import { categoryCatalog } from '../src/domain/categories.js'

test('catálogo inclui as categorias financeiras da SPA sem duplicatas', () => {
  const { expense, income } = categoryCatalog()
  assert.equal(new Set(expense).size, expense.length)
  for (const category of [
    'Cuidados pessoais',
    'Telefonia',
    'Esportes',
    'Assinaturas',
    'Impostos e taxas',
    'Família',
    'Cartão de crédito',
    'Reserva financeira',
  ]) {
    assert.ok((expense as readonly string[]).includes(category))
  }
  assert.ok(income.includes('Salário'))
})
