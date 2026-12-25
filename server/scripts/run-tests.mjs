// Guarded test runner: forces every `npm test` / `npm run test:watch` invocation
// onto an isolated SQLite file, never the real dev.db — so running tests can
// never reset or mutate the developer's live demo data.
//
// Relative sqlite DATABASE_URL values in this project resolve relative to
// prisma/schema.prisma (confirmed: DATABASE_URL="file:./dev.db" lands at
// prisma/dev.db), so "file:./test.db" below resolves to prisma/test.db.
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const serverRoot = path.resolve(__dirname, '..')

const TEST_DB_FILENAME = 'test.db'
const TEST_DATABASE_URL = `file:./${TEST_DB_FILENAME}`
const resolvedTestDbPath = path.resolve(serverRoot, 'prisma', TEST_DB_FILENAME)
const resolvedDevDbPath = path.resolve(serverRoot, 'prisma', 'dev.db')

// Database-target guard: the test DATABASE_URL must look like an isolated
// test file, must not be the dev database, and must never run with
// NODE_ENV=production — regardless of what the ambient shell environment
// has set. This object is handed to every child process below.
const env = {
  ...process.env,
  NODE_ENV: 'test',
  DATABASE_URL: TEST_DATABASE_URL,
}

if (env.NODE_ENV === 'production') {
  console.error('Refusing to run tests with NODE_ENV=production.')
  process.exit(1)
}
if (!/test/i.test(path.basename(resolvedTestDbPath))) {
  console.error(`Refusing to run — "${resolvedTestDbPath}" does not look like a test database file.`)
  process.exit(1)
}
if (resolvedTestDbPath === resolvedDevDbPath) {
  console.error('Refusing to run — the test database must not be the same file as dev.db.')
  process.exit(1)
}
if (/dev|prod/i.test(TEST_DATABASE_URL.replace(/^file:\.?\/*/, ''))) {
  console.error(`Refusing to run — DATABASE_URL "${TEST_DATABASE_URL}" looks like a dev/prod target.`)
  process.exit(1)
}

function run(cmd, args) {
  const result = spawnSync(cmd, args, { cwd: serverRoot, env, stdio: 'inherit', shell: true })
  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

console.log(`[test-db-guard] Using isolated test database: prisma/${TEST_DB_FILENAME} (dev.db is never touched)`)

run('npx', ['prisma', 'migrate', 'deploy'])
run('npx', ['tsx', 'prisma/seed.ts'])

const watch = process.argv.includes('--watch')
const vitestArgs = watch ? ['vitest'] : ['vitest', 'run']
run('npx', vitestArgs)
