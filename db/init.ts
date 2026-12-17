import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { Client } from 'pg'
import { localDatabaseUrl, localProfile } from '../src/lib/server/local.ts'

const migrations = [
  ['schema.sql', 'editorial.findings'],
  ['snapshots.sql', 'editorial.snapshots'],
] as const

export async function initializeDatabase(databaseUrl?: string): Promise<void> {
  const db = new Client({ connectionString: localDatabaseUrl(databaseUrl) })
  await db.connect()
  try {
    await db.query('BEGIN')
    await db.query("SELECT pg_advisory_xact_lock(hashtext('editorial.init'))")
    for (const [file, table] of migrations) {
      const { rows } = await db.query('SELECT to_regclass($1) IS NULL AS missing', [table])
      if (rows[0].missing) {
        await db.query(await readFile(new URL(file, import.meta.url), 'utf8'))
      }
    }

    const { accountId, workspaceId } = localProfile
    await db.query('INSERT INTO editorial.accounts VALUES ($1) ON CONFLICT DO NOTHING', [accountId])
    await db.query('INSERT INTO editorial.workspaces VALUES ($1) ON CONFLICT DO NOTHING', [
      workspaceId,
    ])
    await db.query('INSERT INTO editorial.memberships VALUES ($1, $2) ON CONFLICT DO NOTHING', [
      accountId,
      workspaceId,
    ])
    await db.query('COMMIT')
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  } finally {
    await db.end()
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await initializeDatabase()
}
