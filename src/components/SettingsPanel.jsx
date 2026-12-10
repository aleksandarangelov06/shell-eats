import { IN_APK } from '../data/appUpdate.js'
import UpdateSection from './UpdateSection.jsx'

// The download only makes sense in a browser on Android, not inside the APK
// (which is served from appassets.androidplatform.net) or on iPhone and PC.
const SHOW_APK =
  typeof navigator !== 'undefined' &&
  /Android/i.test(navigator.userAgent) &&
  location.hostname !== 'appassets.androidplatform.net'

// Always the newest release's APK (built and signed on the dev PC by release.ps1).
const APK_URL = 'https://github.com/aleksandarangelov06/shell-eats/releases/latest/download/ShellEats.apk'

const THEMES = [
  ['system', 'System'],
  ['light', 'Light'],
  ['dark', 'Dark'],
]

function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="toggle-row">
      <span>
        <span className="toggle-label">{label}</span>
        {hint && <span className="muted small block">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

export default function SettingsPanel({ settings, onChange }) {
  return (
    <div className="settings">
      <h2>Settings</h2>

      <section>
        <h3>Theme</h3>
        <div className="segmented" role="radiogroup" aria-label="Theme">
          {THEMES.map(([value, name]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={settings.theme === value}
              className={settings.theme === value ? 'on' : ''}
              onClick={() => onChange({ theme: value })}
            >
              {name}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3>Menu</h3>
        <Toggle
          label="Health ratings"
          hint="A to E grade and calories on each item"
          checked={settings.ratings}
          onChange={(v) => onChange({ ratings: v })}
        />
        <Toggle
          label="Food pictures"
          hint="An illustration of each kind of food"
          checked={settings.pictures}
          onChange={(v) => onChange({ pictures: v })}
        />
      </section>

      {IN_APK() && <UpdateSection />}

      {SHOW_APK && (
        <section>
          <h3>Android app</h3>
          <a className="btn apk-btn" href={APK_URL} rel="noopener">
            Download the Android app
          </a>
          <p className="muted small">
            About 3 MB. Open the file once it downloads and allow installs from your browser when Android asks.
            Play Protect may warn that the app is unknown, since it isn’t from the Play Store yet.
          </p>
        </section>
      )}

      <section className="about">
        <h3>About the ratings</h3>
        <p>
          Grades come from each item’s nutrition label, compared per 100 calories. Fiber and protein raise the grade.
          Saturated fat, sodium, sugar and very large servings lower it. They’re a quick guide, not dietary advice.
        </p>
        <div className="grade-key">
          {['A', 'B', 'C', 'D', 'E'].map((g) => <span key={g} className={`grade grade-${g}`}>{g}</span>)}
          <span className="muted small">best to least healthy</span>
        </div>
      </section>

      <section className="about">
        <h3>About Shell Eats</h3>
        <p>Menus and nutrition facts come live from nutrition.umd.edu. Pictures show the kind of food, not the actual dish.</p>
        <p>Not affiliated with the University of Maryland. Menus can change, so check with dining staff about allergens.</p>
        <p className="muted small">Food illustrations: Fluent Emoji by Microsoft (MIT license). Version 0.3</p>
      </section>
    </div>
  )
}
