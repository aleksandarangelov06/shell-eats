import { useState } from 'react'
import MenuItem from './MenuItem.jsx'

export default function StationList({ stations, onOpen }) {
  const [closed, setClosed] = useState(() => new Set())
  const toggle = (name) =>
    setClosed((prev) => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })

  return (
    <div className="stations">
      {stations.map((s, i) => {
        const open = !closed.has(s.name)
        return (
          <section key={`${s.name}-${i}`} className="station">
            <button type="button" className="station-head" aria-expanded={open} onClick={() => toggle(s.name)}>
              <h2>{s.name}</h2>
              <span className="count">{s.items.length}</span>
              <span className={`chevron${open ? ' open' : ''}`} aria-hidden="true" />
            </button>
            {open && (
              <ul className="items">
                {s.items.map((item, j) => (
                  <MenuItem key={`${item.recNum ?? item.name}-${j}`} item={item} onOpen={(it) => onOpen(it, s.name)} />
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
