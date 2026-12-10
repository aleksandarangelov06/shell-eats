import { useMemo } from 'react'
import { labelUrl } from '../data/parseMenu.js'
import { GRADE_TEXT, healthGrade } from '../data/health.js'
import { tagInfo } from '../data/tags.js'
import { useLabel } from '../hooks/useLabel.js'
import { useSettingsValue } from '../settings.js'
import FoodIcon from './FoodIcon.jsx'
import HealthBadge from './HealthBadge.jsx'

const ROWS = [
  ['calories', 'Calories', ''],
  ['fat', 'Total fat', 'g'],
  ['satFat', 'Saturated fat', 'g', true],
  ['transFat', 'Trans fat', 'g', true],
  ['cholesterol', 'Cholesterol', 'mg'],
  ['sodium', 'Sodium', 'mg'],
  ['carbs', 'Total carbs', 'g'],
  ['fiber', 'Dietary fiber', 'g', true],
  ['sugars', 'Total sugars', 'g', true],
  ['addedSugars', 'Added sugars', 'g', true],
  ['protein', 'Protein', 'g'],
]

const fmt = (v) => (Math.round(v * 10) / 10).toLocaleString()

export default function ItemSheet({ item, station }) {
  const { ratings } = useSettingsValue()
  const entry = useLabel(item.recNum, true, { full: true, priority: true })
  const label = entry?.label
  const result = useMemo(() => healthGrade(label), [label])
  const loading = !label && entry?.status === 'loading'

  return (
    <div className="item-sheet">
      <header className="is-head">
        <FoodIcon name={item.name} size={72} />
        <div>
          <h2>{item.name}</h2>
          {station && <p className="muted">{station}</p>}
        </div>
      </header>

      {item.tags.length > 0 && (
        <div className="badges is-tags">
          {item.tags.map((t) => (
            <span key={t} className={tagInfo(t).kind === 'diet' ? `badge diet-${t}` : 'badge allergen'}>
              {tagInfo(t).kind === 'diet' ? tagInfo(t).label : `Contains ${tagInfo(t).label.toLowerCase()}`}
            </span>
          ))}
        </div>
      )}

      {loading && <p className="muted">Loading nutrition facts…</p>}
      {!loading && !label && (
        <p className="muted">
          {entry?.status === 'error' ? "Couldn't load nutrition facts." : 'Nutrition facts aren’t posted for this item right now.'}
        </p>
      )}

      {label && ratings && result && (
        <section className="is-grade">
          {result.grade ? <HealthBadge result={result} large /> : null}
          <div>
            <p className="is-grade-title">{result.grade ? GRADE_TEXT[result.grade] : 'Not graded'}</p>
            <ul>
              {result.reasons.map((r) => <li key={r}>{r}</li>)}
            </ul>
          </div>
        </section>
      )}

      {label && (
        <section>
          <h3>Nutrition facts</h3>
          {label.serving && <p className="muted small">Per serving: {label.serving}</p>}
          <table className="facts">
            <tbody>
              {ROWS.filter(([k]) => label[k] != null).map(([k, name, unit, indent]) => (
                <tr key={k} className={indent ? 'indent' : ''}>
                  <th scope="row">{name}</th>
                  <td>{fmt(label[k])}{unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {label.allergens && <p className="small"><strong>Allergens:</strong> {label.allergens}</p>}
          {label.ingredients && (
            <details className="small">
              <summary>Ingredients</summary>
              <p>{label.ingredients}</p>
            </details>
          )}
        </section>
      )}

      {item.recNum && (
        <a className="btn-outline" href={labelUrl(item.recNum)} target="_blank" rel="noopener noreferrer">
          Official label on nutrition.umd.edu
        </a>
      )}
      {ratings && <p className="muted small">Health ratings are an estimate from the label, not dietary advice.</p>}
    </div>
  )
}
