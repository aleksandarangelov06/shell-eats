import { compactLabel, parseLabel } from './parseLabel.js'
import { API } from './backend.js'

// Nutrition labels, one small page per item (about 16 KB). An item asks for
// its label only after staying on screen a moment (useDwell), requests go
// one at a time with a pause between them, and results are kept: recipes
// rarely change, so a label is reused for two weeks. Opening an item jumps
// the queue.
// With the shared cache (backend.js), menus arrive with every item's numbers
// already (seedLabels), rows never fetch, and only an opened item asks the
// cache for its full label. Without it, labels come through /umd/.

const STORE_KEY = 'shelleats.labels.v1'
const KEEP_MS = 14 * 86400000
const MAX_STORED = 1500
const CONCURRENCY = 1
const GAP_MS = 400
const TIMEOUT_MS = 15000

// recNum -> { status: 'loading' | 'ready' | 'error', label, full }
const entries = new Map()
const listeners = new Set()
const queue = []
let running = 0
let stored = null

function loadStore() {
  if (stored) return stored
  try {
    stored = JSON.parse(localStorage.getItem(STORE_KEY)) ?? {}
  } catch {
    stored = {}
  }
  const cutoff = Date.now() - KEEP_MS
  for (const [k, v] of Object.entries(stored)) if (!v || v.at < cutoff) delete stored[k]
  return stored
}

let saveTimer = null
function saveSoon() {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    const keys = Object.keys(stored)
    if (keys.length > MAX_STORED) {
      keys.sort((a, b) => stored[a].at - stored[b].at)
      for (const k of keys.slice(0, keys.length - MAX_STORED)) delete stored[k]
    }
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(stored))
    } catch {
      // Full or blocked: labels just get fetched again next time.
    }
  }, 1000)
}

function set(recNum, entry) {
  entries.set(recNum, entry)
  for (const l of listeners) l()
}

async function fetchLabel(recNum) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    if (API) {
      try {
        const res = await fetch(`${API}/label?id=${encodeURIComponent(recNum)}`, { signal: ctrl.signal })
        if (res.ok) return (await res.json()).label ?? null
      } catch (err) {
        if (err.name === 'AbortError') throw err
      }
    }
    const res = await fetch(`${import.meta.env.BASE_URL}umd/label.aspx?RecNumAndPort=${encodeURIComponent(recNum)}`, { signal: ctrl.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return parseLabel(await res.text())
  } finally {
    clearTimeout(timer)
  }
}

function pump() {
  while (running < CONCURRENCY && queue.length) {
    const recNum = queue.shift()
    running++
    fetchLabel(recNum)
      .then((label) => {
        set(recNum, { status: 'ready', label, full: true })
        loadStore()[recNum] = { at: Date.now(), label: compactLabel(label) }
        saveSoon()
      })
      .catch(() => set(recNum, { status: 'error', label: null }))
      .finally(() => {
        // Pause before the next one so UMD never sees a burst.
        setTimeout(() => {
          running--
          pump()
        }, GAP_MS)
      })
  }
}

/**
 * Current state for an item's label, without fetching. A label from the
 * long-lived cache has no ingredients (full: false).
 */
export function getLabelEntry(recNum) {
  if (!recNum) return null
  const e = entries.get(recNum)
  if (e) return e
  const s = loadStore()[recNum]
  if (s) {
    const entry = { status: 'ready', label: s.label, full: false }
    entries.set(recNum, entry)
    return entry
  }
  return null
}

/** Queue a fetch if there's nothing usable yet. full: true also wants ingredients. */
export function requestLabel(recNum, { full = false, priority = false } = {}) {
  if (!recNum) return
  const e = getLabelEntry(recNum)
  if (e?.status === 'loading') {
    if (priority) {
      const i = queue.indexOf(recNum)
      if (i > 0) queue.unshift(...queue.splice(i, 1))
    }
    return
  }
  if (e && e.status === 'ready' && (e.full || !full)) return
  set(recNum, { ...(e ?? { label: null }), status: 'loading' })
  if (priority) queue.unshift(recNum)
  else queue.push(recNum)
  pump()
}

/**
 * Labels that arrived with a menu from the shared cache: just the numbers a
 * grade needs (no ingredients), so they count as not full.
 */
export function seedLabels(map) {
  if (!map) return
  const store = loadStore()
  let changed = false
  for (const [recNum, label] of Object.entries(map)) {
    const e = entries.get(recNum)
    if (!label || e?.full || e?.status === 'loading') continue
    entries.set(recNum, { status: 'ready', label, full: false })
    store[recNum] = { at: Date.now(), label }
    changed = true
  }
  if (changed) {
    saveSoon()
    for (const l of listeners) l()
  }
}

export function subscribeLabels(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
