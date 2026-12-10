// The APK's updater, seen from the page. The native side
// (android/.../MainActivity.kt Updater, AppUpdater.kt) checks GitHub Releases
// and installs; it answers with "shellupdate" and "shellupdateprogress"
// window events. On the website none of this exists and nothing shows.

const bridge = () => (typeof window !== 'undefined' ? window.AndroidUpdate : undefined)
export const IN_APK = () => Boolean(bridge())

const CHECK_EVERY_MS = 6 * 3600 * 1000
const LAST_CHECK_KEY = 'shelleats.update.lastCheck'
const SKIP_KEY = 'shelleats.update.skip'

// status: idle | checking | current | available | downloading | permission | installing | error
let state = { status: 'idle', current: '', latest: '', url: null, progress: 0, error: '', origin: null }
const listeners = new Set()

function set(patch) {
  state = { ...state, ...patch }
  for (const l of listeners) l()
}

let wired = false
function wire() {
  if (wired || typeof window === 'undefined') return
  wired = true
  window.addEventListener('shellupdate', (e) => {
    const d = e.detail ?? {}
    if (d.status === 'available' || d.status === 'current') {
      try {
        localStorage.setItem(LAST_CHECK_KEY, String(Date.now()))
      } catch {
        // Not remembered: the next launch checks again.
      }
    }
    set({
      status: d.status,
      current: d.current ?? state.current,
      latest: d.latest ?? state.latest,
      url: d.url ?? (d.status === 'current' ? null : state.url),
      error: d.error ?? '',
    })
  })
  window.addEventListener('shellupdateprogress', (e) => set({ status: 'downloading', progress: Number(e.detail) || 0 }))
}

export function subscribeUpdate(l) {
  wire()
  listeners.add(l)
  return () => listeners.delete(l)
}
export const getUpdateState = () => state

export function currentVersion() {
  try {
    return bridge()?.currentVersion() ?? ''
  } catch {
    return ''
  }
}

// origin: where the last check started, 'launch' (the update bar) or 'settings'.
export function checkForUpdate({ origin = 'settings' } = {}) {
  const b = bridge()
  if (!b) return
  wire()
  set({ status: 'checking', error: '', origin })
  b.check()
}

export function installUpdate() {
  const b = bridge()
  if (!b || !state.url) return
  set({ status: 'downloading', progress: 0 })
  b.install(state.url)
}

/** On app launch: check quietly if the last check is older than six hours. */
export function launchCheck() {
  if (!IN_APK()) return
  let last = 0
  try {
    last = Number(localStorage.getItem(LAST_CHECK_KEY)) || 0
  } catch {
    // Treat as never checked.
  }
  if (Date.now() - last < CHECK_EVERY_MS) return
  checkForUpdate({ origin: 'launch' })
}

export function skipVersion(version) {
  try {
    localStorage.setItem(SKIP_KEY, version)
  } catch {
    // Not remembered.
  }
  set({ origin: null })
}

export function isSkipped(version) {
  try {
    return localStorage.getItem(SKIP_KEY) === version
  } catch {
    return false
  }
}
