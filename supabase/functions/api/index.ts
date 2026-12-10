// Shell Eats API: the shared cache in front of nutrition.umd.edu.
//
//   GET /api/menu?hall=19&date=2026-12-10  menu + compact labels for its items
//   GET /api/label?id=119370*1             one full label (item detail sheet)
//
// Nothing runs in the background: no schedule, no prefetching. UMD is
// contacted only when someone opens a menu whose cached copy is stale, or
// opens an item whose label isn't cached, and only for that one page. Parsers are shared with the web app (_shared/ is
// copied from src/data by scripts/deploy-supabase.mjs).
import { createClient } from 'npm:@supabase/supabase-js@2'
import { DOMParser } from 'npm:linkedom@0.18'
import { parseMenu } from '../_shared/parseMenu.js'
import { parseLabel } from '../_shared/parseLabel.js'
import { campusIsoDate, toUmdDate } from '../_shared/dates.js'

const UMD = 'https://nutrition.umd.edu'
const HALLS = ['16', '19', '51']
const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR
const LABEL_MAX_AGE = 14 * DAY

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
}

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
})

const json = (body: unknown, status = 200, maxAge = 60) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${maxAge}` },
  })

async function umd(path: string) {
  const res = await fetch(UMD + path, { signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(`nutrition.umd.edu answered ${res.status}`)
  return res.text()
}

function menuMaxAge(date: string) {
  const today = campusIsoDate(0)
  if (date === today) return 30 * MIN
  if (date > today) return 3 * HOUR
  return 7 * DAY
}

type Label = Record<string, unknown> | null
const compact = (l: Label) =>
  l && { calories: l.calories, satFat: l.satFat, sodium: l.sodium, sugars: l.sugars, fiber: l.fiber, protein: l.protein }

const recNumsOf = (menu: { meals: { stations: { items: { recNum: string | null }[] }[] }[] }) => [
  ...new Set(menu.meals.flatMap((m) => m.stations.flatMap((s) => s.items.map((i) => i.recNum))).filter(Boolean) as string[]),
]

async function getMenu(hall: string, date: string) {
  const { data: row } = await db.from('menus').select('data, fetched_at').eq('hall_id', hall).eq('date', date).maybeSingle()
  if (row && Date.now() - Date.parse(row.fetched_at) < menuMaxAge(date)) return { ...row, stale: false }
  try {
    const menu = parseMenu(await umd(`/?locationNum=${hall}&dtdate=${encodeURIComponent(toUmdDate(date))}`), DOMParser)
    const fetched_at = new Date().toISOString()
    await db.from('menus').upsert({ hall_id: hall, date, data: menu, fetched_at })
    const recs = recNumsOf(menu)
    if (recs.length) {
      await db.from('labels').upsert(recs.map((rec_num) => ({ rec_num })), { onConflict: 'rec_num', ignoreDuplicates: true })
    }
    return { data: menu, fetched_at, stale: false }
  } catch (err) {
    if (row) return { ...row, stale: true }
    throw err
  }
}

const labelFresh = (row: { fetched_at: string | null } | null) =>
  Boolean(row?.fetched_at && Date.now() - Date.parse(row.fetched_at) < LABEL_MAX_AGE)

async function fetchLabel(recNum: string) {
  const label = parseLabel(await umd(`/label.aspx?RecNumAndPort=${encodeURIComponent(recNum)}`), DOMParser)
  await db.from('labels').upsert({ rec_num: recNum, data: label, fetched_at: new Date().toISOString() })
  return label
}

async function labelRows(recNums: string[]) {
  const rows = new Map<string, { data: Label; fetched_at: string | null }>()
  for (let i = 0; i < recNums.length; i += 150) {
    const { data } = await db.from('labels').select('rec_num, data, fetched_at').in('rec_num', recNums.slice(i, i + 150))
    for (const r of data ?? []) rows.set(r.rec_num, r)
  }
  return rows
}

function validDate(date: string | null): date is string {
  return Boolean(date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= campusIsoDate(-1) && date <= campusIsoDate(7))
}

async function handleMenu(url: URL) {
  const hall = url.searchParams.get('hall') ?? ''
  const date = url.searchParams.get('date')
  if (!HALLS.includes(hall) || !validDate(date)) return json({ error: 'Unknown hall or date' }, 400)

  const row = await getMenu(hall, date)
  const recs = recNumsOf(row.data)
  const rows = await labelRows(recs)
  // Grades for items whose labels are already cached (someone opened them).
  const labels: Record<string, unknown> = {}
  for (const r of recs) {
    const lr = rows.get(r)
    if (lr?.data) labels[r] = compact(lr.data)
  }

  return json({ menu: row.data, fetchedAt: Date.parse(row.fetched_at), stale: row.stale, labels })
}

async function handleLabel(url: URL) {
  const id = url.searchParams.get('id') ?? ''
  if (!id || id.length > 40) return json({ error: 'Bad id' }, 400)
  const { data: row } = await db.from('labels').select('data, fetched_at').eq('rec_num', id).maybeSingle()
  // Only items that appeared on a menu: the endpoint can't be used to crawl UMD.
  if (!row) return json({ error: 'Unknown item' }, 404)
  if (labelFresh(row)) return json({ label: row.data }, 200, 3600)
  try {
    return json({ label: await fetchLabel(id) }, 200, 3600)
  } catch (err) {
    if (row.data) return json({ label: row.data, stale: true })
    return json({ error: (err as Error).message }, 502)
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  if (req.method !== 'GET') return json({ error: 'GET only' }, 405)
  const url = new URL(req.url)
  try {
    if (url.pathname.endsWith('/menu')) return await handleMenu(url)
    if (url.pathname.endsWith('/label')) return await handleLabel(url)
    return json({ error: 'Not found' }, 404)
  } catch (err) {
    return json({ error: (err as Error).message }, 502)
  }
})
