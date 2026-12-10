import { HALLS } from '../data/halls.js'

export default function HallPicker({ value, onChange }) {
  return (
    <div className="segmented" role="radiogroup" aria-label="Dining hall">
      {HALLS.map((h) => (
        <button
          key={h.id}
          type="button"
          role="radio"
          aria-checked={value === h.id}
          className={value === h.id ? 'on' : ''}
          onClick={() => onChange(h.id)}
        >
          {h.short}
        </button>
      ))}
    </div>
  )
}
