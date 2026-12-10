import { describe, expect, it } from 'vitest'
import { parseMenu, labelUrl } from './parseMenu.js'

// Trimmed copies of nutrition.umd.edu's markup (December 2026).
const row = (name, href, icons = []) => `
  <div class="row menu-item-row">
    <div class="col-md-8"><a class='menu-item-name' href='${href}' target='_blank'>${name}</a></div>
    ${icons.length ? `<div class="col-md-4">${icons
      .map(([src, alt]) => `<img class='nutri-icon' src="/LegendImages/${src}" alt="${alt}" width="16" height="16">`)
      .join('')}</div>` : ''}
  </div>`

const MENU = `<!Doctype html><html><body>
<ul class="nav nav-tabs" role="tablist">
  <li class="nav-item"><a class="nav-link active" id="tab-1" href="#pane-1" aria-controls="pane-1">Breakfast</a></li>
  <li class="nav-item"><a class="nav-link" id="tab-2" href="#pane-2" aria-controls="pane-2">Lunch</a></li>
</ul>
<div class="tab-content">
  <div class="tab-pane fade active show" id="pane-1">
    <div class="card"><div class="card-body">
      <h3 class="card-title"> Broiler Works</h3>
      <div class="card-text">
        ${row('French Toast', 'label.aspx?RecNumAndPort=119370*1', [
          ['icons_2016_dairy.gif', 'Contains dairy'],
          ['icons_2016_egg.gif', 'Contains egg'],
          ['icons_2016_vegetarian.gif', 'vegetarian'],
        ])}
        ${row('Scrambled Eggs', 'label.aspx?RecNumAndPort=040060*4 1/2', [['icons_2016_egg.gif', 'Contains egg']])}
      </div>
    </div></div>
    <div class="card"><div class="card-body">
      <h3 class="card-title"> Broiler Works Sides</h3>
      <div class="card-text">
        ${row('Apple Filling', 'label.aspx?RecNumAndPort=090432*3')}
        ${row('Halal Chicken', 'label.aspx?RecNumAndPort=1*1', [
          ['icons_2022_HalalFriendly.gif', 'HalalFriendly'],
          ['icons_2026_pea_protein.gif', 'Contains pea_protein'],
          ['icons_2016_Shellfish.png', 'Contains Shellfish'],
        ])}
      </div>
    </div></div>
  </div>
  <div class="tab-pane fade" id="pane-2">
    <div class="card"><div class="card-body">
      <h3 class="card-title">Harvest</h3>
      <div class="card-text">
        ${row('Kimchi &amp; Rice', 'label.aspx?RecNumAndPort=100218*1', [['icons_2016_vegan.gif', 'vegan'], ['icons_2099_mystery.gif', 'Contains mystery']])}
      </div>
    </div></div>
  </div>
</div>
</body></html>`

const NO_DATA = `<!Doctype html><html><body>
<select id="location-select-menu"><option value='16'>South Campus</option></select>
<h3 class="mt-3" style="text-align: center">NO DATA AVAILABLE</h3>
<h3><strong>Legend </strong></h3>
<ul id="legend"><li><img src="https://nutrition.umd.edu/LegendImages/icons_2016_dairy.gif" alt="">Contains Dairy</li></ul>
</body></html>`

describe('parseMenu', () => {
  const { meals } = parseMenu(MENU)

  it('reads meals in tab order', () => {
    expect(meals.map((m) => m.name)).toEqual(['Breakfast', 'Lunch'])
  })

  it('reads stations and items under each meal', () => {
    const [breakfast, lunch] = meals
    expect(breakfast.stations.map((s) => s.name)).toEqual(['Broiler Works', 'Broiler Works Sides'])
    expect(breakfast.stations[0].items.map((i) => i.name)).toEqual(['French Toast', 'Scrambled Eggs'])
    expect(lunch.stations[0].items[0].name).toBe('Kimchi & Rice')
  })

  it('turns icons into tag keys', () => {
    const [toast] = meals[0].stations[0].items
    expect(toast.tags).toEqual(['dairy', 'egg', 'vegetarian'])
    const halal = meals[0].stations[1].items[1]
    expect(halal.tags).toEqual(['halal', 'pea_protein', 'shellfish'])
    expect(meals[1].stations[0].items[0].tags).toEqual(['vegan', 'mystery'])
  })

  it('handles items without icons', () => {
    expect(meals[0].stations[1].items[0]).toEqual({ name: 'Apple Filling', recNum: '090432*3', tags: [] })
  })

  it('keeps the label id, spaces included', () => {
    const eggs = meals[0].stations[0].items[1]
    expect(eggs.recNum).toBe('040060*4 1/2')
    expect(labelUrl(eggs.recNum)).toBe('https://nutrition.umd.edu/label.aspx?RecNumAndPort=040060*4%201%2F2')
  })

  it('returns no meals for a day with nothing posted', () => {
    expect(parseMenu(NO_DATA)).toEqual({ meals: [] })
  })
})
