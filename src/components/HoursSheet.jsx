import { useState } from 'react'
import { HALLS } from '../data/halls.js'
import { dayLabel } from '../data/dates.js'
import { HOURS_PAGE_URL, dayHours } from '../data/hours.js'
import HallPicker from './HallPicker.jsx'

const pretty = (text) => (text ? text.replace(/\s*-\s*/g, ' to ') : 'Not posted')

export default function HoursSheet({ hours, error, initialHall, dates, now }) {
  const [hallId, setHallId] = useState(initialHall)
  const hall = HALLS.find((h) => h.id === hallId) ?? HALLS[0]

  return (
    <div className="hours-sheet">
      <h2>Dining hall hours</h2>
      <HallPicker value={hall.id} onChange={setHallId} />
      {!hours && <p className="muted">{error ? 'Couldn’t load the hours. Check your connection.' : 'Loading hours…'}</p>}
      {hours && (
        <div className="hours-days">
          {dates.map((iso, i) => {
            const day = dayHours(hours.hours, hall.hoursName, iso)
            const allClosed = day?.every((d) => d.ranges && d.ranges.length === 0)
            return (
              <section key={iso} className={`hours-day${i === 0 ? ' today' : ''}`}>
                <h3>{dayLabel(iso, now)}</h3>
                {!day && <p className="muted small">Not posted</p>}
                {day && allClosed && <p className="closed-text">Closed</p>}
                {day && !allClosed && (
                  <dl>
                    {day.map((d) => (
                      <div key={d.meal} className={d.ranges && !d.ranges.length ? 'closed-row' : ''}>
                        <dt>{d.label}</dt>
                        <dd>{pretty(d.text)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </section>
            )
          })}
        </div>
      )}
      <a className="btn-outline" href={HOURS_PAGE_URL} target="_blank" rel="noopener noreferrer">
        Official hours on dining.umd.edu
      </a>
      <p className="muted small">
        Hours come from UMD Dining’s posted schedule and can change on short notice, especially around holidays and breaks.
      </p>
    </div>
  )
}
