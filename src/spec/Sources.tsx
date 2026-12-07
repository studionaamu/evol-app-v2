import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon'
import { SOURCE_METRICS, type SourceMetric } from './data'

/* ============================================================
   CONNEXION D'UN OBJET — 4 écrans
   ============================================================ */

export function JitConsent({ open, title, text, onAllow, onLater }: {
  open: boolean
  title: string
  text: string
  onAllow: () => void
  onLater: () => void
}) {
  if (!open) return null
  return createPortal((
    <div className="spec-sheet-backdrop" onClick={onLater}>
      <div className="spec-sheet spec-jit" onClick={e => e.stopPropagation()}>
        <div className="spec-sheet-handle" />
        <span className="spec-jit-ico"><Icon name="shield" size={20} /></span>
        <h2>{title}</h2>
        <p>{text}</p>
        <div className="spec-jit-actions">
          <button className="btn btn-primary" onClick={onAllow}>Autoriser</button>
          <button className="btn btn-soft" onClick={onLater}>Plus tard</button>
        </div>
        <p className="spec-foot-note"><Icon name="lock" size={11} /> Vous pourrez retirer cet accord à tout moment.</p>
      </div>
    </div>
  ), document.body)
}

export function DeviceFlow({ open, onClose, onConnected }: {
  open: boolean
  onClose: () => void
  onConnected?: (metric: SourceMetric, source: string) => void
}) {
  const [step, setStep] = useState(0)
  const [metric, setMetric] = useState<SourceMetric | null>(null)
  const [source, setSource] = useState('')
  const [healthConsent, setHealthConsent] = useState(false)
  const [history, setHistory] = useState<'history' | 'today'>('history')
  const [connected, setConnected] = useState(false)

  if (!open) return null
  const selected = SOURCE_METRICS.find(item => item.id === metric)
  const close = () => {
    setStep(0); setMetric(null); setSource(''); setHealthConsent(false); setConnected(false); setHistory('history')
    onClose()
  }

  return createPortal((
    <div className="spec-sheet-backdrop" onClick={close}>
      <div className="spec-sheet spec-device-sheet" onClick={e => e.stopPropagation()}>
        <div className="spec-sheet-handle" />
        <div className="spec-sheet-top">
          <span>Connexion · {step + 1} / 4</span>
          <button className="icon-btn" onClick={close} aria-label="Fermer"><Icon name="close" size={16} /></button>
        </div>

        {step === 0 && (
          <>
            <div className="kicker">SOURCES AUTOMATIQUES</div>
            <h2>Que voulez-vous suivre automatiquement ?</h2>
            <p>Une métrique à la fois. Aucune marque ne vous est imposée.</p>
            <div className="spec-metric-list">
              {SOURCE_METRICS.map(item => (
                <button
                  key={item.id}
                  className={'spec-metric-card' + (metric === item.id ? ' on' : '')}
                  onClick={() => { setMetric(item.id); setSource('') }}
                >
                  <span className="spec-domain-ico"><Icon name={item.id === 'sessions' ? 'activity' : item.id === 'weight' ? 'scale' : item.id === 'sleep' ? 'moon' : 'heart'} size={17} /></span>
                  <span><strong>{item.label}</strong><em>{item.detail}</em></span>
                  <span className={'cbox' + (metric === item.id ? ' on' : '')}>{metric === item.id && <Icon name="check" size={12} strokeWidth={2.5} />}</span>
                </button>
              ))}
            </div>
            <button className="btn btn-primary" disabled={!metric} onClick={() => setStep(1)}><span>Voir les sources compatibles</span><Icon name="arrow-right" size={16} /></button>
          </>
        )}

        {step === 1 && selected && (
          <>
            <div className="kicker">SOURCE COMPATIBLE</div>
            <h2>Quelle source pour {selected.label.toLowerCase()} ?</h2>
            <p>Seules les sources compatibles avec cette métrique sont proposées.</p>
            <div className="spec-source-options">
              {selected.sources.map(item => (
                <button key={item} className={'spec-source-option' + (source === item ? ' on' : '')} onClick={() => setSource(item)}>
                  <span className="spec-domain-ico"><Icon name={item.toLowerCase().includes('balance') ? 'scale' : 'watch'} size={18} /></span>
                  <span><strong>{item}</strong><em>{item.toLowerCase().includes('balance') ? 'Poids et composition corporelle' : 'Données lues automatiquement'}</em></span>
                  <span className={'cbox' + (source === item ? ' on' : '')}>{source === item && <Icon name="check" size={12} strokeWidth={2.5} />}</span>
                </button>
              ))}
            </div>
            <div className="spec-device-nav">
              <button className="btn btn-soft" onClick={() => setStep(0)}>Retour</button>
              <button className="btn btn-primary" disabled={!source} onClick={() => setStep(2)}><span>Continuer</span><Icon name="arrow-right" size={16} /></button>
            </div>
          </>
        )}

        {step === 2 && selected && (
          <>
            <div className="kicker">AUTORISATION</div>
            <h2>Ce qui sera lu, et ce qui ne le sera jamais.</h2>
            <div className="spec-auth-scope">
              <span><Icon name="check" size={14} /><strong>Lu :</strong> {selected.detail}</span>
              <span><Icon name="close" size={14} /><strong>Jamais lu :</strong> messages, localisation, contacts, notes personnelles.</span>
              <span><Icon name="shield" size={14} /> Votre coach ne voit rien sans votre accord explicite.</span>
            </div>
            <button className={'spec-consent-card compact' + (healthConsent ? ' on' : '')} onClick={() => setHealthConsent(!healthConsent)} aria-pressed={healthConsent}>
              <span className={'cbox' + (healthConsent ? ' on' : '')}>{healthConsent && <Icon name="check" size={12} strokeWidth={2.5} />}</span>
              <span><strong>J’accepte le traitement de ces données de santé.</strong><em>Uniquement pour cette source et les métriques choisies.</em></span>
            </button>
            <div className="spec-device-nav">
              <button className="btn btn-soft" onClick={() => setStep(1)}>Retour</button>
              <button className="btn btn-primary" disabled={!healthConsent} onClick={() => setStep(3)}><span>Autoriser</span><Icon name="shield" size={16} /></button>
            </div>
            <button className="spec-skip" onClick={close}>Plus tard</button>
          </>
        )}

        {step === 3 && selected && (
          <>
            {!connected ? (
              <>
                <div className="kicker">PREMIER IMPORT</div>
                <h2>{selected.preview}</h2>
                <p>Choisissez ce que vous voulez récupérer. Vous pourrez revenir sur ce choix dans Sources et données.</p>
                <div className="spec-import-choice">
                  <button className={'spec-import-option' + (history === 'history' ? ' on' : '')} onClick={() => setHistory('history')}>
                    <span><strong>Importer l’historique</strong><em>30 jours de données pour donner de la profondeur au radar.</em></span>
                    <span className={'cbox' + (history === 'history' ? ' on' : '')}>{history === 'history' && <Icon name="check" size={12} strokeWidth={2.5} />}</span>
                  </button>
                  <button className={'spec-import-option' + (history === 'today' ? ' on' : '')} onClick={() => setHistory('today')}>
                    <span><strong>Démarrer aujourd’hui</strong><em>Le suivi commence maintenant, sans historique.</em></span>
                    <span className={'cbox' + (history === 'today' ? ' on' : '')}>{history === 'today' && <Icon name="check" size={12} strokeWidth={2.5} />}</span>
                  </button>
                </div>
                <div className="spec-device-nav">
                  <button className="btn btn-soft" onClick={() => setStep(2)}>Retour</button>
                  <button className="btn btn-primary" onClick={() => { setConnected(true); onConnected?.(selected.id, source) }}><span>Importer et connecter</span><Icon name="check" size={16} /></button>
                </div>
              </>
            ) : (
              <div className="spec-connected-done">
                <span className="coach-signup-check"><Icon name="check" size={26} /></span>
                <div className="kicker">CONNECTÉ</div>
                <h2>{source} est connectée.</h2>
                <p>{history === 'history' ? selected.preview : 'Le suivi démarre aujourd’hui.'} La première synchronisation peut prendre quelques minutes.</p>
                <button className="btn btn-primary" onClick={close}><span>Terminer</span><Icon name="arrow-right" size={16} /></button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  ), document.body)
}

/* ============================================================
   RÉGLAGES > SOURCES ET DONNÉES
   ============================================================ */

type SourceState = 'connected' | 'syncing' | 'expired' | 'error' | 'revoked'

const STATE_COPY: Record<SourceState, { label: string; detail: string }> = {
  connected: { label: 'Connecté', detail: 'Dernière synchronisation il y a 3 min.' },
  syncing: { label: 'En cours', detail: 'Synchronisation en cours…' },
  expired: { label: 'Expirée', detail: 'La synchronisation de votre montre est en pause.' },
  error: { label: 'Erreur', detail: 'La source n’a pas répondu. Vos données restent conservées.' },
  revoked: { label: 'Révoquée', detail: 'Source retirée. Votre historique est conservé.' },
}

export function SourcesDataCard() {
  const [flow, setFlow] = useState(false)
  const [who, setWho] = useState(false)
  const [dedup, setDedup] = useState(false)
  const [state, setState] = useState<SourceState>('connected')
  const [showStates, setShowStates] = useState(false)
  const [metrics, setMetrics] = useState({ sessions: true, weight: true, sleep: true, heart: false })
  const [journal, setJournal] = useState<string[]>([
    'Importé depuis votre montre : 3 séances hier.',
    'Balance : poids synchronisé ce matin à 07:42.',
    'Sommeil : 7 h 18 la nuit dernière.',
  ])

  const copy = STATE_COPY[state]

  return (
    <section className="card spec-sources-card">
      <div className="row between" style={{ marginTop: 0, marginBottom: 8 }}>
        <div className="card-kicker" style={{ margin: 0 }}><Icon name="refresh" size={13} /> SOURCES ET DONNÉES</div>
        <button className="link-btn" style={{ fontSize: 11 }} onClick={() => setWho(true)}>Qui voit quoi ?</button>
      </div>

      <div className="spec-source-settings">
        <div className="spec-source-setting">
          <span className="spec-domain-ico"><Icon name="watch" size={18} /></span>
          <div className="spec-source-setting-body">
            <strong>Montre connectée</strong>
            <span className={'spec-source-state ' + state}>{copy.label}</span>
            <em>{copy.detail}</em>
            {state === 'connected' && <button className="spec-inline-action" onClick={() => setState('syncing')}>Synchroniser maintenant</button>}
            {state === 'expired' && <button className="spec-inline-action" onClick={() => setState('connected')}>Reconnecter</button>}
            {state === 'error' && <div className="spec-inline-row"><button onClick={() => setState('connected')}>Réessayer</button><button>Saisir à la main</button></div>}
            {state === 'revoked' && <button className="spec-inline-action" onClick={() => setJournal(current => [...current, 'Données importées supprimées.'])}>Supprimer aussi les données importées</button>}
          </div>
          <Icon name="chevron-right" size={14} />
        </div>

        <div className="spec-source-setting">
          <span className="spec-domain-ico"><Icon name="scale" size={18} /></span>
          <div className="spec-source-setting-body">
            <strong>Balance connectée</strong>
            <span className="spec-source-state connected">Connecté</span>
            <em>Poids synchronisé ce matin à 07:42.</em>
          </div>
          <Icon name="check" size={14} />
        </div>
      </div>

      {showStates && (
        <div className="spec-state-demo">
          <span>Démo des états :</span>
          {(Object.keys(STATE_COPY) as SourceState[]).map(key => (
            <button key={key} className={state === key ? 'on' : ''} onClick={() => setState(key)}>{STATE_COPY[key].label}</button>
          ))}
        </div>
      )}
      <button className="spec-demo-link" onClick={() => setShowStates(!showStates)}>{showStates ? 'Masquer les états' : 'Voir les 5 états possibles'}</button>

      <div className="spec-metric-switches">
        {([
          ['sessions', 'Séances'],
          ['weight', 'Poids'],
          ['sleep', 'Sommeil'],
          ['heart', 'Fréquence cardiaque'],
        ] as const).map(([key, label]) => (
          <button key={key} className={'spec-metric-switch' + (metrics[key] ? ' on' : '')} onClick={() => setMetrics({ ...metrics, [key]: !metrics[key] })} aria-pressed={metrics[key]}>
            <span>{label}</span><span className={'switch' + (metrics[key] ? ' on' : '')}><i /></span>
          </button>
        ))}
      </div>

      <div className="spec-journal">
        <span className="card-kicker"><Icon name="file" size={12} /> JOURNAL</span>
        {journal.slice(-3).reverse().map((line, index) => <p key={index}><Icon name="check" size={11} /> {line}</p>)}
      </div>

      <div className="spec-source-actions">
        <button className="btn btn-soft sm" onClick={() => setFlow(true)}><Icon name="plus" size={14} /><span>Connecter une source</span></button>
        <button className="btn btn-ghost sm" onClick={() => setDedup(true)}><Icon name="refresh" size={14} /><span>Déduplication</span></button>
      </div>

      <DeviceFlow open={flow} onClose={() => setFlow(false)} onConnected={(metric, source) => {
        setJournal(current => [...current, `Source connectée : ${source} · ${metric}.`])
      }} />

      {who && createPortal((
        <div className="spec-sheet-backdrop" onClick={() => setWho(false)}>
          <div className="spec-sheet" onClick={e => e.stopPropagation()}>
            <div className="spec-sheet-handle" />
            <div className="kicker">CONFIDENTIALITÉ</div>
            <h2>Qui voit quoi ?</h2>
            <div className="spec-who-list">
              <div><strong>Votre coach</strong><span>Voit les métriques que vous partagez et les notes que vous choisissez. Jamais votre journal brut.</span></div>
              <div><strong>Vos autres coachs</strong><span>Voient uniquement ce que vous partagez avec l’équipe. Chaque accord est révocable.</span></div>
              <div><strong>Evol</strong><span>Héberge les données en UE. Aucune revente, aucun accès public.</span></div>
            </div>
            <button className="btn btn-primary" onClick={() => setWho(false)}><span>Compris</span></button>
          </div>
        </div>
      ), document.body)}

      {dedup && createPortal((
        <div className="spec-sheet-backdrop" onClick={() => setDedup(false)}>
          <div className="spec-sheet" onClick={e => e.stopPropagation()}>
            <div className="spec-sheet-handle" />
            <div className="kicker">DOUBLE DÉTECTÉ</div>
            <h2>C’est la même séance ?</h2>
            <p>Une séance importée depuis votre montre ressemble à celle que vous avez saisie hier à 18:10.</p>
            <div className="spec-dedup-card">
              <span><Icon name="watch" size={15} /><strong>Montre</strong><em>35 min · 132 bpm</em></span>
              <span><Icon name="hand" size={15} /><strong>Manuel</strong><em>35 min · ressenti 7/10</em></span>
            </div>
            <button className="btn btn-primary" onClick={() => { setDedup(false); setJournal(current => [...current, 'Séance fusionnée : mesures montre + ressenti manuel.']) }}><span>Oui, fusionner</span></button>
            <button className="btn btn-soft" onClick={() => { setDedup(false); setJournal(current => [...current, 'Les deux séances ont été conservées.']) }}><span>Non, garder les deux</span></button>
          </div>
        </div>
      ), document.body)}
    </section>
  )
}
