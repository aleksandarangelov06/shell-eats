import { ALLERGEN_FILTERS, DIET_FILTERS, tagInfo } from '../data/tags.js'

export default function FilterBar({ filters, onChange }) {
  const toggle = (list, key) => {
    const cur = filters[list]
    onChange({ ...filters, [list]: cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key] })
  }
  const active = filters.diets.length + filters.avoid.length

  return (
    <div className="filters">
      <input
        className="search"
        type="search"
        placeholder="Search this meal"
        aria-label="Search this meal"
        value={filters.query}
        onChange={(e) => onChange({ ...filters, query: e.target.value })}
      />
      <div className="chip-row" aria-label="Diet">
        {DIET_FILTERS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={filters.diets.includes(k)}
            className={`chip diet${filters.diets.includes(k) ? ' on' : ''}`}
            onClick={() => toggle('diets', k)}
          >
            {tagInfo(k).label}
          </button>
        ))}
      </div>
      <details className="avoid" open={filters.avoid.length > 0 || undefined}>
        <summary>Avoid allergens{filters.avoid.length ? ` (${filters.avoid.length})` : ''}</summary>
        <div className="chip-row wrap">
          {ALLERGEN_FILTERS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={filters.avoid.includes(k)}
              className={`chip avoid-chip${filters.avoid.includes(k) ? ' on' : ''}`}
              onClick={() => toggle('avoid', k)}
            >
              No {tagInfo(k).label.toLowerCase()}
            </button>
          ))}
        </div>
      </details>
      {active > 0 && (
        <button type="button" className="link-btn" onClick={() => onChange({ ...filters, diets: [], avoid: [] })}>
          Clear filters
        </button>
      )}
    </div>
  )
}
