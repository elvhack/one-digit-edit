import { parseSnapshots, type Archive, type Draft } from './workspace'

async function request(method: 'GET' | 'POST' | 'DELETE', draft?: Draft) {
  const response = await fetch('/api/snapshots', {
    method,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: draft && JSON.stringify(draft),
  })
  if (!response.ok) throw new Error()
  return parseSnapshots(await response.json())
}

export const localArchive: Archive = {
  list: () => request('GET'),
  save: (draft) => request('POST', draft),
  reset: () => request('DELETE'),
}
