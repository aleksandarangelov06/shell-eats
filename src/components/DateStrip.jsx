import { dayLabel } from '../data/dates.js'

export default function DateStrip({ dates, value, onChange, now }) {
  return (
    <div className="chip-row dates" role="radiogroup" aria-label="Day">
      {dates.map((iso) => (
        <button
          key={iso}
          type="button"
          role="radio"
          aria-checked={value === iso}
          className={`chip${value === iso ? ' on' : ''}`}
          onClick={() => onChange(iso)}
        >
          {dayLabel(iso, now)}
        </button>
      ))}
    </div>
  )
}
