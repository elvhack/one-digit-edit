import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createReader, readDay } from '../src/lib/continuity.ts'
import fixtures from '../src/lib/demo/fixtures.json' with { type: 'json' }
import { parseDraft, validDate } from '../src/lib/workspace.ts'

const { initial, alternate, correction } = fixtures
const corrected = { ...initial, pickupDate: correction }

test('one digit clears the warning and a replay reuses both passages', async () => {
  const check = createReader()
  assert.deepEqual(await check(initial), {
    verdict: 'review',
    difference: 2,
    calls: 2,
    totalCalls: 2,
  })
  assert.deepEqual(await check(corrected), {
    verdict: 'clear',
    difference: -2,
    calls: 1,
    totalCalls: 3,
  })
  assert.deepEqual(await check(corrected), {
    verdict: 'clear',
    difference: -2,
    calls: 0,
    totalCalls: 3,
  })
})

test('a same-day event still needs editorial judgment', async () => {
  const result = await createReader()({ ...initial, pickupDate: initial.deathDate })
  assert.equal(result.verdict, 'sameDay')
  assert.equal(result.difference, 0)
  assert.equal(result.calls, 2)
})

test('revising book one updates the comparison without rereading book two', async () => {
  const check = createReader()
  await check(initial)
  const next = await check({ ...initial, deathDate: '2024-06-17' })
  assert.equal(next.verdict, 'clear')
  assert.equal(next.difference, -3)
  assert.equal(next.calls, 1)
})

test('renaming the character updates both passages and preserves the dates', async () => {
  const passages = []
  const check = createReader((passage) => {
    passages.push(passage)
    return readDay(passage)
  })
  await check(initial)
  const result = await check({ ...initial, character: alternate })
  assert.deepEqual(passages.slice(2), [
    { book: 'first', character: alternate, date: initial.deathDate },
    { book: 'second', character: alternate, date: initial.pickupDate },
  ])
  assert.equal(result.calls, 2)
  assert.equal(result.verdict, 'review')
  assert.equal((await check(initial)).calls, 0)
})

test('invalid calendar dates fail before reading either passage', async () => {
  const check = createReader()
  for (const date of ['2024-06-31', '1900-02-29', '0000-01-01', '2024-6-10', '2024-06-10T00:00Z']) {
    assert.equal(validDate(date), false, date)
    await assert.rejects(check({ ...initial, pickupDate: date }), RangeError)
  }
  await assert.rejects(check({ ...initial, deathDate: '2024-13-01' }), RangeError)
  assert.equal((await check(initial)).totalCalls, 2)
})

test('calendar differences count leap days and cross year boundaries', async () => {
  const check = createReader()
  assert.equal(validDate('2000-02-29'), true)
  const leap = await check({ ...initial, deathDate: '2024-02-28', pickupDate: '2024-03-01' })
  assert.equal(leap.difference, 2)
  const year = await check({ ...initial, deathDate: '2025-01-01', pickupDate: '2024-12-31' })
  assert.equal(year.difference, -1)
})

test('names accept accents and punctuation, excluding blank and oversized values', () => {
  const draft = { ...initial, character: 'Éléonore D’Arcy-Lévy' }
  assert.deepEqual(parseDraft({ ...draft, character: ' ' + draft.character + ' ' }), draft)
  for (const character of ['', '  ', '<div>', 'A'.repeat(65), null]) {
    assert.equal(parseDraft({ ...initial, character }), null)
  }
})

test('a failed read is retried and completed work is retained', async () => {
  let fail = true
  const check = createReader(async (passage) => {
    if (passage.book === 'second' && fail) {
      fail = false
      throw new Error('interrupted')
    }
    return readDay(passage)
  })
  await assert.rejects(check(initial), /interrupted/)
  const next = await check(initial)
  assert.equal(next.calls, 1)
  assert.equal(next.verdict, 'review')
  assert.equal(next.totalCalls, 3)
})

test('out-of-order completion cannot bring back an obsolete warning', async () => {
  const pending = Promise.withResolvers()
  const check = createReader((passage) =>
    passage.date === initial.pickupDate ? pending.promise : readDay(passage),
  )
  const old = check(initial)
  const current = await check(corrected)
  pending.resolve(
    await readDay({ book: 'second', character: initial.character, date: initial.pickupDate }),
  )
  assert.equal(await old, null)
  assert.equal(current.verdict, 'clear')
  assert.equal(current.totalCalls, 3)
})

test('overlapping checks share in-flight work and ignore a stale failure', async () => {
  const first = Promise.withResolvers()
  const second = Promise.withResolvers()
  const check = createReader((passage) => {
    if (passage.book === 'first') return first.promise
    return passage.date === initial.pickupDate ? second.promise : readDay(passage)
  })
  const old = check(initial)
  const current = check(corrected)
  second.reject(new Error('interrupted'))
  assert.equal(await old, null)
  first.resolve(
    await readDay({ book: 'first', character: initial.character, date: initial.deathDate }),
  )
  const result = await current
  assert.equal(result.calls, 1)
  assert.equal(result.totalCalls, 3)
  assert.equal(result.verdict, 'clear')
})
