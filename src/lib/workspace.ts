export type Draft = { character: string; deathDate: string; pickupDate: string }
export type Snapshot = Draft & { id: string; createdAt: string }
export type Mode = 'demo' | 'postgres'
export type Archive = {
  list(): Promise<Snapshot[]>
  save(draft: Draft): Promise<Snapshot[]>
  reset(): Promise<Snapshot[]>
}

export const HISTORY_LIMIT = 20
export const NAME_LIMIT = 64

export function sameDraft(a: Draft, b: Draft) {
  return a.character === b.character && a.deathDate === b.deathDate && a.pickupDate === b.pickupDate
}

export function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^(?!0000)\d{4}-\d\d-\d\d$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function parseDraft(input: unknown): Draft | null {
  if (!input || typeof input !== 'object') return null
  const { character, deathDate, pickupDate } = input as Partial<Draft>
  if (
    typeof character !== 'string' ||
    character.length > NAME_LIMIT ||
    !/^[\p{L}\p{M}][\p{L}\p{M} .’'-]*$/u.test(character.trim()) ||
    !validDate(deathDate) ||
    !validDate(pickupDate)
  )
    return null
  return { character: character.trim(), deathDate, pickupDate }
}

export function parseSnapshots(input: unknown): Snapshot[] {
  if (!Array.isArray(input) || input.length > HISTORY_LIMIT) throw new TypeError()
  return input.map((row) => {
    const draft = parseDraft(row)
    if (
      !draft ||
      typeof row.id !== 'string' ||
      typeof row.createdAt !== 'string' ||
      !Number.isFinite(Date.parse(row.createdAt))
    )
      throw new TypeError()
    return { ...draft, id: row.id, createdAt: row.createdAt }
  })
}
