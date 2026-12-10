import { useEffect, useState } from 'react'

/** useState that survives reloads through localStorage. */
export function usePersistentState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw == null ? initial : JSON.parse(raw)
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage blocked: the choice just won't be remembered.
    }
  }, [key, value])
  return [value, setValue]
}
