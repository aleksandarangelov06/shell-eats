// locationNum values from the hall picker on nutrition.umd.edu, in the site's order.
export const HALLS = [
// hoursName is the hall's name in the dining hours sheet (data/hours.js).
  { id: '16', name: 'South Campus', short: 'South', hoursName: 'South Campus' },
  { id: '19', name: 'Yahentamitsi Dining Hall', short: 'Yahentamitsi', hoursName: 'Yahentamitsi' },
  { id: '51', name: '251 North', short: '251 North', hoursName: '251 North' },
]

export const hallById = (id) => HALLS.find((h) => h.id === id)
