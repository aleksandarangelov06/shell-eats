import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import HallPicker from './components/HallPicker.jsx'
import DateStrip from './components/DateStrip.jsx'
import MealTabs from './components/MealTabs.jsx'
import FilterBar from './components/FilterBar.jsx'
import StationList from './components/StationList.jsx'
import { Notice, Skeleton, UpdatedLine } from './components/StatusBanner.jsx'
import Sheet from './components/Sheet.jsx'
import ItemSheet from './components/ItemSheet.jsx'
import SettingsPanel from './components/SettingsPanel.jsx'
import HallStatus from './components/HallStatus.jsx'
import UpdateBar from './components/UpdateBar.jsx'
import HoursSheet from './components/HoursSheet.jsx'
import { useHistoryOverlay } from './hooks/useHistoryOverlay.js'
import { dayHours, getHours, hallStatus, peekHours } from './data/hours.js'
import { SettingsContext, useSettings } from './settings.js'
import { HALLS, hallById } from './data/halls.js'
import { upcomingDates } from './data/dates.js'
import { defaultMealIndex } from './data/currentMeal.js'
import { getMenu, peekMenu } from './data/menuSource.js'
import { usePersistentState } from './storage.js'

const NO_FILTERS = { query: '', diets: [], avoid: [] }

function filterStations(stations, { query, diets, avoid }) {
  const q = query.trim().toLowerCase()
  return stations
    .map((s) => {
      const stationHit = q && s.name.toLowerCase().includes(q)
      const items = s.items.filter(
        (it) =>
          (!q || stationHit || it.name.toLowerCase().includes(q)) &&
          diets.every((d) => it.tags.includes(d)) &&
          !avoid.some((a) => it.tags.includes(a)),
      )
      return { ...s, items }
    })
    .filter((s) => s.items.length > 0)
}

export default function App() {
  const [now, setNow] = useState(() => Date.now())
  const [hallId, setHallId] = usePersistentState('shelleats.hall', HALLS[0].id)
  const [pickedDate, setPickedDate] = useState(null)
  const [mealName, setMealName] = useState(null)
  const [filters, setFilters] = usePersistentState('shelleats.filters', NO_FILTERS)
  const [result, setResult] = useState(null)
  const [reload, setReload] = useState(0)
  const [settings, updateSettings] = useSettings()
  const [selected, setSelected] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const closeItem = useHistoryOverlay(Boolean(selected), () => setSelected(null))
  const closeSettings = useHistoryOverlay(settingsOpen, () => setSettingsOpen(false))
  const headerRef = useRef(null)
  const [hoursOpen, setHoursOpen] = useState(false)
  const closeHours = useHistoryOverlay(hoursOpen, () => setHoursOpen(false))
  const [hours, setHours] = useState(() => peekHours())
  const [hoursError, setHoursError] = useState(false)

  // Hours change rarely; getHours keeps a copy for three hours.
  useEffect(() => {
    let alive = true
    getHours().then(
      (h) => alive && (setHours(h), setHoursError(false)),
      () => alive && setHoursError(true),
    )
    return () => {
      alive = false
    }
  }, [reload])

  // The PC sidebar sticks just under the header, whatever height it wraps to.
  useEffect(() => {
    const el = headerRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--header-h', `${el.offsetHeight + 20}px`))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // A clock for "updated X min ago" and for rolling over to a new day.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000)
    const onShow = () => {
      if (document.visibilityState === 'visible') {
        setNow(Date.now())
        setReload((n) => n + 1)
      }
    }
    document.addEventListener('visibilitychange', onShow)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onShow)
    }
  }, [])

  const today = upcomingDates(1, new Date(now))[0]
  const dates = useMemo(() => upcomingDates(7, new Date(`${today}T12:00:00Z`)), [today])
  const date = pickedDate && dates.includes(pickedDate) ? pickedDate : dates[0]
  const hall = hallById(hallId) ?? HALLS[0]
  const key = `${hall.id}|${date}`

  useEffect(() => {
    let alive = true
    getMenu(hall.id, date).then(
      (r) => alive && setResult({ key, ...r }),
      (e) => alive && setResult({ key, error: e.name === 'AbortError' ? 'The menu site took too long to answer.' : e.message }),
    )
    return () => {
      alive = false
    }
  }, [hall.id, date, key, reload])

  const refresh = () => {
    const k = key
    setResult((r) => (r?.key === k ? { ...r, refreshing: true } : r))
    getMenu(hall.id, date, { force: true }).then(
      (r) => setResult((cur) => (cur?.key === k || !cur ? { key: k, ...r } : cur)),
      (e) => setResult((cur) => (cur?.key === k ? { ...cur, refreshing: false, stale: Boolean(cur.menu), error: cur.menu ? undefined : e.message } : cur)),
    )
  }

  // Show a cached copy straight away while the network answers.
  const peeked = useMemo(() => peekMenu(hall.id, date), [hall.id, date])
  const current = result?.key === key ? result : peeked ? { key, ...peeked } : null
  const loading = result?.key !== key || Boolean(result?.refreshing)

  const meals = current?.menu?.meals ?? []
  const mealNames = meals.map((m) => m.name)
  let mealIndex = mealName ? mealNames.indexOf(mealName) : -1
  if (mealIndex < 0) mealIndex = defaultMealIndex(mealNames, new Date(now))
  const meal = meals[mealIndex]

  const status = hours ? hallStatus(hours.hours, hall.hoursName, date, new Date(now)) : hoursError ? { kind: 'unknown', text: 'Couldn’t load today’s hours' } : null
  const day = hours ? dayHours(hours.hours, hall.hoursName, date) : null

  const shown = useMemo(() => (meal ? filterStations(meal.stations, filters) : []), [meal, filters])
  const filtering = filters.query.trim() || filters.diets.length || filters.avoid.length

  let body
  if (!current && loading) body = <Skeleton />
  else if (!current?.menu)
    body = (
      <Notice
        title="Couldn't load the menu"
        action={<button type="button" className="btn" onClick={() => setReload((n) => n + 1)}>Try again</button>}
      >
        {current?.error ?? 'Something went wrong.'} Check your connection and try again.
      </Notice>
    )
  else if (!meals.length)
    body = <Notice title="No menu posted for this day">{hall.name} hasn't published a menu for this date yet, or it's closed.</Notice>
  else if (!shown.length)
    body = (
      <Notice
        title={filtering ? 'Nothing matches your filters' : 'Nothing listed for this meal'}
        action={filtering ? <button type="button" className="btn" onClick={() => setFilters(NO_FILTERS)}>Clear filters</button> : null}
      />
    )
  else body = <StationList stations={shown} onOpen={(item, station) => setSelected({ item, station })} />

  return (
    <SettingsContext.Provider value={settings}>
      <div className="app">
        <header className="top" ref={headerRef}>
          <div className="top-row">
            <div className="brand">
              <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width="28" height="28" />
              <h1>Shell Eats</h1>
            </div>
            <HallPicker value={hall.id} onChange={setHallId} />
            <button type="button" className="icon-btn gear" aria-label="Settings" onClick={() => setSettingsOpen(true)}>
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.3h-4L10.7 6a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1l.3 2.6h4l.3-2.6a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"
                />
              </svg>
            </button>
          </div>
          <DateStrip dates={dates} value={date} onChange={setPickedDate} now={new Date(now)} />
        </header>

        <main className="layout">
          <aside className="side">
            <HallStatus status={status} onHours={() => setHoursOpen(true)} />
            <MealTabs meals={meals} index={mealIndex} onChange={setMealName} day={day} />
            {meals.length > 0 && <FilterBar filters={filters} onChange={setFilters} />}
            <UpdatedLine fetchedAt={current?.fetchedAt} stale={current?.stale} loading={loading} now={now} onRefresh={refresh} />
          </aside>
          <div className="content">{body}</div>
        </main>

        <footer className="foot">
          <p>
            Menus from <a href="https://nutrition.umd.edu" target="_blank" rel="noopener noreferrer">nutrition.umd.edu</a>.
            Tap an item for nutrition facts.
          </p>
          <p>Not affiliated with the University of Maryland. Menus can change, so check with staff about allergens.</p>
        </footer>

        <UpdateBar />

        <Sheet open={Boolean(selected)} onClose={closeItem} title={selected?.item.name ?? 'Item'}>
          {selected && <ItemSheet item={selected.item} station={selected.station} />}
        </Sheet>
        <Sheet open={hoursOpen} onClose={closeHours} title="Dining hall hours">
          {hoursOpen && <HoursSheet hours={hours} error={hoursError} initialHall={hall.id} dates={dates} now={new Date(now)} />}
        </Sheet>
        <Sheet open={settingsOpen} onClose={closeSettings} title="Settings" variant="side">
          <SettingsPanel settings={settings} onChange={updateSettings} />
        </Sheet>
      </div>
    </SettingsContext.Provider>
  )
}
