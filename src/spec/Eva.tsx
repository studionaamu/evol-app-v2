import { useEffect, useRef, useState } from 'react'
import { Icon } from '../Icon'
import { EvaOrb } from '../bits'
import { useStore } from '../store'

/* ============================================================
   EVA — conversation immersive : icône en haut, dialogue aéré,
   pilule de saisie flottante, suggestions contextuelles.
   ============================================================ */

type EvaMsg = { id: string; from: 'me' | 'eva'; text: string }

const CLIENT_SUGGESTIONS = [
  'Je dors mal en ce moment',
  'Trouve-moi un coach',
  'Analyser mon repas',
]

const COACH_SUGGESTIONS = [
  'Structurer ma prochaine séance',
  'Optimiser mes offres et tarifs',
  'Préparer un bilan de progression',
  'Fidéliser mes accompagnements',
]

function clientReply(text: string): string {
  const value = text.toLowerCase()
  if (value.includes('coach') || value.includes('trouve')) {
    return 'Je peux vous orienter vers le coach le plus proche de votre besoin. Dites-moi simplement ce qui pèse le plus cette semaine : le corps, l’alimentation, le mental ou l’organisation.'
  }
  if (value.includes('repas') || value.includes('manger') || value.includes('plat')) {
    return 'Prenez votre plat en photo depuis l’onglet Nutrition : je vous proposerai une estimation des portions, toujours modifiable. La photo est supprimée juste après l’analyse.'
  }
  if (value.includes('dors') || value.includes('sommeil') || value.includes('fatigu')) {
    return 'Le sommeil se joue souvent sur de petits repères. Cette semaine, essayez de garder la même heure de coucher trois soirs, puis dites-moi ce qui change dans votre énergie du matin.'
  }
  if (value.includes('stress') || value.includes('anxieux') || value.includes('pression')) {
    return 'Je vous propose de commencer par une pause de cinq minutes, sans écran. Ensuite, un check-in mental permettra à Élodie de voir ce qui a bougé, sans jugement.'
  }
  return 'Je vous écoute. Une phrase suffit pour commencer : ce qui vous préoccupe aujourd’hui, ou ce que vous aimeriez changer cette semaine.'
}

function coachReply(text: string): string {
  const value = text.toLowerCase()
  if (value.includes('séance') || value.includes('structur')) {
    return 'Voici une trame pour votre prochaine séance : 5 min d’accueil et d’objectif, 20 min de pratique ciblée, 10 min de retour au calme, puis 3 min de bilan partagé. Je peux préparer la fiche et l’envoyer à votre coaché avant la séance.'
  }
  if (value.includes('offre') || value.includes('tarif') || value.includes('prix')) {
    return 'Vos deux programmes actifs couvrent le sommeil et la récupération. Un positionnement « bilan + suivi 6 semaines » à 420 € augmenterait la valeur perçue, tout en gardant votre séance à l’unité comme porte d’entrée. Je peux rédiger les deux offres.'
  }
  if (value.includes('bilan') || value.includes('progression')) {
    return 'Pour ce bilan de progression, je retiens trois signaux : assiduité à 86 %, sommeil passé de 6 h 40 à 7 h 42 et énergie +18 points. Je peux générer une synthèse d’une page, prête à partager avec votre coaché.'
  }
  if (value.includes('fidélis') || value.includes('accompagn')) {
    return 'Deux leviers simples : un point de 10 minutes entre deux séances et un message personnalisé après chaque validation d’étape. Les coachés suivis ainsi reviennent en moyenne une séance de plus par mois.'
  }
  return 'Je suis là pour votre activité : préparation de séances, positionnement des offres, bilans de progression ou fidélisation. Dites-moi ce qui vous prendrait le plus de temps cette semaine.'
}

export function EvaImmersive({ prefill, onClose }: { prefill?: string; onClose: () => void }) {
  const { name, role } = useStore()
  const coachMode = role === 'coach'
  const suggestions = coachMode ? COACH_SUGGESTIONS : CLIENT_SUGGESTIONS
  const [messages, setMessages] = useState<EvaMsg[]>([
    {
      id: 'm0',
      from: 'eva',
      text: coachMode
        ? `Bonjour ${name === 'Alex' ? 'Camille' : name}. Je suis EVA, votre assistante d’activité. Comment puis-je vous faire gagner du temps aujourd’hui ?`
        : `Bonjour ${name}. Je suis EVA, votre repère dans l’application. Comment puis-je vous aider aujourd’hui ?`,
    },
  ])
  const [draft, setDraft] = useState('')
  const [typing, setTyping] = useState(false)
  const [mic, setMic] = useState(false)
  const [orbState, setOrbState] = useState<'idle' | 'listening' | 'thinking' | 'replying'>('idle')
  const endRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const sentPrefill = useRef(false)

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current) }, [])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages.length, typing])

  const send = (raw?: string) => {
    const text = (raw ?? draft).trim()
    if (!text) return
    const id = 'm' + Date.now()
    setMessages(current => [...current, { id, from: 'me', text }])
    setDraft('')
    setTyping(true)
    setOrbState('thinking')
    timerRef.current = setTimeout(() => {
      const reply = coachMode ? coachReply(text) : clientReply(text)
      setMessages(current => [...current, { id: id + '-r', from: 'eva', text: reply }])
      setTyping(false)
      setOrbState('replying')
      timerRef.current = setTimeout(() => setOrbState('idle'), 1600)
    }, 1100)
  }

  useEffect(() => {
    if (!prefill || sentPrefill.current) return
    sentPrefill.current = true
    const timer = setTimeout(() => send(prefill), 350)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill])

  const listen = () => {
    if (mic) {
      setMic(false)
      setOrbState('idle')
      return
    }
    setMic(true)
    setOrbState('listening')
    timerRef.current = setTimeout(() => {
      setMic(false)
      setOrbState('idle')
      send(coachMode ? 'Prépare un bilan de progression pour Sofia M.' : 'Je me sens fatigué en fin de journée.')
    }, 2200)
  }

  const status = orbState === 'listening'
    ? 'Je vous écoute…'
    : orbState === 'thinking'
      ? 'Je réfléchis…'
      : orbState === 'replying'
        ? 'Je vous réponds…'
        : coachMode ? 'Assistante d’activité' : 'Toujours là pour vous'

  return (
    <div className="eva-immersive">
      <header className="eva-ihead">
        <div className="eva-ihead-id">
          <span className={'eva-head-orb ' + orbState}>
            <EvaOrb size={38} state={orbState} />
          </span>
          <div className="eva-ihead-copy">
            <span className="eva-badge">EVA · IA</span>
            <span className="eva-ihead-state">{status}</span>
          </div>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Fermer EVA"><Icon name="close" size={19} /></button>
      </header>

      <div className="eva-dialog">
        {messages.map(message => (
          <div key={message.id} className={'eva-line ' + message.from}>
            {message.from === 'eva' && <span className="eva-line-label">EVA</span>}
            <p>{message.text}</p>
          </div>
        ))}
        {typing && (
          <div className="eva-line eva typing">
            <span className="eva-line-label">EVA</span>
            <span className="eva-dots"><i /><i /><i /></span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="eva-bottom">
        <div className="eva-suggestions">
          {suggestions.map(suggestion => (
            <button key={suggestion} onClick={() => send(suggestion)} disabled={typing}>{suggestion}</button>
          ))}
        </div>
        <div className="eva-pill">
          <input
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') send() }}
            placeholder={mic ? 'Parlez, je transcris…' : 'Écrivez à EVA…'}
            aria-label="Message à EVA"
          />
          <button className={'eva-mic' + (mic ? ' on' : '')} onClick={listen} aria-label={mic ? 'Arrêter le micro' : 'Parler à EVA'}>
            <Icon name="mic" size={18} />
          </button>
          <button className={'eva-send' + (draft.trim() ? ' ready' : '')} onClick={() => send()} disabled={!draft.trim()} aria-label="Envoyer">
            <Icon name="arrow-right" size={17} />
          </button>
        </div>
      </div>
    </div>
  )
}
