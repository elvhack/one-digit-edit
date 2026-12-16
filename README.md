# One Digit Edit

Paul dies on June 12. He picks his daughter up from school on June 14.

An editor corrects **14** to **10** in the sequel. What happens to the warning? What does it cost to check the revision? Can a different customer see either passage?

![An editor comparing the two source passages, with a proposed correction to June 10](docs/review.png)

## Try it

Use Node.js 22.14 or newer. The passages are fictional. No account, API key, or external database is needed.

```sh
npm ci
npm run check
npm run dev
```

Open the local address Vite prints. Click **Recheck book two**, click it again, then select **June 12** and recheck.

| Pass | Editorial result | New extractions | Reused |
| --- | --- | ---: | ---: |
| June 14 | Review both passages | 2 | 0 |
| June 10 | Warning clears | 1 | 1 |
| June 10 again | Nothing changes | 0 | 2 |
| June 12 | Ask the editor about the time of day | 1 | 1 |

## What the tests prove

The [TypeScript reader](src/continuity.ts) keeps extraction separate from comparison. A deterministic parser handles two sentence patterns, so the count is a proxy for model calls. Each reader holds one series in memory. An unchanged passage can reuse an in-flight read. Failed reads are evicted, and a late response from an earlier revision cannot overwrite the latest result. [Six tests](test/continuity.test.mjs) exercise these cases.

The [database sample](db/schema.sql) runs separately from the browser demo. [Four tests](test/isolation.test.mjs) run PostgreSQL via PGlite under a restricted role. Two workspaces use the same book ID. Tests deliberately omit application filters, reuse a connection, try to insert a revision in the wrong workspace and try to attach evidence from another workspace. Row-level security checks membership. Composite foreign keys keep both sources of a finding inside the same workspace.

## Boundaries

The browser reads bundled text only. The SQL example assumes a trusted backend sets a verified identity inside each transaction. Never expose that connection to a browser. Real file storage would need its own private bucket and access policies. A production worker would also need durable revision IDs, a cache scoped by workspace and extractor version, and a record of actual provider charges, including failed attempts.

Built with Codex. The examples, tests and database run locally.
