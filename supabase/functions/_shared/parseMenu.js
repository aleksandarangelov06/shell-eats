import { tagKeyFromIcon } from './tags.js'

const clean = (s) => (s ?? '').replace(/\s+/g, ' ').trim()

function recNumFromHref(href) {
  const q = (href ?? '').split('?')[1]
  if (!q) return null
  for (const part of q.split('&')) {
    const [k, v = ''] = part.split('=')
    if (k.toLowerCase() === 'recnumandport') {
      try {
        return decodeURIComponent(v.replace(/\+/g, ' '))
      } catch {
        return v
      }
    }
  }
  return null
}

/**
 * Parses one menu page from nutrition.umd.edu (?locationNum=..&dtdate=..),
 * which holds every meal for that hall and day.
 *
 * Returns { meals: [{ name, stations: [{ name, items: [{ name, recNum, tags }] }] }] }.
 * A day with nothing posted gives meals: [].
 *
 * Only standard DOM calls, so it runs on the browser's DOMParser, happy-dom
 * in Node, or a DOM library in a future server function.
 */
export function parseMenu(html, DOMParserImpl = globalThis.DOMParser) {
  const doc = new DOMParserImpl().parseFromString(html, 'text/html')
  const meals = []

  for (const tab of doc.querySelectorAll('.nav-tabs a.nav-link')) {
    const paneId = tab.getAttribute('aria-controls') || (tab.getAttribute('href') ?? '').replace(/^#/, '')
    const pane = paneId && doc.getElementById(paneId)
    if (!pane) continue

    const stations = []
    for (const card of pane.querySelectorAll('.card')) {
      const name = clean(card.querySelector('.card-title')?.textContent)
      const items = []
      for (const row of card.querySelectorAll('.menu-item-row')) {
        const link = row.querySelector('a.menu-item-name')
        const itemName = clean(link?.textContent)
        if (!itemName) continue
        const tags = []
        for (const img of row.querySelectorAll('img.nutri-icon')) {
          const key = tagKeyFromIcon(img.getAttribute('src') ?? '', img.getAttribute('alt') ?? '')
          if (key && !tags.includes(key)) tags.push(key)
        }
        items.push({ name: itemName, recNum: recNumFromHref(link.getAttribute('href')), tags })
      }
      if (items.length) stations.push({ name: name || 'Other', items })
    }
    meals.push({ name: clean(tab.textContent), stations })
  }

  return { meals }
}

export const labelUrl = (recNum) =>
  `https://nutrition.umd.edu/label.aspx?RecNumAndPort=${encodeURIComponent(recNum)}`
