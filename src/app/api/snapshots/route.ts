import { parseDraft } from '@/lib/workspace'
import { listSnapshots, resetSnapshots, saveSnapshot } from '@/lib/server/postgres'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function reject(status: number) {
  return new Response(null, { status })
}

async function snapshots(request: Request) {
  if (process.env.ONE_DIGIT_MODE !== 'postgres') return reject(404)
  const host = request.headers.get('host')
  if (!host || !/^(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(host)) return reject(403)
  if (request.method !== 'GET' && request.headers.get('origin') !== 'http://' + host)
    return reject(403)
  try {
    let rows
    if (request.method === 'POST') {
      if (request.headers.get('content-type')?.split(';')[0] !== 'application/json')
        return reject(415)
      if (Number(request.headers.get('content-length')) > 2048) return reject(413)
      const input: unknown = await request.json().catch(() => null)
      if (!input || typeof input !== 'object' || Object.keys(input).length !== 3) return reject(400)
      const draft = parseDraft(input)
      if (!draft) return reject(400)
      rows = await saveSnapshot(draft)
    } else if (request.method === 'DELETE') {
      rows = await resetSnapshots()
    } else {
      rows = await listSnapshots()
    }
    return Response.json(rows, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch {
    return reject(503)
  }
}

export { snapshots as GET, snapshots as POST, snapshots as DELETE }
