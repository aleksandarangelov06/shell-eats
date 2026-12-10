import { hoursForMealName } from '../data/hours.js'

export default function MealTabs({ meals, index, onChange, day }) {
  if (meals.length < 2) return null
  return (
    <div className="tabs" role="tablist" aria-label="Meal">
      {meals.map((m, i) => {
        const hours = hoursForMealName(day, m.name)
        return (
          <button
            key={m.name}
            type="button"
            role="tab"
            aria-selected={i === index}
            className={i === index ? 'on' : ''}
            onClick={() => onChange(m.name)}
          >
            <span className="tab-name">{m.name}</span>
            {hours && <span className={`tab-hours${hours === 'Closed' ? ' closed' : ''}`}>{hours}</span>}
          </button>
        )
      })}
    </div>
  )
}
