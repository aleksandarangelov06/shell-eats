import { parseMenu } from './parseMenu.js'
import { toUmdDate } from './dates.js'
import { API } from './backend.js'
import { seedLabels } from './labelSource.js'

// The one place that knows where menus come from: the shared cache when one
// is configured (backend.js), which also hands back each item's nutrition
// numbers for the grades; otherwise the page asks its own origin for
// /umd/... (the dev proxy, Netlify or the APK forwards it to
// nutrition.umd.edu) and parses the HTML here.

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
  for (const [k, v] of Object.entries(store)) if (!v || (v.gotAt ?? v.fetchedAt) < cutoff) delete store[k]
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store))
  } catch {
    // Storage full or blocked: the in-memory copy still works.
  }
}

async function fetchWithTimeout(url) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    return await fetch(url, { signal: ctrl.signal })
  } finally {
    clearTimeout(timer)
  }
}

/** Resolves to { menu, fetchedAt }. */
async function fetchMenu(hallId, iso) {
  if (API) {
    try {
      const res = await fetchWithTimeout(`${API}/menu?hall=${encodeURIComponent(hallId)}&date=${iso}`)
      if (!res.ok) throw new Error(`The menu cache answered ${res.status}`)
      const body = await res.json()
      seedLabels(body.labels)
      return { menu: body.menu, fetchedAt: body.fetchedAt ?? Date.now() }
    } catch {
      // Cache down: go straight to UMD below.
    }
  }
  const res = await fetchWithTimeout(
    `${import.meta.env.BASE_URL}umd/?locationNum=${encodeURIComponent(hallId)}&dtdate=${encodeURIComponent(toUmdDate(iso))}`,
  )
  if (!res.ok) throw new Error(`The menu site answered ${res.status}`)
  return { menu: parseMenu(await res.text()), fetchedAt: Date.now() }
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
  if (!force && cached && Date.now() - (cached.gotAt ?? cached.fetchedAt) < FRESH_MS) return { ...cached, stale: false }

  if (!inflight.has(key)) {
    inflight.set(key, fetchMenu(hallId, iso).finally(() => inflight.delete(key)))
  }
  try {
    const { menu, fetchedAt } = await inflight.get(key)
    // The cache may hand back a copy fetched a few minutes ago; FRESH_MS
    // counts from when this device got it.
    const entry = { menu, fetchedAt, gotAt: Date.now() }
    memory.set(key, entry)
    writeStore(key, entry)
    return { ...entry, stale: false }
  } catch (err) {
    if (cached) return { ...cached, stale: true }
    throw err
  }
}
