import { useCallback, useEffect, useRef } from 'react'

/**
 * Makes an overlay (sheet, panel) a history entry, so the browser's back
 * button, a phone's back gesture and the APK's back key close it instead of
 * leaving the page. Returns close(), which goes back if we pushed an entry.
 */
export function useHistoryOverlay(open, onClose) {
  const pushed = useRef(false)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    // Dev mode runs effects twice; only one history entry per opening.
    if (!pushed.current) {
      history.pushState({ overlay: true }, '')
      pushed.current = true
    }
    const onPop = () => {
      pushed.current = false
      closeRef.current()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [open])

  return useCallback(() => {
    if (pushed.current) {
      pushed.current = false
      history.back()
    } else closeRef.current()
  }, [])
}
