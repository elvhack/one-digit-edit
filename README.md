# One Digit Edit

[**Try the interactive demo**](https://one-digit-edit.vercel.app/demo) · [Français](docs/fr.md)

Paul dies on June 12. On June 14 he picks up his daughter from school.

Change **14** to **10** in the sequel and check the two passages again. The warning clears. Only the second book needs another read. Now replace Paul with Anna. Both passages change.

[![Two passages with conflicting dates, an editable character and a suggested correction](docs/review.png)](https://one-digit-edit.vercel.app/demo)

## Run it

Use Node.js 22.14 or newer and run `npm ci`. Pick one mode.

| Command | Where to open it | Saved revisions |
| --- | --- | --- |
| `npm run dev` | [Browser demo](http://127.0.0.1:3000/demo) | This browser, via localStorage |
| `npm run dev:local` | [Local editor](http://127.0.0.1:3032) | PostgreSQL on this machine |
| `npm run build:offline` | Open `dist/index.html` directly | Browser storage where available |

The offline file contains the entire editor, including both languages. Checking still works when storage is disabled. Browser policies for files opened directly can limit how long history persists.

The Next.js app defaults to the browser demo at both `/` and `/demo`. A regular deployment uses `npm run build` and `next start` with no database settings. The snapshots endpoint returns 404 in this mode. Even with the local database running, [the demo route](http://127.0.0.1:3032/demo) uses its own browser history.

## Follow one correction

Start with the original passages and keep the first date at June 12. Select **Try June 10, 2024**, then **Check & save**. Select **Check again** to replay the same revision. Try June 12 in the second book to see why the order is ambiguous.

| Second passage | Result | New reads | Reused |
| --- | --- | ---: | ---: |
| June 14 | The character appears after death | 2 | 0 |
| June 10 | The dates line up | 1 | 1 |
| June 10 again | Same result | 0 | 2 |
| June 12 | Both events could happen that day | 1 | 1 |

**Replace with Anna** changes both passages. You can also type a name and edit either date. Switching languages preserves the current draft. **History** lets you restore a version for editing. A check saves up to 20 recent revisions, skipping consecutive duplicates. Clearing history restores the original example.

## What runs locally

The [reader](src/lib/continuity.ts) compares two structured fictional events. A read simulates extracting one event. The comparison uses calendar dates, independently of the browser's time zone. The cache key includes the book, name and date. It lasts for the current page. Overlapping checks share pending work, failures can be retried and an older result cannot replace a newer one. There is no model call, billing estimate or free-text manuscript analysis.

The [local launcher](scripts/local.mjs) initializes a PostgreSQL 18 cluster in the ignored `.local/` directory on first use. Run it as a regular user with the platform package installed by npm. Keep that directory private. Stop the app with Ctrl+C. Restarting it retains the saved names and dates. The browser never receives a database password.

The server uses a single local editor profile. It switches to a restricted role and sets the identity inside each [transaction](src/lib/server/postgres.ts). [Row-level security](db/snapshots.sql) separates editor histories even inside a shared workspace. The [manuscript schema](db/schema.sql) also tests workspace boundaries for books and revisions. The editor saves structured revisions only. It has no sign-in or file storage. Keep the PostgreSQL mode on loopback.

## Checks

```sh
npm run check
npm run test:postgres
npm run test:e2e
```

The first command runs ESLint, TypeScript, unit tests, PGlite isolation tests and both builds. The next two commands start separate temporary PostgreSQL clusters. Playwright uses Edge on Windows. On Linux or macOS install Chromium first with `npx playwright install chromium`. The browser tests exercise the production build on loopback ports 3031 and 3034 and open the standalone file with networking disabled.
