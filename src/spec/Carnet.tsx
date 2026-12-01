import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon'
import {
  CARNET_KEY, SPEC_DOMAINS, readCarnetNotes,
  type CarnetNote, type SpecDomainId,
} from './data'

/* ============================================================
   CARNET D’ÉVOLUTION — page complète (Evolia)
   Reprend tous les éléments du carnet de la version classique :
   liste datée, filtre par domaine, ajout de note et confidentialité.
   ============================================================ */

const domainIcon = (id: SpecDomainId) =>
  id === 'sport' ? 'activity' : id === 'nutrition' ? 'heart' : id === 'mental' ? 'sparkle' : 'grid'

const formatNoteDate = (iso: string) => {
  const date = new Date(iso + 'T12:00:00')
  return date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '')
}

export function CarnetPage({ onBack }: { onBack?: () => void }) {
  const [notes, setNotes] = useState<CarnetNote[]>(() => readCarnetNotes())
  const [draft, setDraft] = useState('')
  const [domain, setDomain] = useState<SpecDomainId>('mental')
  const [filter, setFilter] = useState<SpecDomainId | null>(null)
  const [saved, setSaved] = useState(false)
  const today = new Date().toISOString().slice(0, 10)

  const sorted = useMemo(
    () => [...notes]
      .filter(note => !filter || note.domain === filter)
      .sort((a, b) => b.date.localeCompare(a.date)),
    [notes, filter],
  )

  useEffect(() => {
    try { window.localStorage.setItem(CARNET_KEY, JSON.stringify(notes)) } catch { /* stockage indisponible */ }
  }, [notes])

  useEffect(() => {
    if (!saved) return
    const timer = window.setTimeout(() => setSaved(false), 2600)
    return () => window.clearTimeout(timer)
  }, [saved])

  const addNote = () => {
    const text = draft.trim()
    if (!text) return
    setNotes(current => [{ id: 'n' + Date.now(), date: today, domain, text }, ...current])
    setDraft('')
    setSaved(true)
  }

  return (
    <div className="tab-page carnet-page">
      <header className="home-head">
        <div>
          <div className="kicker">CARNET D’ÉVOLUTION</div>
          <p className="home-hello">Votre carnet</p>
          <span className="home-date">{notes.length} entrées · confidentielles par défaut</span>
        </div>
        {onBack && (
          <button className="icon-btn carnet-back" onClick={onBack} aria-label="Retour">
            <Icon name="chevron-left" size={18} />
          </button>
        )}
      </header>

      <section className="carnet-compose">
        <div className="home-section-head">
          <h2>Ajouter une note</h2>
          <span>Aujourd’hui</span>
        </div>
        <textarea
          value={draft}
          onChange={e => setDraft(e.target.value)}
          placeholder="Qu’avez-vous remarqué aujourd’hui ?"
          rows={3}
          maxLength={400}
        />
        <div className="home-note-domains">
          {SPEC_DOMAINS.map(item => (
            <button
              key={item.id}
              className={'home-domain-chip' + (domain === item.id ? ' on' : '')}
              onClick={() => setDomain(item.id)}
              aria-pressed={domain === item.id}
            >
              {item.shortLabel}
            </button>
          ))}
        </div>
        <button className="btn btn-primary home-note-save" disabled={!draft.trim()} onClick={addNote}>
          <Icon name="plus" size={15} /><span>Ajouter au carnet</span>
        </button>
        <p className="carnet-privacy"><Icon name="lock" size={11} /> Vos notes personnelles restent strictement confidentielles et inaccessibles aux organismes tiers.</p>
      </section>

      <div className="carnet-filters">
        <button className={'carnet-filter' + (!filter ? ' on' : '')} onClick={() => setFilter(null)}>Tout</button>
        {SPEC_DOMAINS.map(item => (
          <button
            key={item.id}
            className={'carnet-filter' + (filter === item.id ? ' on' : '')}
            onClick={() => setFilter(filter === item.id ? null : item.id)}
          >
            {item.shortLabel}
          </button>
        ))}
      </div>

      <section className="carnet-list">
        {sorted.map(note => (
          <article className="home-note carnet-note" key={note.id}>
            <div className="home-note-meta">
              <span className="home-note-domain"><Icon name={domainIcon(note.domain)} size={11} /> {SPEC_DOMAINS.find(d => d.id === note.domain)?.label}</span>
              <time>{formatNoteDate(note.date)}</time>
            </div>
            <p>{note.text}</p>
          </article>
        ))}
        {sorted.length === 0 && <p className="home-empty">Aucune note dans ce domaine pour l’instant.</p>}
      </section>

      {saved && createPortal(
        <div className="v1-checkin-toast" role="status"><Icon name="check" size={13} /><span>Note ajoutée à votre carnet.</span></div>,
        document.body,
      )}
    </div>
  )
}
