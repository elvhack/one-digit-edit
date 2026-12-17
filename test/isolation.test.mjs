import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

const db = new PGlite()

before(async () => {
  await db.exec(await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8'))
  await db.exec(await readFile(new URL('../db/snapshots.sql', import.meta.url), 'utf8'))
  await db.exec(`
    INSERT INTO editorial.accounts VALUES ('alice'), ('bob'), ('eve');
    INSERT INTO editorial.workspaces VALUES ('north'), ('south');
    INSERT INTO editorial.memberships VALUES ('alice', 'north'), ('bob', 'south'), ('eve', 'north');
    INSERT INTO editorial.books VALUES
      ('north', 'one', 'North I'), ('north', 'two', 'North II'),
      ('south', 'one', 'South I'), ('south', 'other', 'South II');
    INSERT INTO editorial.revisions VALUES
      ('north', 'one', 1, 'North draft'), ('north', 'two', 1, 'North sequel'),
      ('south', 'one', 1, 'South draft'), ('south', 'other', 1, 'South sequel');
    INSERT INTO editorial.findings VALUES
      ('north', 'a', 'one', 1, 'two', 1, 'North warning'),
      ('south', 'a', 'one', 1, 'other', 1, 'South warning');
  `)
})

after(() => db.close())

// Simulate requests on one reused connection, with the same restricted role.
function request(userId, sql) {
  return db.transaction(async (tx) => {
    await tx.exec('SET LOCAL ROLE manuscript_app')
    if (userId) await tx.query("SELECT set_config('app.user_id', $1, true)", [userId])
    return (await tx.query(sql)).rows
  })
}

test('a missing identity cannot inherit the previous request’s permissions', async () => {
  const sql = 'SELECT title FROM editorial.books ORDER BY title'
  assert.deepEqual(await request('alice', sql), [{ title: 'North I' }, { title: 'North II' }])
  assert.deepEqual(await request(null, sql), [])
  await assert.rejects(request(null, "INSERT INTO editorial.books VALUES ('north', 'x', 'X')"), {
    code: '42501',
  })
})

test('identical book and finding IDs stay isolated even without app filters', async () => {
  // Read each table independently. A join could hide a missing policy on one side.
  const drafts = "SELECT manuscript FROM editorial.revisions WHERE book_id = 'one'"
  const findings = 'SELECT detail FROM editorial.findings'
  assert.deepEqual(await request('alice', drafts), [{ manuscript: 'North draft' }])
  assert.deepEqual(await request('bob', drafts), [{ manuscript: 'South draft' }])
  assert.deepEqual(await request('alice', findings), [{ detail: 'North warning' }])
  assert.deepEqual(await request('bob', findings), [{ detail: 'South warning' }])
  assert.deepEqual(await request(null, findings), [])
})

test('a member can append a revision but cannot write to another workspace or join it', async () => {
  const sql = `INSERT INTO editorial.revisions VALUES ('north', 'two', 2, 'Edited') RETURNING revision`
  await assert.rejects(request('bob', sql), { code: '42501' })
  await assert.rejects(
    request('bob', "INSERT INTO editorial.memberships VALUES ('bob', 'north')"),
    { code: '42501' },
  )
  assert.deepEqual(await request('alice', sql), [{ revision: 2 }])
})

test('a finding cannot reference a revision that exists only in another workspace', async () => {
  const sql = `INSERT INTO editorial.findings VALUES ('north', 'b', 'one', 1, 'other', 1, 'Mixed')`
  await assert.rejects(request('alice', sql), { code: '23503' })
})

test('a saved edit stays private even from another member of the same workspace', async () => {
  const insert = `INSERT INTO editorial.snapshots
    (account_id, workspace_id, character_name, death_date, pickup_date)
    VALUES ('alice', 'north', 'Anna', '2024-06-12', '2024-06-10')`
  const read = 'SELECT character_name FROM editorial.snapshots'
  const reset = 'DELETE FROM editorial.snapshots RETURNING character_name'
  await request('alice', insert)
  for (const other of [null, 'bob', 'eve']) {
    assert.deepEqual(await request(other, read), [])
    assert.deepEqual(await request(other, reset), [])
    await assert.rejects(request(other, insert), { code: '42501' })
  }
  assert.deepEqual(await request('alice', reset), [{ character_name: 'Anna' }])
  assert.deepEqual(await request('alice', read), [])
})
