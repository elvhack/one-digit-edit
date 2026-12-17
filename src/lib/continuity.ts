import { parseDraft, type Draft } from './workspace.ts'

type Book = 'first' | 'second'
type Passage = { book: Book; character: string; date: string }
type Read = (passage: Passage) => Promise<number>

export type Report = {
  difference: number
  verdict: 'review' | 'sameDay' | 'clear'
  calls: number
  totalCalls: number
}

// Each passage represents one calendar date, with no time of day or local offset.
export async function readDay({ date }: Passage) {
  return Date.parse(date) / 86_400_000
}

export function createReader(read: Read = readDay) {
  const cache = new Map<string, Promise<number>>()
  let totalCalls = 0
  let latest = 0

  function get(passage: Passage) {
    const key = JSON.stringify(passage)
    const existing = cache.get(key)
    if (existing) return existing
    totalCalls++
    const pending = read(passage).catch((error) => {
      cache.delete(key)
      throw error
    })
    cache.set(key, pending)
    return pending
  }

  return async function check(input: Draft): Promise<Report | null> {
    const request = ++latest
    const draft = parseDraft(input)
    if (!draft) throw new RangeError()
    const { character, deathDate, pickupDate } = draft
    const before = totalCalls
    const passages = [
      get({ book: 'first', character, date: deathDate }),
      get({ book: 'second', character, date: pickupDate }),
    ] as const
    const calls = totalCalls - before
    try {
      const [death, pickup] = await Promise.all(passages)
      if (request !== latest) return null
      const difference = pickup - death
      const verdict = difference > 0 ? 'review' : difference === 0 ? 'sameDay' : 'clear'
      return { verdict, difference, calls, totalCalls }
    } catch (error) {
      if (request !== latest) return null
      throw error
    }
  }
}
