import {
  HISTORY_LIMIT,
  parseDraft,
  parseSnapshots,
  sameDraft,
  type Archive,
  type Snapshot,
} from '../workspace.ts'

const key = 'one-digit-edit.demo.v1'

export function createDemoArchive(storage: Storage): Archive {
  function list(): Snapshot[] {
    const raw = storage.getItem(key)
    return raw === null ? [] : parseSnapshots(JSON.parse(raw))
  }

  return {
    async list() {
      return list()
    },
    async save(input) {
      const draft = parseDraft(input)
      if (!draft) throw new TypeError()
      const existing = list()
      if (existing[0] && sameDraft(existing[0], draft)) return existing
      const createdAt = new Date().toISOString()
      const id = crypto.randomUUID()
      const rows = [{ ...draft, id, createdAt }, ...existing].slice(0, HISTORY_LIMIT)
      storage.setItem(key, JSON.stringify(rows))
      return rows
    },
    async reset() {
      storage.removeItem(key)
      return []
    },
  }
}
