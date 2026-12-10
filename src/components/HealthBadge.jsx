import { GRADE_TEXT } from '../data/health.js'

export default function HealthBadge({ result, loading, large = false }) {
  if (loading) return <span className={`grade pending${large ? ' large' : ''}`} aria-label="Loading health rating" />
  if (!result?.grade) return null
  return (
    <span
      className={`grade grade-${result.grade}${large ? ' large' : ''}`}
      title={`Health rating ${result.grade}: ${GRADE_TEXT[result.grade]}`}
      aria-label={`Health rating ${result.grade}, ${GRADE_TEXT[result.grade]}`}
    >
      {result.grade}
    </span>
  )
}
