import { useEffect, useRef } from 'react'

/**
 * A modal panel on the native <dialog>, so focus, Escape and screen readers
 * behave. variant "sheet" rises from the bottom on phones and is centered on
 * wide screens; "side" slides in from the right on wide screens.
 */
export default function Sheet({ open, onClose, title, variant = 'sheet', children }) {
  const ref = useRef(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={`sheet sheet-${variant}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      {open && (
        <div className="sheet-body">
          <div className="sheet-top">
            <span className="sheet-handle" aria-hidden="true" />
            <button type="button" className="icon-btn sheet-close" onClick={onClose} aria-label="Close">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}
