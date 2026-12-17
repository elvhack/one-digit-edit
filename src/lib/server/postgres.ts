import { Pool, type PoolClient } from 'pg'
import { HISTORY_LIMIT, sameDraft, type Draft, type Snapshot } from '../workspace.ts'
import { localDatabaseUrl, localProfile } from './local.ts'

const scope = [localProfile.accountId, localProfile.workspaceId]
const server = globalThis as typeof globalThis & { editorialPool?: Pool }

async function transaction(
  mode: 'read' | 'write',
  run: (client: PoolClient) => Promise<Snapshot[]>,
): Promise<Snapshot[]> {
  server.editorialPool ??= new Pool({
    connectionString: localDatabaseUrl(),
    max: 4,
    connectionTimeoutMillis: 5000,
    allowExitOnIdle: true,
  })
  const client = await server.editorialPool.connect()
  try {
    await client.query('BEGIN')
    await client.query('SET LOCAL ROLE manuscript_app')
    await client.query("SELECT set_config('app.user_id', $1, true)", [localProfile.accountId])
    if (mode === 'write') {
      // Another tab may save or reset between the duplicate check and the insert.
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))', scope)
    }
    const result = await run(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

async function history(client: PoolClient): Promise<Snapshot[]> {
  const { rows } = await client.query<Snapshot>(
    `SELECT id::text AS id, character_name AS character,
            to_char(death_date, 'YYYY-MM-DD') AS "deathDate",
            to_char(pickup_date, 'YYYY-MM-DD') AS "pickupDate",
            to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "createdAt"
       FROM editorial.snapshots
      WHERE account_id = $1 AND workspace_id = $2
      ORDER BY snapshots.id DESC LIMIT $3`,
    [...scope, HISTORY_LIMIT],
  )
  return rows
}

export function listSnapshots(): Promise<Snapshot[]> {
  return transaction('read', history)
}

export function saveSnapshot(draft: Draft): Promise<Snapshot[]> {
  return transaction('write', async (client) => {
    const previous = await history(client)
    const latest = previous[0]
    if (latest && sameDraft(latest, draft)) return previous
    await client.query(
      `INSERT INTO editorial.snapshots
        (account_id, workspace_id, character_name, death_date, pickup_date)
       VALUES ($1, $2, $3, $4, $5)`,
      [...scope, draft.character, draft.deathDate, draft.pickupDate],
    )
    const oldest = previous[HISTORY_LIMIT - 1]
    if (oldest) {
      await client.query(
        `DELETE FROM editorial.snapshots
          WHERE account_id = $1 AND workspace_id = $2 AND id <= $3`,
        [...scope, oldest.id],
      )
    }
    return history(client)
  })
}

export function resetSnapshots(): Promise<Snapshot[]> {
  return transaction('write', async (client) => {
    await client.query(
      'DELETE FROM editorial.snapshots WHERE account_id = $1 AND workspace_id = $2',
      scope,
    )
    return []
  })
}
