import { parseMenu } from './parseMenu.js'
import { toUmdDate } from './dates.js'

// The one place that knows where menus come from. Today the page asks its own
// origin for /umd/... (the dev proxy or the APK forwards it to
// nutrition.umd.edu) and parses the HTML here. A hosted backend (Supabase)
// can replace fetchMenu without the UI noticing.

const FRESH_MS = 30 * 60 * 1000
const TIMEOUT_MS = 20000
const STORE_KEY = 'shelleats.menus.v1'
const KEEP_DAYS = 10

const memory = new Map()
const inflight = new Map()

const cacheKey = (hallId, iso) => `${hallId}|${iso}`

function readStore() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) ?? {}
  } catch {
    return {}
  }
}

function writeStore(key, entry) {
  const store = readStore()
  store[key] = entry
  // Drop days long past so the store doesn't grow forever.
  const cutoff = Date.now() - KEEP_DAYS * 86400000
  for (const [k, v] of Object.entries(store)) if (!v || v.fetchedAt < cutoff) delete store[k]
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store))
  } catch {
    // Storage full or blocked: the in-memory copy still works.
  }
}

async function fetchMenu(hallId, iso) {
  const url = `${import.meta.env.BASE_URL}umd/?locationNum=${encodeURIComponent(hallId)}&dtdate=${encodeURIComponent(toUmdDate(iso))}`
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw new Error(`The menu site answered ${res.status}`)
    return parseMenu(await res.text())
  } finally {
    clearTimeout(timer)
  }
}

/** A cached copy, if any, without touching the network. */
export function peekMenu(hallId, iso) {
  const key = cacheKey(hallId, iso)
  return memory.get(key) ?? readStore()[key] ?? null
}

/**
 * Resolves to { menu, fetchedAt, stale }. A copy younger than 30 minutes is
 * returned as is; otherwise the page is fetched again. If that fails and an
 * older copy exists, the older copy comes back with stale: true.
 */
export async function getMenu(hallId, iso, { force = false } = {}) {
  const key = cacheKey(hallId, iso)
  const cached = peekMenu(hallId, iso)
  if (!force && cached && Date.now() - cached.fetchedAt < FRESH_MS) return { ...cached, stale: false }

  if (!inflight.has(key)) {
    inflight.set(key, fetchMenu(hallId, iso).finally(() => inflight.delete(key)))
  }
  try {
    const menu = await inflight.get(key)
    const entry = { menu, fetchedAt: Date.now() }
    memory.set(key, entry)
    writeStore(key, entry)
    return { ...entry, stale: false }
  } catch (err) {
    if (cached) return { ...cached, stale: true }
    throw err
  }
}
