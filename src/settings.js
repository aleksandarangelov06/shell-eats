import { createContext, useContext, useEffect } from 'react'
import { usePersistentState } from './storage.js'

export const DEFAULT_SETTINGS = { theme: 'system', ratings: true, pictures: true }

export const SettingsContext = createContext(DEFAULT_SETTINGS)
export const useSettingsValue = () => useContext(SettingsContext)

const THEME_COLORS = { light: '#f4f6f1', dark: '#121512' }

/** Puts the chosen theme on <html>. public/theme-init.js does the same before first paint. */
export function applyTheme(theme) {
  const root = document.documentElement
  if (theme === 'light' || theme === 'dark') root.dataset.theme = theme
  else delete root.dataset.theme
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    const media = meta.dataset.media ?? meta.getAttribute('media') ?? ''
    meta.dataset.media = media
    if (theme === 'light' || theme === 'dark') {
      meta.removeAttribute('media')
      meta.setAttribute('content', THEME_COLORS[theme])
    } else {
      meta.setAttribute('media', media)
      meta.setAttribute('content', media.includes('dark') ? THEME_COLORS.dark : THEME_COLORS.light)
    }
  }
}

export function useSettings() {
  const [stored, setSettings] = usePersistentState('shelleats.settings', DEFAULT_SETTINGS)
  const settings = { ...DEFAULT_SETTINGS, ...stored }
  useEffect(() => applyTheme(settings.theme), [settings.theme])
  return [settings, (patch) => setSettings((s) => ({ ...DEFAULT_SETTINGS, ...s, ...patch }))]
}
