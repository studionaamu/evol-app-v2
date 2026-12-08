import type { ReactNode } from 'react'

/* ============================================================
   EVA — présence discrète, jamais un chatbot.
   Un orbe, une phrase factuelle, deux choix maximum.
   ============================================================ */

export const EVA_GRAD = 'linear-gradient(120deg, #E8A6BC 0%, #F0B49E 52%, #6A3FE0 100%)'

export function EvaOrb({
  size = 40,
  className = '',
  breathe = true,
  label,
}: {
  size?: number
  className?: string
  breathe?: boolean
  label?: string
}) {
  return (
    <span
      className={'eva5-orb' + (breathe ? ' is-breathing' : '') + (className ? ' ' + className : '')}
      style={{ width: size, height: size }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <span className="eva5-orb-halo" />
      <span className="eva5-orb-surface" />
      <span className="eva5-orb-shine" />
    </span>
  )
}

export function EvaPresence({
  size = 28,
  signal = false,
  label = 'EVA',
  className = '',
}: {
  size?: number
  signal?: boolean
  label?: string
  className?: string
}) {
  return (
    <span
      className={'eva5-presence' + (className ? ' ' + className : '')}
      role="img"
      aria-label={label + (signal ? ' · un point à signaler' : '')}
    >
      <EvaOrb size={size} breathe label={label} />
      {signal && <span className="eva5-signal" aria-hidden />}
    </span>
  )
}

export type EvaAction = {
  label: string
  onClick: () => void
  primary?: boolean
}

export function EvaCard({
  title,
  body,
  actions,
  foot,
  coachControl = false,
  className = '',
  children,
}: {
  title: string
  body?: string
  actions?: EvaAction[]
  foot?: string
  coachControl?: boolean
  className?: string
  children?: ReactNode
}) {
  const choices = (actions ?? []).slice(0, 2)
  return (
    <section className={'eva5-card' + (className ? ' ' + className : '')} aria-label={`EVA · ${title}`}>
      <div className="eva5-card-head">
        <EvaOrb size={24} breathe={false} />
        <span className="eva5-card-name">EVA</span>
      </div>
      <strong className="eva5-card-title">{title}</strong>
      {body && <p className="eva5-card-body">{body}</p>}
      {children}
      {choices.length > 0 && (
        <div className="eva5-card-actions">
          {choices.map(action => (
            <button
              key={action.label}
              type="button"
              className={'eva5-action' + (action.primary ? ' is-primary' : '')}
              onClick={action.onClick}
            >
              {action.label}
            </button>
          ))}
        </div>
      )}
      {foot && <p className="eva5-card-foot">{foot}</p>}
      {coachControl && <p className="eva5-card-control">Le coach garde la main.</p>}
    </section>
  )
}
