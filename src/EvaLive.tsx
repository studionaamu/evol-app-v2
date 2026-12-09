import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Icon } from './Icon'
import { haptic } from './haptics'

/* ============================================================
   EVA — assistant conversationnel
   Accueil, suggestions, composer, réponses et retours.
   ============================================================ */

type ChipAction = 'meal' | 'journal' | 'addJournal' | 'explorer' | 'talk'

type Chip = { label: string; act: ChipAction; text?: string }

type Msg = {
  id: string
  from: 'you' | 'eva'
  text: string
  voice?: boolean
  chips?: Chip[]
}

const VOICE_SAMPLE = 'J’ai mal dormi cette semaine et je manque d’énergie l’après-midi.'

const HERO_PROMPTS = [
  'Prépare ma synthèse de séance',
  'Pourquoi je dors mal ?',
  'Je manque d’énergie l’après-midi.',
]

function evaAnswer(input: string): { text: string; chips?: Chip[] } {
  const t = input.toLowerCase()

  if (/somm|dorm|dors|nuit|fatigu|réveil|reveil/.test(t)) {
    return {
      text:
        'Votre sommeil moyen est de 7 h 12, mais votre heure de coucher varie de plus d’une heure selon les jours. La régularité compte plus que la durée : visez la même heure trois soirs de suite, écrans coupés 30 minutes avant.',
      chips: [
        { label: 'Voir mon évolution', act: 'journal' },
        { label: 'Un coach sommeil', act: 'explorer' },
      ],
    }
  }

  if (/assiet|repas|mang|dîner|diner|déjeuner|calorie|protéin|nutrition|fibre|plat/.test(t)) {
    return {
      text:
        'Pour un dîner léger après une séance : une protéine, des légumes et une petite portion de féculents. Par exemple une omelette aux courgettes avec 60 g de riz : environ 430 kcal et 28 g de protéines. Envoyez-moi une photo de votre assiette, je vous donne les chiffres.',
      chips: [
        { label: 'Analyser une photo', act: 'meal' },
        { label: 'Ouvrir mon journal', act: 'journal' },
      ],
    }
  }

  if (/synth|bilan|résumé|resume/.test(t)) {
    return {
      text:
        'Votre dernière séance de renforcement (45 min) est prête : 3 séries de squats, 2 de fentes, 1 gainage. Énergie 4/5, sommeil 7 h 12. Je peux l’ajouter à votre carnet ou vous proposer un coach pour la relire.',
      chips: [
        { label: 'Ajouter à mon carnet', act: 'addJournal' },
        { label: 'Un coach pour la relire', act: 'explorer' },
      ],
    }
  }

  if (/séance|seance|sport|entraîn|entrain|muscu|course|renfo|récup|recup/.test(t)) {
    return {
      text:
        'Après une séance de renforcement, laissez 24 h avant de retravailler les mêmes groupes. Une marche de 15 minutes aujourd’hui aide la récupération mieux qu’un jour complet sans bouger.',
      chips: [
        { label: 'Voir mes séances', act: 'journal' },
        { label: 'Explorer les coachs', act: 'explorer' },
      ],
    }
  }

  if (/respir|calme|stress|anxi|souffl/.test(t)) {
    return {
      text:
        'Installez-vous, épaules basses. Inspirez 4 secondes par le nez, retenez 4 secondes, expirez 6 secondes. Faites six cycles, sans forcer. Je reste là.',
      chips: [
        { label: 'J’ai fait mes cycles', act: 'talk', text: 'J’ai fait mes six cycles de respiration, je me sens mieux.' },
        { label: 'Un coach bien-être', act: 'explorer' },
      ],
    }
  }

  if (/coach|réserver|reserver|séance avec|accompagn/.test(t)) {
    return {
      text:
        'Je peux vous montrer les coachs disponibles près de chez vous. Ils voient seulement les signaux que vous choisissez de partager, jamais tout votre journal.',
      chips: [
        { label: 'Trouver un coach', act: 'explorer' },
        { label: 'Voir mon journal', act: 'journal' },
      ],
    }
  }

  if (/poids|perdre|maigri|balance|kilo/.test(t)) {
    return {
      text:
        'Le poids se lit sur plusieurs semaines, pas sur un jour. Avec 3 000 pas aujourd’hui, ajoutez 10 minutes de marche demain : c’est le levier le plus simple à tenir.',
      chips: [
        { label: 'Voir ma courbe', act: 'journal' },
        { label: 'Un coach nutrition', act: 'explorer' },
      ],
    }
  }

  if (/mieux|cycles|merci/.test(t)) {
    return {
      text:
        'Bien. Une pause de deux minutes, trois fois par jour, change déjà la fin d’après-midi. Notez-la dans votre carnet pour voir l’effet sur la semaine.',
      chips: [
        { label: 'Ouvrir mon carnet', act: 'journal' },
        { label: 'Je dors mal', act: 'talk', text: 'Pourquoi je dors mal en ce moment ?' },
      ],
    }
  }

  return {
    text:
      'Je peux vous aider sur votre assiette, votre sommeil, votre énergie ou le choix d’un coach. Dites-moi ce qui pèse le plus aujourd’hui.',
    chips: [
      { label: 'Mon assiette', act: 'meal' },
      { label: 'Mon sommeil', act: 'talk', text: 'Pourquoi je dors mal en ce moment ?' },
      { label: 'Un coach', act: 'explorer' },
    ],
  }
}

function Thumb({ down = false, size = 15 }: { down?: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={down ? { transform: 'rotate(180deg)' } : undefined}
      aria-hidden
    >
      <path d="M7 10.5 11 3c1.4 0 2.3 1 2.3 2.4 0 .8-.4 2.2-.7 3h4.6c1.1 0 1.9 1 1.7 2l-1.3 6.7c-.2.9-1 1.4-1.8 1.4H7" />
      <path d="M7 10.5V20" />
      <rect x="3.6" y="10.5" width="3.4" height="9.5" rx="1" />
    </svg>
  )
}

function Pen({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m4 20 4.2-1L18.4 8.8a2.1 2.1 0 0 0-3-3L5.2 16 4 20Z" />
      <path d="m13.6 6.4 3 3" />
    </svg>
  )
}

function Dots({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <circle cx="5.5" cy="12" r="1.5" />
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="18.5" cy="12" r="1.5" />
    </svg>
  )
}

export function EvaAura({ size = 32, className = '' }: { size?: number; className?: string }) {
  return <span className={'evl-orb' + (className ? ' ' + className : '')} style={{ width: size, height: size }} aria-hidden />
}

export function EvaLive({
  name,
  onClose,
  onPickPhoto,
  onOpenJournal,
  onAddJournal,
  onOpenExplorer,
}: {
  name: string
  onClose: () => void
  onPickPhoto: (file: File) => void
  onOpenJournal: () => void
  onAddJournal: () => void
  onOpenExplorer: () => void
}) {
  const [messages, setMessages] = useState<Msg[]>([])
  const [draft, setDraft] = useState('')
  const [thinking, setThinking] = useState(false)
  const [listening, setListening] = useState(false)
  const [voiceSeconds, setVoiceSeconds] = useState(0)
  const [feedback, setFeedback] = useState<Record<string, 'up' | 'down'>>({})

  const fileRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const replyTimer = useRef<number | null>(null)
  const voiceTimer = useRef<number | null>(null)

  const hasChat = messages.length > 0 || thinking
  const rawFirst = (name.split(' ')[0] || name).trim()
  const firstName = rawFirst.length > 2 && rawFirst === rawFirst.toUpperCase()
    ? rawFirst.charAt(0) + rawFirst.slice(1).toLowerCase()
    : rawFirst

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages, thinking])

  useEffect(() => () => {
    if (replyTimer.current) window.clearTimeout(replyTimer.current)
    if (voiceTimer.current) window.clearInterval(voiceTimer.current)
  }, [])

  const reply = (question: string) => {
    setThinking(true)
    const { text, chips } = evaAnswer(question)
    if (replyTimer.current) window.clearTimeout(replyTimer.current)
    replyTimer.current = window.setTimeout(() => {
      setMessages(prev => [
        ...prev,
        { id: `e-${Date.now()}`, from: 'eva', text, chips },
      ])
      setThinking(false)
      haptic('light')
    }, 1150)
  }

  const send = (raw: string, voice = false) => {
    const text = raw.trim()
    if (!text || thinking) return
    haptic('light')
    setMessages(prev => [...prev, { id: `u-${Date.now()}`, from: 'you', text, voice }])
    setDraft('')
    reply(text)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    send(draft)
  }

  const runChip = (chip: Chip) => {
    haptic('select')
    if (chip.act === 'meal') { fileRef.current?.click(); return }
    if (chip.act === 'journal') { onOpenJournal(); return }
    if (chip.act === 'addJournal') { onAddJournal(); return }
    if (chip.act === 'explorer') { onOpenExplorer(); return }
    if (chip.act === 'talk' && chip.text) send(chip.text)
  }

  const pickFile = (file: File | undefined) => {
    if (!file) return
    haptic('light')
    onPickPhoto(file)
  }

  const startVoice = () => {
    haptic('select')
    setListening(true)
    setVoiceSeconds(0)
    if (voiceTimer.current) window.clearInterval(voiceTimer.current)
    voiceTimer.current = window.setInterval(() => setVoiceSeconds(s => s + 1), 1000)
  }

  const stopVoice = () => {
    if (voiceTimer.current) window.clearInterval(voiceTimer.current)
    voiceTimer.current = null
    setListening(false)
    setVoiceSeconds(0)
    send(VOICE_SAMPLE, true)
  }

  const reset = () => {
    haptic('light')
    if (replyTimer.current) window.clearTimeout(replyTimer.current)
    setThinking(false)
    setMessages([])
    setDraft('')
    setFeedback({})
  }

  const setVote = (id: string, vote: 'up' | 'down') => {
    haptic('select')
    setFeedback(prev => {
      const next = { ...prev }
      if (next[id] === vote) delete next[id]
      else next[id] = vote
      return next
    })
  }

  const clock = `${Math.floor(voiceSeconds / 60)}:${String(voiceSeconds % 60).padStart(2, '0')}`

  return (
    <div className={'evl' + (hasChat ? ' is-chat' : '')}>
      <header className="evl-top">
        <button type="button" className="evl-round" onClick={onClose} aria-label="Fermer EVA">
          <Icon name="chevron-down" size={19} />
        </button>
        {hasChat ? (
          <div className="evl-title">
            <EvaAura size={26} />
            <span><strong>EVA</strong><em>votre assistant</em></span>
          </div>
        ) : <span className="evl-top-space" />}
        <span className="evl-me" aria-hidden>{firstName.slice(0, 1).toUpperCase()}</span>
      </header>

      <p className="evl-legal evl-legal-top">EVA informe et organise. Elle ne prescrit pas et ne pose aucun diagnostic médical.</p>

      <div className="evl-body" ref={scrollRef}>
        {!hasChat && (
          <section className="evl-hero" aria-label="EVA, votre assistant">
            <h1>Bonjour {firstName},<br />comment puis-je<br />vous aider ?</h1>

            <div className="evl-stage" aria-hidden>
              <span className="evl-glow-orb" />
            </div>

            <div className="evl-hero-foot">
              <div className="evl-brand">
                <EvaAura size={22} />
                <strong>EVA</strong>
                <em>nutrition · sommeil · énergie</em>
              </div>

              <div className="evl-cards">
                <button type="button" className="evl-card is-wide" onClick={() => send(HERO_PROMPTS[0])}>
                  <span className="evl-card-label">SUGGESTION</span>
                  <strong>Prépare ma synthèse de séance</strong>
                  <span className="evl-card-ico"><Icon name="sparkle" size={15} /></span>
                </button>
                <button type="button" className="evl-card is-small" onClick={() => fileRef.current?.click()}>
                  <span className="evl-card-label">MON ASSIETTE</span>
                  <strong>Analyser une photo</strong>
                  <span className="evl-card-ico"><Icon name="camera" size={16} /></span>
                </button>
              </div>

            </div>
          </section>
        )}

        {hasChat && (
          <div className="evl-thread" aria-live="polite">
            {messages.map(message => (
              message.from === 'you' ? (
                <div className="evl-you" key={message.id}>
                  <span className="evl-you-name">Vous</span>
                  <p className="evl-you-bubble">
                    {message.voice && <span className="evl-voice-tag"><Icon name="mic" size={11} /> Note vocale</span>}
                    {message.text}
                  </p>
                </div>
              ) : (
                <div className="evl-eva" key={message.id}>
                  <div className="evl-eva-head">
                    <EvaAura size={24} />
                    <strong>EVA</strong>
                  </div>
                  <p>{message.text}</p>
                  {message.chips && message.chips.length > 0 && (
                    <div className="evl-chips">
                      {message.chips.map(chip => (
                        <button type="button" key={chip.label} className="evl-chip" onClick={() => runChip(chip)}>
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="evl-feedback">
                    <button
                      type="button"
                      className={'evl-fb' + (feedback[message.id] === 'up' ? ' is-on' : '')}
                      onClick={() => setVote(message.id, 'up')}
                      aria-label="Réponse utile"
                      aria-pressed={feedback[message.id] === 'up'}
                    >
                      <Thumb />
                    </button>
                    <button
                      type="button"
                      className={'evl-fb' + (feedback[message.id] === 'down' ? ' is-on' : '')}
                      onClick={() => setVote(message.id, 'down')}
                      aria-label="Réponse pas utile"
                      aria-pressed={feedback[message.id] === 'down'}
                    >
                      <Thumb down />
                    </button>
                    <button type="button" className="evl-fb" onClick={reset} aria-label="Poser une nouvelle question">
                      <Pen />
                    </button>
                    <button type="button" className="evl-fb" onClick={reset} aria-label="Effacer la conversation">
                      <Dots />
                    </button>
                  </div>
                </div>
              )
            ))}

            {thinking && (
              <div className="evl-eva is-thinking">
                <div className="evl-eva-head">
                  <EvaAura size={24} className="is-pulsing" />
                  <strong>EVA</strong>
                </div>
                <span className="evl-dots" aria-label="EVA réfléchit"><i /><i /><i /></span>
              </div>
            )}
          </div>
        )}
      </div>

      {listening && (
        <div className="evl-voice" role="dialog" aria-label="EVA vous écoute">
          <EvaAura size={92} className="is-pulsing" />
          <strong>Je vous écoute…</strong>
          <span className="evl-voice-time">{clock}</span>
          <div className="evl-wave" aria-hidden>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => <i key={i} style={{ animationDelay: `${i * 0.09}s` }} />)}
          </div>
          <button type="button" className="evl-voice-stop" onClick={stopVoice}>
            <span className="evl-voice-stop-ico"><Icon name="pause" size={15} /></span>
            Arrêter et envoyer
          </button>
          <p>Transcription privée · rien n’est gardé si vous annulez.</p>
        </div>
      )}

      <div className="evl-dock">
        {!hasChat && (
          <div className="evl-toolbar">
            <button type="button" className="evl-tool" onClick={() => fileRef.current?.click()} aria-label="Joindre une photo">
              <Icon name="share" size={17} />
            </button>
            <button type="button" className="evl-tool" onClick={() => cameraRef.current?.click()} aria-label="Prendre une photo">
              <Icon name="camera" size={17} />
            </button>
            <button type="button" className="evl-tool" onClick={startVoice} aria-label="Parler à EVA">
              <Icon name="mic" size={17} />
            </button>
          </div>
        )}

        <form className="evl-compose" onSubmit={submit}>
          <input
            value={draft}
            onChange={e => setDraft(e.target.value)}
            placeholder={hasChat ? 'Écrivez à EVA' : 'Posez votre question'}
            aria-label="Votre message à EVA"
            enterKeyHint="send"
            autoComplete="off"
          />
          {hasChat ? (
            <div className="evl-compose-tools">
              <button type="button" className="evl-tool-sm" onClick={() => fileRef.current?.click()} aria-label="Joindre une photo">
                <Icon name="share" size={16} />
              </button>
              <button type="button" className="evl-tool-sm" onClick={() => cameraRef.current?.click()} aria-label="Prendre une photo">
                <Icon name="camera" size={16} />
              </button>
              <button type="button" className="evl-tool-sm" onClick={startVoice} aria-label="Parler à EVA">
                <Icon name="mic" size={16} />
              </button>
              <button
                type="submit"
                className={'evl-send' + (draft.trim() ? ' is-ready' : '')}
                disabled={!draft.trim()}
                aria-label="Envoyer"
              >
                <Icon name="send" size={16} />
              </button>
            </div>
          ) : (
            <button
              type="submit"
              className={'evl-send' + (draft.trim() ? ' is-ready' : '')}
              disabled={!draft.trim()}
              aria-label="Envoyer"
            >
              <Icon name="send" size={16} />
            </button>
          )}
        </form>
      </div>

      <input ref={fileRef} className="evl-file" type="file" accept="image/*" onChange={e => { pickFile(e.target.files?.[0]); e.target.value = '' }} aria-hidden tabIndex={-1} />
      <input ref={cameraRef} className="evl-file" type="file" accept="image/*" capture="environment" onChange={e => { pickFile(e.target.files?.[0]); e.target.value = '' }} aria-hidden tabIndex={-1} />
    </div>
  )
}
