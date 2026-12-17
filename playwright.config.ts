import { defineConfig } from '@playwright/test'

const database = process.env.TEST_APP_DATABASE_URL
const demo = 'http://127.0.0.1:3031'
const local = 'http://127.0.0.1:3034'

export default defineConfig({
  testDir: './e2e',
  reporter: 'list',
  use: {
    baseURL: demo,
    locale: 'en-US',
    timezoneId: 'America/Los_Angeles',
    channel: process.platform === 'win32' ? 'msedge' : undefined,
  },
  webServer: [
    {
      command: 'node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3031',
      url: demo,
      env: { ONE_DIGIT_MODE: 'demo', DATABASE_URL: '' },
    },
    ...(database
      ? [
          {
            command: 'node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3034',
            url: local,
            env: { ONE_DIGIT_MODE: 'postgres', DATABASE_URL: database },
          },
        ]
      : []),
  ],
})
