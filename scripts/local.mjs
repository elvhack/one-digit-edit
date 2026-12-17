import { execFile, spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { Client, escapeLiteral } from 'pg'

// Use pg_ctl for a clean shutdown on Windows as well as Unix.
const platform = process.platform === 'win32' ? 'windows' : process.platform
const fromPackage = createRequire(import.meta.resolve('embedded-postgres'))
const {
  pg_ctl: control,
  initdb,
  postgres,
} = fromPackage(`@embedded-postgres/${platform}-${process.arch}`)
const exec = promisify(execFile)
const host = '127.0.0.1'
const browserTests = process.argv.includes('--e2e')
const testing = browserTests || process.argv.includes('--test')
const temporaryRoot = resolve(tmpdir())
const root = testing ? await mkdtemp(join(temporaryRoot, 'one-digit-edit-')) : resolve('.local')
const directory = join(root, 'postgres')
const passwordFile = join(root, 'password')
const log = join(root, 'postgres.log')

async function availablePort() {
  const server = createServer().listen(0, host)
  await once(server, 'listening')
  const { port } = server.address()
  server.close()
  await once(server, 'close')
  return port
}

async function prepareCluster() {
  await mkdir(root, { mode: 0o700, recursive: true })
  if (platform !== 'windows') {
    for (const bin of [control, initdb, postgres]) await chmod(bin, 0o755)
  }
  if (!existsSync(join(directory, 'PG_VERSION'))) {
    if (!existsSync(passwordFile)) {
      await writeFile(passwordFile, randomBytes(32).toString('hex'), { mode: 0o600, flag: 'wx' })
    }
    await exec(initdb, [
      '-D',
      directory,
      '--locale=C',
      '--encoding=UTF8',
      '--auth=scram-sha-256',
      '--username=postgres',
      '--pwfile=' + passwordFile,
    ])
  }
  return readFile(passwordFile, 'utf8')
}

// The web server gets a separate, unprivileged login with a fresh password.
async function applicationUrl(ownerUrl) {
  const client = new Client({ connectionString: ownerUrl })
  const password = randomBytes(32).toString('hex')
  await client.connect()
  try {
    const role = await client.query("SELECT FROM pg_roles WHERE rolname = 'editor_local'")
    if (!role.rowCount) {
      await client.query('CREATE ROLE editor_local LOGIN NOINHERIT IN ROLE manuscript_app')
    }
    await client.query('ALTER ROLE editor_local PASSWORD ' + escapeLiteral(password))
    const url = new URL(ownerUrl)
    url.username = 'editor_local'
    url.password = password
    return url.href
  } finally {
    await client.end()
  }
}

let child
let interrupted = false
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    interrupted = true
    // Windows delivers Ctrl+C to the whole console. Calling kill there would
    // terminate Next before it has a chance to close its worker.
    if (platform !== 'windows' || signal !== 'SIGINT') child?.kill(signal)
  })
}

async function node(args, env) {
  if (interrupted) return
  child = spawn(process.execPath, args, { stdio: 'inherit', env: { ...process.env, ...env } })
  const [code] = await once(child, 'close')
  child = undefined
  if (!interrupted && code !== 0) throw new Error(`Node exited with code ${code}`)
}

async function run() {
  console.log('Preparing PostgreSQL...')
  const password = await prepareCluster()
  const port = await availablePort()
  console.log('Starting PostgreSQL...')
  const owner = new URL(`postgresql://postgres@${host}:${port}/postgres`)
  owner.password = password.trim()
  const ownerUrl = owner.href
  const options = `-h ${host} -p ${port} -c unix_socket_directories=`
  await pgControl(['start', '-D', directory, '-w', '-l', log, '-o', options])
  try {
    await node(['--experimental-strip-types', 'db/init.ts'], { DATABASE_URL: ownerUrl })
    if (interrupted) return
    const url = await applicationUrl(ownerUrl)
    if (browserTests) {
      await node(['node_modules/@playwright/test/cli.js', 'test'], {
        TEST_APP_DATABASE_URL: url,
      })
    } else if (testing) {
      await node(['--experimental-strip-types', '--test', 'test/postgres.test.mjs'], {
        TEST_DATABASE_URL: ownerUrl,
        TEST_APP_DATABASE_URL: url,
      })
    } else {
      await node(['node_modules/next/dist/bin/next', 'dev', '--hostname', host, '--port', '3032'], {
        DATABASE_URL: url,
        ONE_DIGIT_MODE: 'postgres',
      })
    }
  } finally {
    await pgControl(['stop', '-D', directory, '-m', 'fast', '-w'])
  }
}

async function pgControl(args) {
  const command = spawn(control, args, { stdio: 'inherit' })
  const [code] = await once(command, 'exit')
  if (code !== 0) {
    if (testing && existsSync(log)) console.error((await readFile(log, 'utf8')).slice(-1000))
    throw new Error(`pg_ctl exited with code ${code}. See ${log}`)
  }
}

try {
  await run()
} finally {
  if (
    testing &&
    dirname(root) === temporaryRoot &&
    !existsSync(join(directory, 'postmaster.pid'))
  ) {
    await rm(root, { recursive: true, maxRetries: 3 })
  }
}
