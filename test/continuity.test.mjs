import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createReader, firstBook, secondBook } from '../src/continuity.ts'

test('one digit clears the warning and only the changed book is read again', async () => {
  const check = createReader()
  const original = await check(firstBook, secondBook(14))
  assert.equal(original.verdict, 'review')
  assert.equal(original.calls, 2)
  const corrected = await check(firstBook, secondBook(10))
  assert.equal(corrected.verdict, 'clear')
  assert.equal(corrected.calls, 1)
  assert.equal(corrected.first, original.first)
  assert.equal(corrected.second.passage, secondBook(10))
  const replay = await check(firstBook, secondBook(10))
  assert.equal(replay.calls, 0)
  assert.equal(replay.totalCalls, 3)
})

test('a same-day event needs editorial judgment', async () => {
  const result = await createReader()(firstBook, secondBook(12))
  assert.equal(result.verdict, 'same-day')
})

test('revising book one invalidates the comparison without rereading book two', async () => {
  const check = createReader()
  await check(firstBook, secondBook(14))
  const next = await check(firstBook.replace('12', '17'), secondBook(14))
  assert.equal(next.verdict, 'clear')
  assert.equal(next.calls, 1)
})

test('an unrecognized date does not silently clear the warning', async () => {
  await assert.rejects(createReader()(firstBook, secondBook(31)), /needs review/)
})

test('a failed read is retried and completed work is retained', async () => {
  let fail = true
  const check = createReader(async (book, passage) => {
    if (book === 'second' && fail) {
      fail = false
      throw new Error('interrupted')
    }
    return { day: book === 'first' ? 12 : 14, passage }
  })
  await assert.rejects(check(firstBook, secondBook(14)), /interrupted/)
  const next = await check(firstBook, secondBook(14))
  assert.equal(next.calls, 1)
  assert.equal(next.verdict, 'review')
})

test('out-of-order completion cannot bring back an obsolete warning', async () => {
  const pending = Promise.withResolvers()
  const check = createReader(async (book, passage) => {
    if (passage === secondBook(14)) return pending.promise
    return { day: book === 'first' ? 12 : 10, passage }
  })
  const old = check(firstBook, secondBook(14))
  const current = await check(firstBook, secondBook(10))
  pending.resolve({ day: 14, passage: secondBook(14) })
  assert.equal(await old, null)
  assert.equal(current.verdict, 'clear')
  assert.equal(current.totalCalls, 3)
})
