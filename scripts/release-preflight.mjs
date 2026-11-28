// Local, read-only inventory. This script never contacts Supabase or reads .env files.
import {readFile, readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'

const root = resolve(import.meta.dirname, '..')
const migrationPattern = /^\d{14}_[a-z0-9_]+\.sql$/
const migrationsDir = resolve(root, 'supabase/migrations')
const entries = (await readdir(migrationsDir)).filter(file => file.endsWith('.sql')).sort()

let failed = false
if (entries.length === 0) {
 console.error('MISSING migrations in supabase/migrations')
 failed = true
}
for (const file of entries) {
 if (!migrationPattern.test(file)) {
  console.error(`INVALID MIGRATION NAME ${file}`)
  failed = true
  continue
 }
 const content = await readFile(resolve(migrationsDir, file))
 console.log(`${file} sha256 ${createHash('sha256').update(content).digest('hex')}`)
}
console.log(`TOTAL MIGRATIONS: ${entries.length}`)

for (const file of ['supabase/functions/realm-profile-media/index.ts', 'supabase/functions/realm-worker/index.ts', 'apps/web/.env.example']) {
 try {
  await readFile(resolve(root, file))
  console.log(`PRESENT ${file}`)
 } catch {
  console.error(`MISSING ${file}`)
  failed = true
 }
}
try {
 console.log(`Git HEAD: ${execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim()}`)
 const dirty = execFileSync('git', ['status', '--porcelain'], {cwd: root, encoding: 'utf8'}).trim()
 console.log(dirty ? 'Working tree is dirty; freeze and review the exact release source.' : 'Working tree is clean.')
} catch {
 console.error('Git status unavailable')
 failed = true
}
console.log('LOCAL INVENTORY ONLY: no hosted ledger, backup, policies, secrets, runtime or release readiness verified.')
if (failed) process.exitCode = 1
