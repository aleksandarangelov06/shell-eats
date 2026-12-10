import { useMemo } from 'react'
import { tagInfo } from '../data/tags.js'
import { healthGrade } from '../data/health.js'
import { useDwell, useLabel } from '../hooks/useLabel.js'
import { useSettingsValue } from '../settings.js'
import { API } from '../data/backend.js'
import FoodIcon from './FoodIcon.jsx'
import HealthBadge from './HealthBadge.jsx'

export default function MenuItem({ item, onOpen }) {
  const { ratings, pictures } = useSettingsValue()
  const [ref, near] = useDwell()
  // With the shared cache, grades come with the menu and rows never fetch.
  const entry = useLabel(item.recNum, ratings && near && !API)
  const label = entry?.label
  const result = useMemo(() => healthGrade(label), [label])
  const diets = item.tags.filter((t) => tagInfo(t).kind === 'diet')
  const allergens = item.tags.filter((t) => tagInfo(t).kind !== 'diet')

  return (
    <li className="item" ref={ref}>
      <button type="button" className="item-btn" onClick={() => onOpen(item)}>
        {pictures && <FoodIcon name={item.name} />}
        <span className="item-main">
          <span className="item-name">{item.name}</span>
          {(item.tags.length > 0 || (ratings && label)) && (
            <span className="badges">
              {ratings && label && <span className="cal">{Math.round(label.calories)} cal</span>}
              {diets.map((t) => (
                <span key={t} className={`badge diet-${t}`}>{tagInfo(t).label}</span>
              ))}
              {allergens.map((t) => (
                <span key={t} className="badge allergen" title={`Contains ${tagInfo(t).label.toLowerCase()}`}>
                  {tagInfo(t).label}
                </span>
              ))}
            </span>
          )}
        </span>
        {ratings && item.recNum && <HealthBadge result={result} loading={!label && entry?.status === 'loading'} />}
      </button>
    </li>
  )
}
