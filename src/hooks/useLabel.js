import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { getLabelEntry, requestLabel, subscribeLabels } from '../data/labelSource.js'

/** An item's label entry; fetched once `active` turns true. */
export function useLabel(recNum, active = true, options) {
  const entry = useSyncExternalStore(subscribeLabels, () => getLabelEntry(recNum))
  const full = options?.full ?? false
  const priority = options?.priority ?? false
  useEffect(() => {
    if (active && recNum) requestLabel(recNum, { full, priority })
  }, [recNum, active, full, priority])
  return entry
}

/**
 * True once the element has stayed on screen for `ms` (and stays true).
 * Items scrolled past quickly never count, so they never fetch a label.
 */
export function useDwell(ms = 1500) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen || typeof IntersectionObserver === 'undefined') return
    let timer = null
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          timer ??= setTimeout(() => {
            setSeen(true)
            io.disconnect()
          }, ms)
        } else {
          clearTimeout(timer)
          timer = null
        }
      },
      { threshold: 0.6 },
    )
    io.observe(el)
    return () => {
      clearTimeout(timer)
      io.disconnect()
    }
  }, [seen, ms])
  return [ref, seen]
}
