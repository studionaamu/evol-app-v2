import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon'
import { legalDocs, strings, type LegalDocId } from '../content/strings'

/* ============================================================
   FEUILLE LÉGALE — CGU, confidentialité, mentions, aide.
   Même surface depuis la connexion et le consentement.
   ============================================================ */

export function LegalSheet({ open, doc, onClose }: {
  open: boolean
  doc: LegalDocId
  onClose: () => void
}) {
  const [active, setActive] = useState<LegalDocId>(doc)
  const sheetRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (open) setActive(doc)
  }, [open, doc])

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = sheetRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable || focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      previous?.focus()
    }
  }, [open])

  if (!open) return null

  const content = legalDocs[active]
  const ids = Object.keys(legalDocs) as LegalDocId[]

  return createPortal((
    <div className="spec-sheet-backdrop legal-backdrop" onClick={onClose}>
      <div
        ref={sheetRef}
        className="spec-sheet legal-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-title"
        onClick={event => event.stopPropagation()}
      >
        <div className="spec-sheet-handle" />
        <div className="spec-sheet-top">
          <span>{strings.legal.kicker}</span>
          <button ref={closeRef} className="icon-btn" onClick={onClose} aria-label={strings.common.close}>
            <Icon name="close" size={16} />
          </button>
        </div>

        <h2 id="legal-title">{content.title}</h2>
        <p className="legal-intro">{content.intro}</p>

        <div className="legal-tabs" role="tablist" aria-label={strings.legal.kicker}>
          {ids.map(id => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active === id}
              className={'legal-tab' + (active === id ? ' on' : '')}
              onClick={() => setActive(id)}
            >
              {strings.legal.tabs[id]}
            </button>
          ))}
        </div>

        <div className="legal-body" role="tabpanel" aria-label={content.title}>
          {content.sections.map(section => (
            <section className="legal-section" key={section.heading}>
              <h3>{section.heading}</h3>
              {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
            </section>
          ))}
        </div>

        <p className="legal-meta">{strings.legal.updated}</p>
        <button type="button" className="btn btn-primary" onClick={onClose}>{strings.common.close}</button>
      </div>
    </div>
  ), document.body)
}
