// The passages are fictional. Only the two sample events are supported.
export const firstBook = 'Paul died on June 12, 2024. His watch was still running when I packed it away.'
export function secondBook(day: number) {
  return `On June ${day}, 2024, Paul picked his daughter up from school. She asked him what time it was.`
}

type Book = 'first' | 'second'
type Event = { day: number; passage: string }
type Extract = (book: Book, passage: string) => Promise<Event>
export type Report = {
  first: Event
  second: Event
  verdict: 'review' | 'same-day' | 'clear'
  calls: number
  totalCalls: number
}

// A deterministic stand-in makes cache behavior testable without an AI provider.
async function extract(book: Book, passage: string): Promise<Event> {
  const pattern = book === 'first'
    ? /^Paul died on June (\d{1,2}), 2024\./
    : /^On June (\d{1,2}), 2024, Paul picked his daughter up from school\./
  const day = Number(pattern.exec(passage)?.[1])
  if (!Number.isInteger(day) || day < 1 || day > 30) {
    throw new Error('Unsupported passage. A missing date needs review.')
  }
  return { day, passage }
}

// Each instance belongs to one open series. No shared or persistent text cache.
export function createReader(read: Extract = extract) {
  const cache = new Map<string, Promise<Event>>()
  let totalCalls = 0
  let latest = 0

  function get(book: Book, passage: string) {
    const key = JSON.stringify([book, passage])
    const existing = cache.get(key)
    if (existing) return existing
    totalCalls++
    const pending = read(book, passage).catch(error => {
      cache.delete(key) // A failed extraction must remain retryable.
      throw error
    })
    cache.set(key, pending)
    return pending
  }

  return async function check(firstText: string, secondText: string): Promise<Report | null> {
    const request = ++latest
    const before = totalCalls
    const passages = [get('first', firstText), get('second', secondText)] as const
    const calls = totalCalls - before
    try {
      const [first, second] = await Promise.all(passages)
      // Recompute the comparison even if both extractions came from cache.
      if (request !== latest) return null
      const verdict = second.day > first.day ? 'review'
        : second.day === first.day ? 'same-day' : 'clear'
      return { first, second, verdict, calls, totalCalls }
    } catch (error) {
      if (request !== latest) return null
      throw error
    }
  }
}
