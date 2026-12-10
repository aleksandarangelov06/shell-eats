export default function MealTabs({ meals, index, onChange }) {
  if (meals.length < 2) return null
  return (
    <div className="tabs" role="tablist" aria-label="Meal">
      {meals.map((m, i) => (
        <button
          key={m.name}
          type="button"
          role="tab"
          aria-selected={i === index}
          className={i === index ? 'on' : ''}
          onClick={() => onChange(m.name)}
        >
          {m.name}
        </button>
      ))}
    </div>
  )
}
