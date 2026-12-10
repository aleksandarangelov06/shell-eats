import { checkForUpdate, currentVersion, installUpdate } from '../data/appUpdate.js'
import { useAppUpdate } from '../hooks/useAppUpdate.js'

/** Settings > App updates, shown only inside the APK. */
export default function UpdateSection() {
  const u = useAppUpdate()
  const version = u.current || currentVersion()

  let line
  switch (u.status) {
    case 'checking': line = 'Checking for updates…'; break
    case 'current': line = 'You have the latest version.'; break
    case 'available': line = `Version ${u.latest} is available.`; break
    case 'downloading': line = `Downloading ${u.latest}… ${u.progress}%`; break
    case 'installing': line = 'Opening the installer…'; break
    case 'permission': line = 'Allow Shell Eats to install updates in the settings that opened, then tap Update again.'; break
    case 'error': line = `Couldn’t update: ${u.error}`; break
    default: line = null
  }

  return (
    <section>
      <h3>App updates</h3>
      <div className="update-row">
        <span>
          <span className="toggle-label">Shell Eats {version}</span>
          {line && <span className="muted small block">{line}</span>}
        </span>
        {u.status === 'available' || u.status === 'permission' || (u.status === 'error' && u.url) ? (
          <button type="button" className="btn small-btn" onClick={installUpdate}>Update</button>
        ) : (
          <button
            type="button"
            className="btn-outline small-btn"
            disabled={u.status === 'checking' || u.status === 'downloading'}
            onClick={() => checkForUpdate()}
          >
            Check
          </button>
        )}
      </div>
      {u.status === 'downloading' && (
        <span className="update-progress" aria-hidden="true"><span style={{ width: `${u.progress}%` }} /></span>
      )}
    </section>
  )
}
