// locationNum values from the hall picker on nutrition.umd.edu, in the site's order.
export const HALLS = [
  { id: '16', name: 'South Campus', short: 'South' },
  { id: '19', name: 'Yahentamitsi Dining Hall', short: 'Yahentamitsi' },
  { id: '51', name: '251 North', short: '251 North' },
]

export const hallById = (id) => HALLS.find((h) => h.id === id)
