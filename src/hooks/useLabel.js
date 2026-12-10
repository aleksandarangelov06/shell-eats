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

/** True once the element has come near the viewport (and stays true). */
export function useNearViewport() {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    if (typeof IntersectionObserver === 'undefined') {
      queueMicrotask(() => setSeen(true))
      return
    }
    const io = new IntersectionObserver(
      (list) => {
        if (list.some((e) => e.isIntersecting)) {
          setSeen(true)
          io.disconnect()
        }
      },
      { rootMargin: '300px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [seen])
  return [ref, seen]
}
