import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon'
import { useStore } from '../store'
import {
  SPEC_DOMAINS, type SpecDomainId,
} from './data'

/* ============================================================
   CARNET D’ÉVOLUTION — page complète (Evolia)
   Une carte d’entrée au premier plan : écriture libre ou note
   vocale transcrite et synthétisée par EVA. L’historique est
   regroupé dans un bloc repliable pour garder la page lisible.
   ============================================================ */

const domainIcon = (id: SpecDomainId) =>
  id === 'sport' ? 'activity' : id === 'nutrition' ? 'heart' : id === 'mental' ? 'sparkle' : 'grid'

const formatNoteDate = (iso: string) => {
  const date = new Date(iso + 'T12:00:00')
  return date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '')
}

const formatVoiceTime = (seconds: number) => `0:${String(seconds % 60).padStart(2, '0')}`

const VOICE_DEMO = {
  domain: 'mental' as SpecDomainId,
  transcript: 'Ce soir, j’ai fait la respiration avant de me coucher et je me suis endormi plus vite. Je me suis réveillé une seule fois, vers trois heures, puis je me suis rendormi.',
  summary: [
    'Respiration guidée réalisée avant le coucher.',
    'Endormissement plus rapide et un seul réveil nocturne.',
    'Sommeil ressenti comme plus réparateur ce matin.',
  ],
}

export function CarnetPage({ onBack }: { onBack?: () => void }) {
  const { carnetNotes: notes, addCarnetNote, emptyPreview, setEmptyPreview } = useStore()
  const [mode, setMode] = useState<'write' | 'voice'>('write')
  const [draft, setDraft] = useState('')
  const [summary, setSummary] = useState('')
  const [domain, setDomain] = useState<SpecDomainId>('mental')
  const [detectedDomain, setDetectedDomain] = useState<SpecDomainId | null>(null)
  const [filter, setFilter] = useState<SpecDomainId | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [saved, setSaved] = useState(false)
  const [recording, setRecording] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [secs, setSecs] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const today = new Date().toISOString().slice(0, 10)
  const visibleNotes = emptyPreview ? [] : notes
  const showEvaDraft = mode === 'voice' && Boolean(draft.trim())

  const sorted = useMemo(
    () => [...visibleNotes]
      .filter(note => !filter || note.domain === filter)
      .sort((a, b) => b.date.localeCompare(a.date)),
    [visibleNotes, filter],
  )

  useEffect(() => {
    if (!saved) return
    const timer = window.setTimeout(() => setSaved(false), 2600)
    return () => window.clearTimeout(timer)
  }, [saved])

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current) }, [])

  const stopTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = null
  }

  const switchMode = (next: 'write' | 'voice') => {
    if (recording) stopTimer()
    setRecording(false)
    setAnalyzing(false)
    setSecs(0)
    setMode(next)
    setDraft('')
    setSummary('')
    setDetectedDomain(null)
    setFilter(null)
  }

  const startRecording = () => {
    if (recording) return
    setMode('voice')
    setDraft('')
    setSummary('')
    setDetectedDomain(null)
    setSecs(0)
    setRecording(true)
    timerRef.current = setInterval(() => setSecs(value => value + 1), 1000)
  }

  const finishRecording = () => {
    if (!recording) return
    stopTimer()
    setRecording(false)
    setAnalyzing(true)
    window.setTimeout(() => {
      setDraft(VOICE_DEMO.transcript)
      setSummary(VOICE_DEMO.summary.join('\n'))
      setDomain(VOICE_DEMO.domain)
      setDetectedDomain(VOICE_DEMO.domain)
      setAnalyzing(false)
      setSecs(0)
    }, 1100)
  }

  const addNote = () => {
    const text = draft.trim()
    if (!text) return
    if (emptyPreview) setEmptyPreview(false)
    addCarnetNote({
      date: today,
      domain,
      text,
      summary: summary.split('\n').map(item => item.trim()).filter(Boolean),
      transcription: mode === 'voice',
      source: mode === 'voice' ? 'voice' : 'manual',
    })
    setDraft('')
    setSummary('')
    setDetectedDomain(null)
    setMode('write')
    setSaved(true)
  }

  return (
    <div className="tab-page carnet-page">
      <header className="home-head">
        <div>
          <div className="kicker">CARNET D’ÉVOLUTION</div>
          <p className="home-hello">Votre carnet</p>
          <span className="home-date">{visibleNotes.length} entrées · confidentielles par défaut</span>
        </div>
        {onBack && (
          <button className="icon-btn carnet-back" onClick={onBack} aria-label="Retour">
            <Icon name="chevron-left" size={18} />
          </button>
        )}
      </header>

      <section className="carnet-compose carnet-compose-card">
        <div className="carnet-compose-head">
          <div>
            <h2>Nouvelle entrée</h2>
            <span>Écrivez librement, ou laissez EVA structurer votre note vocale.</span>
          </div>
          <div className="carnet-mode-switch" role="tablist" aria-label="Mode de saisie">
            <button
              role="tab"
              aria-selected={mode === 'write'}
              className={mode === 'write' ? 'on' : ''}
              onClick={() => switchMode('write')}
              disabled={recording || analyzing}
            >
              Écrire
            </button>
            <button
              role="tab"
              aria-selected={mode === 'voice'}
              className={mode === 'voice' ? 'on' : ''}
              onClick={() => switchMode('voice')}
              disabled={recording || analyzing}
            >
              Note vocale
            </button>
          </div>
        </div>

        {mode === 'write' && (
          <textarea
            id="carnet-note-input"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            placeholder="Qu’avez-vous remarqué aujourd’hui ?"
            rows={3}
            maxLength={400}
            aria-label="Note du carnet"
          />
        )}

        {mode === 'voice' && !showEvaDraft && (
          <div className="carnet-voice-entry">
            {!recording && !analyzing && (
              <>
                <span className="carnet-voice-orb"><Icon name="mic" size={18} /></span>
                <strong>Enregistrez, EVA s’occupe de la synthèse.</strong>
                <p>Votre voix est transcrite puis résumée en points clés. Vous relisez avant d’enregistrer.</p>
                <button className="btn btn-primary carnet-voice-start" onClick={startRecording}>
                  <Icon name="mic" size={15} /><span>Démarrer la note vocale</span>
                </button>
              </>
            )}

            {recording && (
              <div className="journal-recording" role="status" aria-live="polite">
                <div className="journal-recording-head">
                  <span className="journal-recording-dot" /> <strong>Enregistrement en cours</strong>
                  <time>{formatVoiceTime(secs)}</time>
                </div>
                <div className="journal-wave" aria-hidden>
                  {Array.from({ length: 18 }, (_, index) => <i key={index} style={{ animationDelay: `${-index * .08}s` }} />)}
                </div>
                <button className="btn btn-primary journal-stop" onClick={finishRecording}>
                  <Icon name="check" size={14} /><span>Terminer et analyser</span>
                </button>
              </div>
            )}

            {analyzing && (
              <div className="journal-transcribing" role="status" aria-live="polite">
                <span className="journal-transcribing-orb" /> <strong>EVA transcrit et analyse votre note…</strong>
                <small>Synthèse factuelle et domaine détecté en cours.</small>
              </div>
            )}
          </div>
        )}

        {mode === 'voice' && showEvaDraft && (
          <>
            {detectedDomain && (
              <div className="journal-detected">
                <Icon name="sparkle" size={11} /> Domaine détecté · {SPEC_DOMAINS.find(item => item.id === detectedDomain)?.label}
              </div>
            )}
            <textarea
              value={draft}
              onChange={e => setDraft(e.target.value)}
              placeholder="Relire ou modifier la transcription…"
              rows={4}
              maxLength={600}
              aria-label="Transcription de la note vocale"
            />
            <div className="journal-summary-edit">
              <span><Icon name="sparkle" size={11} /> Synthèse EVA · éditable</span>
              <textarea
                value={summary}
                onChange={e => setSummary(e.target.value)}
                rows={3}
                aria-label="Synthèse EVA"
              />
            </div>
          </>
        )}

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
          <Icon name={mode === 'voice' ? 'check' : 'plus'} size={15} />
          <span>{mode === 'voice' ? 'Enregistrer la note transcrite' : 'Ajouter au carnet'}</span>
        </button>
        <p className="carnet-privacy"><Icon name="lock" size={11} /> Vos notes personnelles restent strictement confidentielles et inaccessibles aux organismes tiers.</p>
      </section>

      <section className={'carnet-history' + (historyOpen ? ' open' : '')}>
        <button
          className="carnet-history-toggle"
          onClick={() => setHistoryOpen(value => !value)}
          aria-expanded={historyOpen}
          aria-controls="carnet-history"
        >
          <span>Entrées précédentes</span>
          <em>{visibleNotes.length}</em>
          <Icon name="chevron-right" size={15} />
        </button>

        {historyOpen && (
          <div id="carnet-history">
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

            <div className="carnet-list">
              {sorted.map(note => (
                <article className="home-note carnet-note" key={note.id}>
                  <div className="home-note-meta">
                    <span className="home-note-domain"><Icon name={domainIcon(note.domain)} size={11} /> {SPEC_DOMAINS.find(d => d.id === note.domain)?.label}</span>
                    <time>{formatNoteDate(note.date)}</time>
                  </div>
                  {note.transcription && <span className="journal-eva-badge"><Icon name="sparkle" size={10} /> Transcription EVA</span>}
                  <p>{note.text}</p>
                  {note.summary && note.summary.length > 0 && (
                    <div className="journal-note-summary">
                      <span>Synthèse EVA</span>
                      <ul>{note.summary.map((item, index) => <li key={index}>{item}</li>)}</ul>
                    </div>
                  )}
                </article>
              ))}
              {visibleNotes.length === 0 && (
                <div className="home-empty home-empty-action carnet-empty-state">
                  <span className="home-empty-ico"><Icon name="edit" size={18} /></span>
                  <p>Votre carnet est prêt pour vos premières notes.</p>
                </div>
              )}
              {visibleNotes.length > 0 && sorted.length === 0 && <p className="home-empty">Aucune note dans ce domaine pour l’instant.</p>}
            </div>
          </div>
        )}
      </section>

      {saved && createPortal(
        <div className="v1-checkin-toast" role="status"><Icon name="check" size={13} /><span>Note ajoutée à votre carnet.</span></div>,
        document.body,
      )}
    </div>
  )
}
