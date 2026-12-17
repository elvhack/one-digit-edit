import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { Client } from 'pg'
import { initializeDatabase } from '../db/init.ts'
import fixtures from '../src/lib/demo/fixtures.json' with { type: 'json' }
import { localDatabaseUrl, localProfile } from '../src/lib/server/local.ts'
import { listSnapshots, resetSnapshots, saveSnapshot } from '../src/lib/server/postgres.ts'
import { HISTORY_LIMIT, parseSnapshots } from '../src/lib/workspace.ts'

test('database connections stay local, including when a URL tries to override the host', () => {
  const url = 'postgresql://127.0.0.1:5432/postgres'
  assert.equal(localDatabaseUrl(url), url)
  for (const bad of ['', 'postgres://example.org/books', url + '?host=example.org']) {
    assert.throws(() => localDatabaseUrl(bad), /DATABASE_URL/)
  }
})

const adminUrl = process.env.TEST_DATABASE_URL
const skip = adminUrl ? false : 'npm run test:postgres starts an isolated PostgreSQL cluster'

test('PostgreSQL serializes saves and resets only the local history', { skip }, async (t) => {
  await initializeDatabase(adminUrl)
  process.env.DATABASE_URL = localDatabaseUrl(process.env.TEST_APP_DATABASE_URL ?? adminUrl)
  assert.deepEqual(await listSnapshots(), [], 'Use a dedicated database with empty history')

  const db = new Client({ connectionString: adminUrl })
  await db.connect()
  const other = randomUUID()
  const scope = [localProfile.accountId, other]
  t.after(async () => {
    try {
      await db.query('DELETE FROM editorial.snapshots WHERE workspace_id = $1', [other])
      await db.query('DELETE FROM editorial.memberships WHERE workspace_id = $1', [other])
      await db.query('DELETE FROM editorial.workspaces WHERE id = $1', [other])
    } finally {
      await db.end()
    }
  })
  await db.query('INSERT INTO editorial.workspaces VALUES ($1)', [other])
  await db.query('INSERT INTO editorial.memberships VALUES ($1, $2)', scope)
  const { initial: draft, alternate } = fixtures
  await db.query(
    `INSERT INTO editorial.snapshots
       (account_id, workspace_id, character_name, death_date, pickup_date)
     VALUES ($1, $2, $3, $4, $5)`,
    [...scope, alternate, draft.deathDate, draft.pickupDate],
  )
  assert.deepEqual(await listSnapshots(), [])

  const parallel = await Promise.all(Array.from({ length: 8 }, () => saveSnapshot(draft)))
  const first = parallel[0]
  assert.equal(first.length, 1)
  for (const result of parallel) assert.deepEqual(result, first)
  await initializeDatabase(adminUrl)
  assert.deepEqual(await listSnapshots(), first)

  // A failed INSERT must not leave the pooled connection in a failed transaction.
  await assert.rejects(saveSnapshot({ ...draft, deathDate: '2024-02-31' }), { code: '22008' })
  assert.deepEqual(await listSnapshots(), first)
  await saveSnapshot({ ...draft, character: "Anne d'Arcy" })
  const restored = await saveSnapshot(draft)
  assert.deepEqual(
    restored.map((row) => row.character),
    [draft.character, "Anne d'Arcy", draft.character],
  )
  assert.deepEqual(parseSnapshots(restored), restored)

  const dates = Array.from({ length: HISTORY_LIMIT }, (_, i) =>
    new Date(Date.UTC(2024, 6, i + 1)).toISOString().slice(0, 10),
  )
  for (const pickupDate of dates) await saveSnapshot({ ...draft, pickupDate })
  const saved = await listSnapshots()
  assert.deepEqual(
    saved.map((row) => row.pickupDate),
    dates.reverse(),
  )
  const count = async (workspace) => {
    const { rows } = await db.query(
      'SELECT count(*)::int AS total FROM editorial.snapshots WHERE account_id = $1 AND workspace_id = $2',
      [localProfile.accountId, workspace],
    )
    return rows[0].total
  }
  assert.equal(await count(localProfile.workspaceId), HISTORY_LIMIT)
  assert.deepEqual(await resetSnapshots(), [])
  assert.deepEqual(await listSnapshots(), [])
  assert.equal(await count(other), 1)
})
