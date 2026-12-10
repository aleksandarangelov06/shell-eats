function ago(ms) {
  const mins = Math.floor(ms / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} hr ago`
  return `${Math.floor(hrs / 24)} d ago`
}

export function UpdatedLine({ fetchedAt, stale, loading, now, onRefresh }) {
  if (!fetchedAt) return null
  return (
    <p className={`updated${stale ? ' stale' : ''}`}>
      {stale ? "Couldn't reach the menu site. Showing the copy from " : 'Updated '}
      {ago(now - fetchedAt)}
      {loading ? ' · refreshing…' : (
        <>
          {' · '}
          <button type="button" className="link-btn" onClick={onRefresh}>Refresh</button>
        </>
      )}
    </p>
  )
}

export function Skeleton() {
  return (
    <div className="skeleton" aria-busy="true" aria-label="Loading menu">
      {[0, 1, 2].map((i) => (
        <div key={i} className="sk-card">
          <div className="sk-line w40" />
          <div className="sk-line w80" />
          <div className="sk-line w60" />
          <div className="sk-line w70" />
        </div>
      ))}
    </div>
  )
}

export function Notice({ title, children, action }) {
  return (
    <div className="notice">
      <p className="notice-title">{title}</p>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}
