// Deploys the Supabase Edge Function. Copies the parsers it shares with the
// web app into supabase/functions/_shared, deploys `api` to the project in
// .env (VITE_SUPABASE_URL), then prints the SQL that schedules the refresh.
//
//   npx supabase login      (once)
//   npm run supabase:deploy          (add -- --yes when the CLI can't prompt)
import { copyFileSync, readFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import process from 'node:process'

const SHARED = ['parseMenu.js', 'parseLabel.js', 'tags.js', 'dates.js']
for (const f of SHARED) copyFileSync(`src/data/${f}`, `supabase/functions/_shared/${f}`)
console.log(`Copied ${SHARED.join(', ')} to supabase/functions/_shared`)
if (process.argv.includes('--sync-only')) process.exit(0)

const env = readFileSync('.env', 'utf8')
const url = /^VITE_SUPABASE_URL=(\S+)/m.exec(env)?.[1]
const ref = url && /^https:\/\/([a-z0-9]+)\.supabase\.co/.exec(url)?.[1]
if (!ref) {
  console.error('Set VITE_SUPABASE_URL=https://<project-ref>.supabase.co in .env first.')
  process.exit(1)
}

// --yes skips the CLI's confirmation (needed when it can't prompt).
const yes = process.argv.includes('--yes') ? ' --yes' : ''
execSync(`npx -y supabase functions deploy api --project-ref ${ref} --no-verify-jwt --use-api${yes}`, { stdio: 'inherit' })
const cron = readFileSync('supabase/cron.sql.template', 'utf8').replaceAll('__FUNCTIONS_URL__', `${url}/functions/v1`)
console.log('\nRun this once in the Supabase SQL editor to schedule the refresh:\n')
console.log(cron)
