// One local installation represents one editor. No request chooses either ID.
export const localProfile = { accountId: 'local-editor', workspaceId: 'local-series' } as const

export function localDatabaseUrl(value = process.env.DATABASE_URL ?? ''): string {
  const url = URL.parse(value)
  // Connection parameters can override the hostname parsed from the URL.
  if (
    !url ||
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
    url.search ||
    url.hash
  ) {
    throw new Error('Expected a local PostgreSQL DATABASE_URL without query parameters')
  }
  return value
}
