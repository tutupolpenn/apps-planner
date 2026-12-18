import test from 'node:test'
import assert from 'node:assert/strict'
import { GatewayStore } from '../src/infrastructure/memory/gatewayStore.js'

test('GatewayStore assigns UUID on save and clones on read and write', () => {
  const store = new GatewayStore()
  const input = { title: 'Periksa pompa', nested: { step: 1 } }
  const saved = store.save(input)

  assert.ok(saved.id, 'expected generated UUID id')

  // Mutating original input and returned copy must not mutate internal store
  input.title = 'Mutated input'
  saved.title = 'Mutated saved'
  saved.nested.step = 99

  const fetched = store.findById(saved.id)
  assert.equal(fetched.title, 'Periksa pompa')
  assert.equal(fetched.nested.step, 1)

  const all = store.getAll()
  assert.equal(all.length, 1)
  all[0].title = 'Mutated list item'

  assert.equal(store.findById(saved.id).title, 'Periksa pompa')
})
