// Database CLI. Runs migrate / seed / reset by launching the built Electron
// main process in headless "--db-task" mode, so it reuses the exact same
// schema, migrations, repositories and seed code as the running application
// (no duplicated SQL). The npm scripts build first, then invoke this.
import { spawnSync } from 'child_process'
import electron from 'electron'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(__dirname, '..')

const task = process.argv[2]
const allowed = ['migrate', 'seed', 'reset']
if (!allowed.includes(task)) {
  console.error(`Usage: node scripts/db-cli.mjs <${allowed.join('|')}>`)
  process.exit(1)
}

console.log(`[db-cli] running database task: ${task}`)
const result = spawnSync(electron, ['.', `--db-task=${task}`], {
  cwd: projectRoot,
  stdio: 'inherit',
  env: process.env
})

process.exit(result.status ?? 1)
