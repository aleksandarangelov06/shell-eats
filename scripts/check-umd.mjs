// Fetches today's real menu for every hall and prints what the parser found.
// Run it when menus look wrong: zero stations on an open day usually means
// nutrition.umd.edu changed its markup.
//
//   npm run check:umd            today
//   npm run check:umd -- 2       two days from today
import process from 'node:process'
import { Window } from 'happy-dom'
import { HALLS } from '../src/data/halls.js'
import { campusIsoDate, toUmdDate } from '../src/data/dates.js'
import { parseMenu } from '../src/data/parseMenu.js'

const offset = Number(process.argv[2] ?? 0)
const iso = campusIsoDate(offset)
const { DOMParser } = new Window()
let failed = false

console.log(`Menus for ${iso}`)
for (const hall of HALLS) {
  const url = `https://nutrition.umd.edu/?locationNum=${hall.id}&dtdate=${encodeURIComponent(toUmdDate(iso))}`
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const { meals } = parseMenu(await res.text(), DOMParser)
    if (!meals.length) {
      console.log(`  ${hall.name}: no menu posted`)
      continue
    }
    const parts = meals.map((m) => {
      const items = m.stations.reduce((n, s) => n + s.items.length, 0)
      const tagged = m.stations.reduce((n, s) => n + s.items.filter((i) => i.tags.length).length, 0)
      return `${m.name} ${m.stations.length} stations / ${items} items (${tagged} tagged)`
    })
    console.log(`  ${hall.name}: ${parts.join('; ')}`)
    if (meals.some((m) => !m.stations.length)) failed = true
  } catch (err) {
    console.log(`  ${hall.name}: FAILED ${err.message}`)
    failed = true
  }
}
process.exitCode = failed ? 1 : 0
