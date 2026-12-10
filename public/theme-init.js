// Runs before the page paints, so a chosen light or dark theme doesn't flash
// the system one first. Kept as a file because the CSP blocks inline scripts.
try {
  var s = JSON.parse(localStorage.getItem('shelleats.settings') || '{}')
  if (s.theme === 'light' || s.theme === 'dark') document.documentElement.dataset.theme = s.theme
} catch {
  // Storage blocked: follow the system theme.
}
