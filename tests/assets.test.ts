import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addAssetContribution } from '../src/domain/assets.js'

test('aportes acumulam por código sem duplicar posições', () => {
  const original = { id: '1', ticker: 'ITUB4', name: 'Itaú', type: 'Ação', invested: 100.1 }
  const aporte = { id: '2', ticker: ' itub4 ', name: 'Itaú', type: 'Ação', invested: 50.2 }
  assert.deepEqual(addAssetContribution([original], aporte), [{ ...original, invested: 150.3 }])
  assert.equal(addAssetContribution([], aporte)[0].ticker, 'ITUB4')
})

test('consolida posições duplicadas ao receber novo aporte', () => {
  const first = { id: '1', ticker: 'ITUB4', name: 'Itaú', type: 'Ação', invested: 100 }
  const second = { ...first, id: '2', invested: 50 }
  assert.deepEqual(addAssetContribution([first, second], { ...first, id: '3', invested: 25 }), [
    { ...first, invested: 175 },
  ])
})
