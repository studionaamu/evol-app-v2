import { useState } from 'react'
import { Avatar } from '../bits'
import { Icon } from '../Icon'
import { messages } from '../content/messages'
import { useStore } from '../store'
import {
  SPEC_COACHES, SPEC_EVOLIA_REFERENT, SPEC_EXTRA_COACHES, SPEC_GOALS, SPEC_NEXT_SESSIONS, dom,
  type SpecCoach, type SpecGoal,
} from './data'

/* ============================================================
   DOSSIER COMPLET — objectifs et paliers convenus avec le coach
   ============================================================ */

const fallbackGoal = (coach: SpecCoach): SpecGoal => SPEC_GOALS[coach.id] ?? {
  objective: 'Avancer à votre rythme',
  done: 0,
  total: 3,
  unit: 'étapes',
  milestone: '3 étapes sur 3 semaines',
  next: '4 étapes sur 4 semaines',
}

const coachById = (id: string) =>
  [...Object.values(SPEC_COACHES), ...SPEC_EXTRA_COACHES, SPEC_EVOLIA_REFERENT]
    .find(coach => coach.id === id)

export function SharedDossier({ coachId, onBack, onContact }: {
  coachId: string
  onBack: () => void
  onContact?: (coachId: string) => void
}) {
  const { goalProgress, advanceGoal, nextSession } = useStore()
  const [history, setHistory] = useState<'7' | '28' | '90'>('7')
  const coach = coachById(coachId) ?? SPEC_COACHES.sport
  const goal = fallbackGoal(coach)
  const done = Math.min(goal.total, goalProgress[coach.id] ?? goal.done)
  const pct = Math.round((done / Math.max(1, goal.total)) * 100)
  const complete = done >= goal.total
  const session = nextSession.coachId === coach.id ? nextSession : SPEC_NEXT_SESSIONS[coach.id]
  const agreement = messages.ecosystem.goalAgreement(coach.firstName, goal.agreedOn)

  return (
    <div className="spec-domain-page shared-dossier-page">
      <header className="domain-top">
        <button className="icon-btn" onClick={onBack} aria-label={messages.dossier.back}><Icon name="chevron-left" size={20} /></button>
        <div>
          <span className="domain-kicker">{messages.dossier.kicker}</span>
          <h1>{coach.firstName} · {dom(coach.domainId).label}</h1>
          <span className="domain-focus-role">Partagé avec votre coach</span>
        </div>
        <span className="domain-top-ico"><Icon name="file" size={18} /></span>
      </header>

      <div className="domain-body">
        <section className="dossier-identity">
          <Avatar hue={coach.hue} initials={coach.initials} photo={coach.photo} size={54} ring />
          <div>
            <strong>{coach.name}</strong>
            <span>{coach.role}</span>
            <em><Icon name="check" size={11} /> {messages.dossier.agreement}</em>
          </div>
        </section>

        <section className="dossier-agreement">
          <span className="dossier-agreement-ico"><Icon name="shield" size={16} /></span>
          <p>{messages.dossier.intro}</p>
        </section>

        <section className="domain-section domain-goal">
          <div className="domain-section-head">
            <h2>{messages.dossier.title}</h2>
            <span>{agreement}</span>
          </div>
          <div className="domain-goal-objective">
            <strong>{goal.objective}</strong>
            <span>{done}/{goal.total}</span>
          </div>
          <div className="domain-goal-bar"><i style={{ width: `${pct}%` }} /></div>
          <div className="domain-goal-foot">
            <span>{pct}% · {goal.unit}</span>
            <button
              className={'domain-goal-btn' + (complete ? ' done' : '')}
              disabled={complete}
              onClick={() => advanceGoal(coach.id)}
            >
              {complete
                ? <><Icon name="check" size={12} /> Palier atteint</>
                : <>+ Enregistrer une avancée <Icon name="arrow-right" size={12} /></>}
            </button>
          </div>
          <p className="dossier-goal-note"><Icon name="check" size={11} /> {agreement}</p>
        </section>

        <section className="domain-section">
          <div className="domain-section-head">
            <h2>{messages.dossier.milestones}</h2>
            <span>{goal.next}</span>
          </div>
          <div className="domain-milestones">
            {['Point de départ', goal.objective, goal.next].map((label, index) => (
              <div key={label} className={'domain-milestone' + (index < done ? ' done' : '')}>
                <span>{index < done ? <Icon name="check" size={11} /> : index + 1}</span>
                <div><strong>{label}</strong><em>{index === 0 ? 'Validé ensemble' : index < done ? 'Atteint' : 'À venir'}</em></div>
              </div>
            ))}
          </div>
        </section>

        <section className="domain-section">
          <div className="domain-section-head">
            <h2>{messages.dossier.history}</h2>
            <div className="domain-history-tabs" role="tablist" aria-label="Période de l’historique">
              {(['7', '28', '90'] as const).map(range => (
                <button key={range} role="tab" aria-selected={history === range} className={history === range ? 'on' : ''} onClick={() => setHistory(range)}>{range} j</button>
              ))}
            </div>
          </div>
          <div className="domain-history">
            <div><span>Régularité</span><strong>{history === '7' ? '86' : history === '28' ? '78' : '74'}%</strong><small>{history} derniers jours</small></div>
            <div><span>Énergie moyenne</span><strong>{history === '7' ? '3,9' : history === '28' ? '3,6' : '3,5'}<em>/ 5</em></strong><small>Ressenti partagé</small></div>
            <div><span>Paliers validés</span><strong>{done}<em>/ {goal.total}</em></strong><small>Sur la période</small></div>
          </div>
        </section>

        <section className="domain-section">
          <div className="domain-section-head">
            <h2>{messages.dossier.reports}</h2>
            <span>Partagés avec vous</span>
          </div>
          <div className="domain-reports">
            <article><span className="domain-report-date">28 nov. 2026</span><strong>Point de mi-parcours</strong><p>{goal.objective} · {done}/{goal.total} {goal.unit}. Le rythme est régulier, on conserve la même cadence.</p><em>Partagé par {coach.firstName}</em></article>
            <article><span className="domain-report-date">14 nov. 2026</span><strong>Premier bilan</strong><p>Un point de départ clair, des repères simples et un objectif tenable sur les prochaines semaines.</p><em>Partagé par {coach.firstName}</em></article>
          </div>
        </section>

        <section className="dossier-next">
          <div>
            <span>{messages.ecosystem.nextSession}</span>
            <strong>{session ? `${session.date} · ${session.time}` : messages.ecosystem.toPlan}</strong>
            <em>{session?.format ?? 'Visio ou présentiel'}</em>
          </div>
          <div className="dossier-next-actions">
            <button className="btn btn-soft" onClick={() => onContact?.(coach.id)}><Icon name="chat" size={14} /><span>{messages.dossier.adjust}</span></button>
            {session && <span className="dossier-next-badge"><Icon name="video" size={12} /> {session.format}</span>}
          </div>
        </section>
      </div>
    </div>
  )
}
