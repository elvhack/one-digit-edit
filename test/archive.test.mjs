import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createDemoArchive } from '../src/lib/demo/archive.ts'
import fixtures from '../src/lib/demo/fixtures.json' with { type: 'json' }
import { parseSnapshots } from '../src/lib/workspace.ts'

const { initial, alternate } = fixtures
const renamed = { ...initial, character: alternate }

function memoryStorage() {
  const data = new Map()
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
    corrupt(raw) {
      const [key] = data.keys()
      data.set(key, raw)
    },
  }
}

test('history survives reopening and only consecutive duplicates are ignored', async () => {
  const storage = memoryStorage()
  const archive = createDemoArchive(storage)
  assert.deepEqual(await archive.list(), [])
  const first = await archive.save(initial)
  assert.deepEqual(await archive.save({ ...initial }), first)
  const [second] = await archive.save(renamed)
  const result = await archive.save(initial)
  assert.equal(result[0].character, initial.character)
  assert.deepEqual(result.slice(1), [second, ...first])
  assert.equal(new Set(result.map((row) => row.id)).size, 3)
  const reopened = createDemoArchive(storage)
  assert.deepEqual(await reopened.list(), result)
  assert.deepEqual(await reopened.save(initial), result)
})

test('invalid edits leave the stored history intact and names are trimmed before comparison', async () => {
  const archive = createDemoArchive(memoryStorage())
  const history = await archive.save(initial)
  await assert.rejects(archive.save({ ...initial, pickupDate: '2024-06-31' }), TypeError)
  await assert.rejects(archive.save({ ...initial, character: ' ' }), TypeError)
  assert.deepEqual(await archive.list(), history)
  assert.deepEqual(await archive.save({ ...initial, character: initial.character + ' ' }), history)
})

test('the 20 newest versions survive in descending order', async () => {
  const storage = memoryStorage()
  const archive = createDemoArchive(storage)
  const dates = Array.from({ length: 22 }, (_, i) => '2024-06-' + String(i + 1).padStart(2, '0'))
  for (const pickupDate of dates) await archive.save({ ...initial, pickupDate })
  const history = await createDemoArchive(storage).list()
  assert.equal(history.length, 20)
  assert.deepEqual(
    history.map((row) => row.pickupDate),
    dates.slice(2).reverse(),
  )
})

test('reset removes only this archive and works across browser sessions', async () => {
  const storage = memoryStorage()
  storage.setItem('language', 'fr')
  const archive = createDemoArchive(storage)
  await archive.save(initial)
  const otherSession = createDemoArchive(storage)
  assert.deepEqual(await otherSession.reset(), [])
  assert.deepEqual(await archive.list(), [])
  assert.equal(storage.getItem('language'), 'fr')
})

test('corrupt data is reported without being overwritten until reset', async () => {
  const storage = memoryStorage()
  const archive = createDemoArchive(storage)
  for (const raw of ['{', 'null', '[{}]', JSON.stringify([initial])]) {
    await archive.save(initial)
    storage.corrupt(raw)
    await assert.rejects(archive.list())
    await assert.rejects(archive.save(renamed))
    await assert.rejects(archive.list())
    assert.deepEqual(await archive.reset(), [])
    assert.deepEqual(await archive.list(), [])
  }
  const [restored] = await archive.save(renamed)
  assert.equal(restored.character, alternate)
})

test('snapshots reject invalid metadata, dates and oversized histories', () => {
  const row = { ...initial, id: '1', createdAt: '2024-07-14T08:30:00.000Z' }
  assert.deepEqual(parseSnapshots([row]), [row])
  for (const invalid of [{ id: 1 }, { createdAt: 'invalid' }, { pickupDate: '2024-02-31' }]) {
    assert.throws(() => parseSnapshots([row, { ...row, ...invalid }]), TypeError)
  }
  assert.throws(() => parseSnapshots(Array(21).fill(row)), TypeError)
})
