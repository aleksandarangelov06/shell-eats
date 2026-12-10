export default function HallStatus({ status, onHours }) {
  return (
    <div className={`hall-status status-${status?.kind ?? 'loading'}`} role="status">
      <span className="status-dot" aria-hidden="true" />
      <span className="status-text">{status ? status.text : 'Checking hours…'}</span>
      <button type="button" className="hours-btn" onClick={onHours}>Hours</button>
    </div>
  )
}
