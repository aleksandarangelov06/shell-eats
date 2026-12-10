import { useEffect } from 'react'
import { installUpdate, isSkipped, launchCheck, skipVersion } from '../data/appUpdate.js'
import { useAppUpdate } from '../hooks/useAppUpdate.js'

/** Offers a new version found by the launch check, then shows the download (APK only). */
export default function UpdateBar() {
  const u = useAppUpdate()

  useEffect(() => {
    const t = setTimeout(launchCheck, 4000)
    return () => clearTimeout(t)
  }, [])

  if (u.origin !== 'launch') return null
  if (u.status === 'available' && isSkipped(u.latest)) return null
  if (!['available', 'downloading', 'permission', 'error'].includes(u.status)) return null
  if (u.status === 'error' && !u.url) return null // a failed quiet check isn't worth a bar

  return (
    <div className="update-bar" role="status">
      {u.status === 'downloading' && (
        <>
          <span className="update-text">Downloading Shell Eats {u.latest}… {u.progress}%</span>
          <span className="update-progress" aria-hidden="true"><span style={{ width: `${u.progress}%` }} /></span>
        </>
      )}
      {u.status === 'available' && (
        <>
          <span className="update-text">Shell Eats {u.latest} is available</span>
          <button type="button" className="link-btn" onClick={() => skipVersion(u.latest)}>Later</button>
          <button type="button" className="btn small-btn" onClick={installUpdate}>Update</button>
        </>
      )}
      {u.status === 'permission' && (
        <>
          <span className="update-text">Allow Shell Eats to install updates, then tap Update again.</span>
          <button type="button" className="btn small-btn" onClick={installUpdate}>Update</button>
        </>
      )}
      {u.status === 'error' && (
        <>
          <span className="update-text">Update failed: {u.error}</span>
          <button type="button" className="link-btn" onClick={() => skipVersion(u.latest)}>Dismiss</button>
          <button type="button" className="btn small-btn" onClick={installUpdate}>Retry</button>
        </>
      )}
    </div>
  )
}
