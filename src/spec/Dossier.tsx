import { useState } from 'react'
import { createPortal } from 'react-dom'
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

const validationCopy = (validation: 'auto' | 'eleve' | 'coach' | 'ensemble') => {
  if (validation === 'ensemble') return 'Validation ensemble'
  if (validation === 'eleve') return 'Validation élève'
  if (validation === 'coach') return 'Validation coach'
  return 'Validation capteur'
}

export function SharedDossier({ coachId, onBack, onContact }: {
  coachId: string
  onBack: () => void
  onContact?: (coachId: string) => void
}) {
  const { goalProgress, advanceGoal, nextSession, radarPlans } = useStore()
  const [reportIndex, setReportIndex] = useState<number | null>(null)
  const coach = coachById(coachId) ?? SPEC_COACHES.sport
  const goal = fallbackGoal(coach)
  const plan = radarPlans[coach.domainId]
  const milestones = plan?.milestones?.length
    ? plan.milestones
    : [
        { id: 'p0', label: 'Point de départ', target: 0, unit: '', validation: 'ensemble' as const },
        { id: 'p1', label: goal.milestone, target: goal.total, unit: goal.unit, validation: 'ensemble' as const },
        { id: 'p2', label: goal.next, target: goal.total + 1, unit: goal.unit, validation: 'ensemble' as const },
      ]
  /* Le même total pour la jauge et pour la liste : le nombre de paliers. */
  const total = milestones.length
  const rawDone = goalProgress[coach.id] ?? (plan ? 0 : goal.done)
  const done = plan
    ? Math.min(total, rawDone)
    : Math.min(total, Math.floor((rawDone / Math.max(1, goal.total)) * total))
  const pct = Math.round((done / Math.max(1, total)) * 100)
  const complete = done >= total
  const session = nextSession.coachId === coach.id ? nextSession : SPEC_NEXT_SESSIONS[coach.id]
  const agreement = messages.ecosystem.goalAgreement(coach.firstName, goal.agreedOn)

  const reports = [
    {
      date: '28 nov. 2026',
      title: plan?.objective || 'Point de mi-parcours',
      body: `${plan?.objective ?? goal.objective} · ${done}/${total} paliers. Le rythme est régulier, on conserve la même cadence et on valide le prochain palier ensemble.`,
    },
    {
      date: '14 nov. 2026',
      title: 'Premier bilan',
      body: 'Un point de départ clair, des repères simples et un objectif tenable sur les prochaines semaines.',
    },
  ]
  const activeReport = reportIndex !== null ? reports[reportIndex] : null

  return (
    <div className="spec-domain-page shared-dossier-page">
      <header className="domain-top">
        <button className="icon-btn" onClick={onBack} aria-label={messages.dossier.back}><Icon name="chevron-left" size={20} /></button>
        <div>
          <span className="domain-kicker">{messages.dossier.kicker}</span>
          <h1>{coach.firstName} · {dom(coach.domainId).label}</h1>
          <span className="domain-focus-role">Partagé avec votre coach</span>
        </div>
        <button className="domain-top-ico" onClick={() => setReportIndex(0)} aria-label="Ouvrir le dernier compte rendu partagé">
          <Icon name="file" size={18} />
        </button>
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
            <strong>{plan?.objective || goal.objective}</strong>
            <span>{done}/{total}</span>
          </div>
          <div className="domain-goal-bar"><i style={{ width: `${pct}%` }} /></div>
          <div className="domain-goal-foot">
            <span>{pct}% · {done}/{total} paliers</span>
            <button
              className={'domain-goal-btn' + (complete ? ' done' : '')}
              disabled={complete}
              onClick={() => advanceGoal(coach.id)}
            >
              {complete
                ? <><Icon name="check" size={12} /> Palier atteint</>
                : <>Valider ensemble <Icon name="check" size={12} /></>}
            </button>
          </div>
        </section>

        <section className="domain-section">
          <div className="domain-section-head">
            <h2>{messages.dossier.milestones}</h2>
            <span>{milestones.length} paliers</span>
          </div>
          <div className="domain-paliers">
            {milestones.map((milestone, index) => {
              const state = index < done ? 'done' : index === done ? 'active' : 'next'
              const target = milestone.target > 0
                ? `${milestone.target} ${milestone.unit}`
                : 'Point de départ'
              return (
                <article className={'domain-palier ' + state} key={milestone.id}>
                  <span className="domain-palier-n">{String(index + 1).padStart(2, '0')}</span>
                  <div className="domain-palier-copy">
                    <span className="domain-palier-kicker">Palier {index + 1}</span>
                    <strong>{milestone.label}</strong>
                    <em>{target} · {validationCopy(milestone.validation)}</em>
                  </div>
                  <span className={'domain-palier-state ' + state}>
                    {state === 'done' ? <><Icon name="check" size={10} /> Validé</> : state === 'active' ? 'En cours' : 'À venir'}
                  </span>
                </article>
              )
            })}
          </div>
        </section>

        <section className="domain-section">
          <div className="domain-section-head">
            <h2>{messages.dossier.reports}</h2>
            <span>Fichiers partagés avec vous</span>
          </div>
          <div className="domain-reports">
            {reports.map((report, index) => (
              <article
                key={report.date}
                className="domain-report"
                role="button"
                tabIndex={0}
                aria-label={`Ouvrir le compte rendu ${report.title}`}
                onClick={() => setReportIndex(index)}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    setReportIndex(index)
                  }
                }}
              >
                <span className="domain-report-date">{report.date}</span>
                <strong>{report.title}</strong>
                <p>{report.body}</p>
                <em>Partagé par {coach.firstName}</em>
                <span className="domain-report-open"><Icon name="file" size={11} /> Ouvrir le fichier</span>
              </article>
            ))}
          </div>
        </section>

        <section className="dossier-next">
          <div>
            <span>{messages.ecosystem.nextSession}</span>
            <strong>{session ? `${session.date} · ${session.time}` : messages.ecosystem.toPlan}</strong>
            <em>{session?.format ?? 'Visio ou présentiel'}</em>
          </div>
          <div className="dossier-next-actions">
            <button className="btn btn-soft" onClick={() => onContact?.(coach.id)}>
              <Icon name="chat" size={14} /><span>{messages.dossier.adjust} {coach.firstName}</span>
            </button>
            {session && <span className="dossier-next-badge"><Icon name="video" size={12} /> {session.format}</span>}
          </div>
        </section>
      </div>

      {activeReport && createPortal((
        <div className="report-file-backdrop" onClick={() => setReportIndex(null)}>
          <div className="report-file-sheet" role="dialog" aria-modal="true" aria-label={`Compte rendu ${activeReport.title}`} onClick={event => event.stopPropagation()}>
            <header className="report-file-head">
              <span>COMPTE RENDU PARTAGÉ</span>
              <button className="icon-btn" onClick={() => setReportIndex(null)} aria-label="Fermer le fichier"><Icon name="close" size={16} /></button>
            </header>
            <div className="report-file-paper">
              <div className="report-file-brand"><span>EVOL</span><em>Dossier coaché</em></div>
              <h2>{activeReport.title}</h2>
              <p className="report-file-meta">{activeReport.date} · {coach.firstName} {coach.name.split(' ').slice(1).join(' ')} · {dom(coach.domainId).label}</p>
              <div className="report-file-client">
                <span>OBJECTIF CONVENU</span>
                <strong>{plan?.objective || goal.objective}</strong>
              </div>
              <p className="report-file-body">{activeReport.body}</p>
              <div className="report-file-paliers">
                <span>PALIERS</span>
                <strong>{done} / {total} validés ensemble</strong>
              </div>
              <footer className="report-file-foot">
                <span>Signé {coach.firstName} · {coach.role.split(' · ')[0]}</span>
                <em>1 page · PDF</em>
              </footer>
            </div>
          </div>
        </div>
      ), document.body)}
    </div>
  )
}
