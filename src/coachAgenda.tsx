import { type CSSProperties, type FormEvent, type PointerEvent as ReactPointerEvent, type ReactNode, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AppleIcon, GoogleIcon, Icon } from './Icon'
import { useStore, type CoacheeBooking } from './store'
import { haptic } from './haptics'
import { EvaOrb } from './Eva'
import { Segmented } from './Segmented'

/* ============================================================
   MON AGENDA — disponibilités du coach
   Semaine type, exceptions au swipe, agendas perso en lecture seule.
   ============================================================ */

export type AgendaStudentId = 'alex' | 'sofia' | 'leila'
export type AgendaView = 'month' | 'week' | 'day'
type Modality = 'visio' | 'appel' | 'presentiel'
type SlotFormat = 'prive' | 'groupe'
type CalendarSource = 'google' | 'apple'

type TemplateSlot = {
  id: string
  weekday: number
  time: string
  duration: number
  modality: Modality
  format: SlotFormat
  price: number
  location?: string
}

type OneOffSlot = TemplateSlot & { date: string }

type Booking = {
  id: string
  date: string
  time: string
  duration: number
  modality: Modality
  format: SlotFormat
  price: number
  student: AgendaStudentId
  name: string
  evolia: boolean
}

type BusyEvent = {
  id: string
  date: string
  start: string
  end: string
  title: string
  source: CalendarSource
}

type Block = { date: string; time: string }

export type AgendaSlot = TemplateSlot & {
  date: string
  templateId?: string
  blocked: boolean
  individual: boolean
}

export type AgendaItem =
  | { kind: 'booking'; start: string; booking: Booking }
  | { kind: 'busy'; start: string; event: BusyEvent }
  | { kind: 'free'; start: string; slot: AgendaSlot }

export type SlotInput = {
  time: string
  modality: Modality
  format: SlotFormat
  price: number
  location?: string
  repeat: boolean
}

function mondayIso(date: Date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - day)
  return isoDate(d)
}
function shiftIso(iso: string, days: number) {
  const d = parseIso(iso)
  d.setDate(d.getDate() + days)
  return isoDate(d)
}
function seedIso(iso: string) {
  const diff = Math.round((parseIso(iso).getTime() - parseIso('2026-06-08').getTime()) / 86400000)
  return shiftIso(WEEK_ONE, diff)
}
const WEEK_ONE = mondayIso(new Date())
const WEEKDAY_SHORT = ['LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM', 'DIM']
const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

const MODALITY_LABEL: Record<Modality, string> = { visio: 'Visio', appel: 'Appel', presentiel: 'Présentiel' }
const FORMAT_LABEL: Record<SlotFormat, string> = { prive: 'Privé', groupe: 'Groupe' }

function isoDate(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
function parseIso(s: string) { return new Date(`${s}T12:00:00`) }
function addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x }
function weekdayIndex(d: Date) { return (d.getDay() + 6) % 7 }
function toMin(t: string) {
  const [h, m] = t.split(':')
  return (Number(h) || 0) * 60 + (Number(m) || 0)
}
function endTime(start: string, duration: number) {
  const total = toMin(start) + duration
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}
function overlaps(aStart: string, aDuration: number, bStart: string, bEnd: string) {
  const a1 = toMin(aStart)
  const a2 = a1 + aDuration
  const b1 = toMin(bStart)
  const b2 = toMin(bEnd)
  return a1 < b2 && b1 < a2
}
function dayLabel(iso: string) {
  const d = parseIso(iso)
  const w = WEEKDAYS[d.getDay()]
  return `${w.charAt(0).toUpperCase()}${w.slice(1)} ${d.getDate()} ${MONTHS[d.getMonth()]}`
}
function rangeLabel(start: Date, end: Date) {
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()} - ${end.getDate()} ${MONTHS[start.getMonth()]}`
  }
  return `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]} - ${end.getDate()} ${MONTHS_SHORT[end.getMonth()]}`
}

/* ---------- semaine type ---------- */

const SEED_TEMPLATE: TemplateSlot[] = [
  { id: 't-mon-0900', weekday: 0, time: '09:00', duration: 45, modality: 'visio', format: 'prive', price: 65 },
  { id: 't-mon-1100', weekday: 0, time: '11:00', duration: 60, modality: 'presentiel', format: 'groupe', price: 45 },
  { id: 't-mon-1230', weekday: 0, time: '12:30', duration: 45, modality: 'visio', format: 'prive', price: 65 },
  { id: 't-mon-1800', weekday: 0, time: '18:00', duration: 45, modality: 'appel', format: 'prive', price: 65 },
  { id: 't-tue-0800', weekday: 1, time: '08:00', duration: 45, modality: 'visio', format: 'prive', price: 65 },
  { id: 't-tue-1230', weekday: 1, time: '12:30', duration: 45, modality: 'presentiel', format: 'prive', price: 65 },
  { id: 't-tue-1900', weekday: 1, time: '19:00', duration: 45, modality: 'visio', format: 'groupe', price: 40 },
  { id: 't-wed-1000', weekday: 2, time: '10:00', duration: 60, modality: 'presentiel', format: 'groupe', price: 45 },
  { id: 't-wed-1700', weekday: 2, time: '17:00', duration: 45, modality: 'visio', format: 'prive', price: 65 },
  { id: 't-thu-0900', weekday: 3, time: '09:00', duration: 45, modality: 'presentiel', format: 'prive', price: 65 },
  { id: 't-thu-1900', weekday: 3, time: '19:00', duration: 45, modality: 'appel', format: 'prive', price: 65 },
  { id: 't-fri-0730', weekday: 4, time: '07:30', duration: 45, modality: 'visio', format: 'prive', price: 65 },
  { id: 't-fri-1200', weekday: 4, time: '12:00', duration: 45, modality: 'appel', format: 'prive', price: 65 },
  { id: 't-sat-1000', weekday: 5, time: '10:00', duration: 60, modality: 'presentiel', format: 'groupe', price: 45 },
]

const SEED_BOOKINGS: Booking[] = [
  {
    id: 'b-alex-mon', date: seedIso('2026-06-08'), time: '09:00', duration: 45, modality: 'visio', format: 'prive',
    price: 65, student: 'alex', name: 'Alex Martin', evolia: true,
  },
  {
    id: 'b-leila-tue', date: seedIso('2026-06-09'), time: '08:00', duration: 45, modality: 'visio', format: 'prive',
    price: 65, student: 'leila', name: 'Leïla B.', evolia: true,
  },
  {
    id: 'b-sofia-wed', date: seedIso('2026-06-10'), time: '10:00', duration: 60, modality: 'presentiel', format: 'groupe',
    price: 45, student: 'sofia', name: 'Sofia M.', evolia: false,
  },
]

const SEED_BUSY: BusyEvent[] = [
  { id: 'g-lunch', date: seedIso('2026-06-08'), start: '12:15', end: '13:15', title: 'Déjeuner', source: 'google' },
  { id: 'g-kine', date: seedIso('2026-06-11'), start: '18:30', end: '19:30', title: 'Kiné', source: 'google' },
  { id: 'a-yoga', date: seedIso('2026-06-09'), start: '18:30', end: '19:30', title: 'Yoga', source: 'apple' },
]

const SEED_BLOCKS: Block[] = [{ date: seedIso('2026-06-08'), time: '18:00' }]

const AGENDA_VIEWS: { id: AgendaView; label: string }[] = [
  { id: 'month', label: 'Mois' },
  { id: 'week', label: 'Semaine' },
  { id: 'day', label: 'Jour' },
]
const WEEK_MIN = 7 * 60
const WEEK_HOURS = 13
const WEEK_PX_PER_MIN = 1

/* ============================================================
   Modèle — conservé tant que l'espace coach est ouvert
   ============================================================ */

export function useAgendaModel(external?: CoacheeBooking | null) {
  const [template, setTemplate] = useState<TemplateSlot[]>(SEED_TEMPLATE)
  const [oneOffs, setOneOffs] = useState<OneOffSlot[]>([])
  const [blocks, setBlocks] = useState<Block[]>(SEED_BLOCKS)
  const [calendars, setCalendars] = useState<Record<CalendarSource, boolean>>({ google: true, apple: false })
  const { coachOpen, setCoachOpen } = useStore()
  const unavailable = !coachOpen
  const [view, setView] = useState<AgendaView>('day')
  const firstDay = external && external.date >= WEEK_ONE ? external.date : WEEK_ONE
  const firstOffset = Math.floor(Math.round((parseIso(firstDay).getTime() - parseIso(WEEK_ONE).getTime()) / 86400000) / 7)
  const [weekOffset, setWeekOffset] = useState(firstOffset)
  const [selected, setSelected] = useState(firstDay)
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = parseIso(firstDay)
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })

  const weekStart = addDays(parseIso(WEEK_ONE), weekOffset * 7)
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  const makeSlot = (s: TemplateSlot, date: string, templateId?: string): AgendaSlot => {
    const individual = blocks.some(b => b.date === date && b.time === s.time)
    return {
      ...s,
      date,
      templateId,
      individual,
      blocked: individual || unavailable,
    }
  }

  /* Une seule source de vérité : la réservation créée côté coaché entre
     directement dans l'agenda du coach, sans double saisie. */
  const allBookings: Booking[] = external
    ? [
      ...SEED_BOOKINGS,
      {
        id: `coachee-${external.id}`,
        date: external.date,
        time: external.time,
        duration: external.duration,
        modality: external.modality,
        format: external.format,
        price: external.price,
        student: 'alex',
        name: 'Alex Martin',
        evolia: true,
      },
    ]
    : SEED_BOOKINGS

  const itemsFor = (date: string): AgendaItem[] => {
    const weekday = weekdayIndex(parseIso(date))
    const busy = SEED_BUSY.filter(e => e.date === date && calendars[e.source])
    const bookings = allBookings.filter(b => b.date === date)
    const slots: AgendaSlot[] = [
      ...template
        .filter(t => t.weekday === weekday)
        .map(t => makeSlot(t, date, t.id)),
      ...oneOffs
        .filter(o => o.date === date)
        .map(o => makeSlot(o, date)),
    ]
    const free = slots.filter(s =>
      !bookings.some(b => overlaps(s.time, s.duration, b.time, endTime(b.time, b.duration))) &&
      !busy.some(e => overlaps(s.time, s.duration, e.start, e.end)),
    )
    return [
      ...bookings.map(b => ({ kind: 'booking' as const, start: b.time, booking: b })),
      ...busy.map(e => ({ kind: 'busy' as const, start: e.start, event: e })),
      ...free.map(s => ({ kind: 'free' as const, start: s.time, slot: s })),
    ].sort((a, b) => a.start.localeCompare(b.start))
  }

  const items = itemsFor(selected)
  const hasContent = (iso: string) => itemsFor(iso).some(item => item.kind !== 'free')

  const selectDay = (iso: string, nextView?: AgendaView) => {
    setSelected(iso)
    const offset = Math.floor(Math.round((parseIso(iso).getTime() - parseIso(WEEK_ONE).getTime()) / 86400000) / 7)
    setWeekOffset(offset)
    const d = parseIso(iso)
    setMonthCursor(new Date(d.getFullYear(), d.getMonth(), 1))
    if (nextView) setView(nextView)
  }

  const shiftWeek = (delta: number) => {
    const next = weekOffset + delta
    const nextStart = addDays(parseIso(WEEK_ONE), next * 7)
    const keepWeekday = weekdayIndex(parseIso(selected))
    const nextDay = addDays(nextStart, keepWeekday)
    setWeekOffset(next)
    setSelected(isoDate(nextDay))
    setMonthCursor(new Date(nextDay.getFullYear(), nextDay.getMonth(), 1))
  }

  const shiftMonth = (delta: number) => {
    setMonthCursor(prev => new Date(prev.getFullYear(), prev.getMonth() + delta, 1))
  }

  const monthStart = new Date(monthCursor.getFullYear(), monthCursor.getMonth(), 1)
  const monthDays = Array.from({ length: 42 }, (_, i) => addDays(monthStart, i - weekdayIndex(monthStart)))
  const monthLabel = `${MONTHS[monthCursor.getMonth()].charAt(0).toUpperCase()}${MONTHS[monthCursor.getMonth()].slice(1)} ${monthCursor.getFullYear()}`

  const block = (date: string, time: string) => {
    setBlocks(prev => (prev.some(b => b.date === date && b.time === time) ? prev : [...prev, { date, time }]))
  }
  const unblock = (date: string, time: string) => {
    setBlocks(prev => prev.filter(b => !(b.date === date && b.time === time)))
  }

  const addSlot = (date: string, input: SlotInput) => {
    const weekday = weekdayIndex(parseIso(date))
    const duration = input.format === 'groupe' ? 60 : 45
    if (input.repeat) {
      setTemplate(prev => [
        ...prev,
        { id: `t-${Date.now()}`, weekday, time: input.time, duration, modality: input.modality, format: input.format, price: input.price, location: input.location },
      ])
    } else {
      setOneOffs(prev => [
        ...prev,
        { id: `o-${Date.now()}`, weekday, date, time: input.time, duration, modality: input.modality, format: input.format, price: input.price, location: input.location },
      ])
    }
  }

  const updateSlot = (slot: AgendaSlot, input: SlotInput) => {
    const duration = input.format === 'groupe' ? 60 : 45
    const patch = { time: input.time, duration, modality: input.modality, format: input.format, price: input.price, location: input.location }
    if (slot.templateId) {
      setTemplate(prev => prev.map(t => (t.id === slot.templateId ? { ...t, ...patch } : t)))
    } else {
      setOneOffs(prev => prev.map(o => (o.id === slot.id ? { ...o, ...patch } : o)))
    }
  }

  const hasConflict = (date: string, time: string, duration: number) => {
    const weekday = weekdayIndex(parseIso(date))
    const exists = template.some(t => t.weekday === weekday && t.time === time)
      || oneOffs.some(o => o.date === date && o.time === time)
      || allBookings.some(b => b.date === date && overlaps(time, duration, b.time, endTime(b.time, b.duration)))
      || SEED_BUSY.some(e => e.date === date && calendars[e.source] && overlaps(time, duration, e.start, e.end))
    return exists
  }

  return {
    selected,
    selectDay,
    shiftWeek,
    view,
    setView,
    monthDays,
    monthLabel,
    monthIndex: monthCursor.getMonth(),
    shiftMonth,
    itemsFor,
    weekDays,
    weekLabel: rangeLabel(weekDays[0], weekDays[6]),
    selectedLabel: dayLabel(selected),
    hasContent,
    items,
    unavailable,
    setAvailability: (open: boolean) => setCoachOpen(!open),
    block,
    unblock,
    calendars,
    connect: (source: CalendarSource) => setCalendars(prev => ({ ...prev, [source]: true })),
    disconnect: (source: CalendarSource) => setCalendars(prev => ({ ...prev, [source]: false })),
    addSlot,
    updateSlot,
    hasConflict,
  }
}

/* ============================================================
   Écran
   ============================================================ */

export function AgendaScreen({ model, defaultPrice, onOpenStudent }: {
  model: ReturnType<typeof useAgendaModel>
  defaultPrice: number
  onOpenStudent: (id: AgendaStudentId) => void
}) {
  const [sheet, setSheet] = useState<{ mode: 'create' } | { mode: 'edit'; slot: AgendaSlot } | null>(null)
  const [syncOpen, setSyncOpen] = useState(false)
  const portalHost = typeof document !== 'undefined' ? document.querySelector('.c2-phone') : null

  const save = (data: SlotInput): string | null => {
    if (!sheet) return null
    if (sheet.mode === 'create') {
      const duration = data.format === 'groupe' ? 60 : 45
      if (model.hasConflict(model.selected, data.time, duration)) {
        return 'Ce créneau chevauche un rendez-vous existant.'
      }
      model.addSlot(model.selected, data)
    } else {
      model.updateSlot(sheet.slot, data)
    }
    setSheet(null)
    return null
  }

  const connected = model.calendars.google || model.calendars.apple

  return (
    <div className="c2-screen ag-screen">
      <main className="c2-scroll ag-scroll">
        <header className="ag-head">
          <div className="ag-head-top">
            <div className="ag-head-title"><span className="c2-orb-mark" aria-hidden="true"><EvaOrb size={15} breathe={false} /></span><h1>Mon agenda</h1></div>
            <button
              type="button"
              className="ag-sync"
              onClick={() => setSyncOpen(true)}
              aria-label="Gérer la synchronisation des agendas"
            >
              <Icon name="calendar" size={13} />
              <span>Agendas</span>
              {connected && <i aria-hidden="true" />}
            </button>
          </div>

          <Segmented
            label="Vue de l’agenda"
            value={model.view}
            options={AGENDA_VIEWS.map(v => ({ value: v.id, label: v.label }))}
            onChange={model.setView}
            className="ag-viewseg"
          />

          <div className="ag-weekbar">
            <button
              type="button"
              className="c2-icon"
              onClick={() => (model.view === 'month' ? model.shiftMonth(-1) : model.shiftWeek(-1))}
              aria-label={model.view === 'month' ? 'Mois précédent' : 'Semaine précédente'}
            >
              <Icon name="chevron-left" size={18} />
            </button>
            <span className="ag-week-label">{model.view === 'month' ? model.monthLabel : model.weekLabel}</span>
            <button type="button" className="ag-today" onClick={() => model.selectDay(isoDate(new Date()), 'day')}>Aujourd’hui</button>
            <button
              type="button"
              className="c2-icon"
              onClick={() => (model.view === 'month' ? model.shiftMonth(1) : model.shiftWeek(1))}
              aria-label={model.view === 'month' ? 'Mois suivant' : 'Semaine suivante'}
            >
              <Icon name="chevron-right" size={18} />
            </button>
          </div>

          {model.view === 'day' && (
            <div className="c2-week ag-week" role="group" aria-label="Jours de la semaine">
              {model.weekDays.map((d, i) => {
                const iso = isoDate(d)
                const active = iso === model.selected
                return (
                  <button
                    key={iso}
                    type="button"
                    className={'c2-day' + (active ? ' is-on' : '')}
                    onClick={() => model.selectDay(iso)}
                    aria-pressed={active}
                    aria-label={dayLabel(iso)}
                  >
                    <span>{WEEKDAY_SHORT[i]}</span>
                    <strong>{d.getDate()}</strong>
                    <i className={model.hasContent(iso) ? 'is-on' : ''} />
                  </button>
                )
              })}
            </div>
          )}
        </header>

        <AvailabilityBar unavailable={model.unavailable} onChange={model.setAvailability} />

        {model.view === 'month' && (
          <MonthView
            model={model}
            onOpenDay={iso => model.selectDay(iso, 'day')}
          />
        )}

        {model.view === 'week' && (
          <WeekView
            model={model}
            onOpenDay={iso => model.selectDay(iso, 'day')}
            onOpenStudent={onOpenStudent}
          />
        )}

        {model.view === 'day' && (
          <>
            <section className="ag-list" aria-label="Créneaux de la journée">
              {model.items.length === 0 ? (
                <div className="ag-empty">
                  <span className="ag-empty-ico"><Icon name="calendar" size={19} /></span>
                  <p>Journée libre.</p>
                  <span>Ajoutez un créneau pour ouvrir des réservations.</span>
                </div>
              ) : model.items.map(item => {
                if (item.kind === 'booking') {
                  return (
                    <BookingRow
                      key={item.booking.id}
                      booking={item.booking}
                      onOpen={() => onOpenStudent(item.booking.student)}
                    />
                  )
                }
                if (item.kind === 'busy') {
                  return <BusyRow key={item.event.id} event={item.event} />
                }
                return (
                  <FreeRow
                    key={`${item.slot.date}-${item.slot.id}`}
                    slot={item.slot}
                    onEdit={() => setSheet({ mode: 'edit', slot: item.slot })}
                    onBlock={() => { haptic('light'); model.block(item.slot.date, item.slot.time) }}
                    onUnblock={() => model.unblock(item.slot.date, item.slot.time)}
                  />
                )
              })}
            </section>
          </>
        )}
      </main>

      {model.view === 'day' ? (
        <div className="ag-footer">
          <div className="ag-legend">
            <span><Icon name="video" size={12} /> Visio</span>
            <span><Icon name="location" size={12} /> Présentiel</span>
          </div>
          <button
            type="button"
            className="c2-btn ag-add"
            onClick={() => setSheet({ mode: 'create' })}
            disabled={model.unavailable}
          >
            <Icon name="plus" size={17} /> Ajouter un créneau
          </button>
        </div>
      ) : (
        <div className="ag-viewfoot">
          <div className="ag-catlegend">
            <span><i className="is-evol" /> EVOLIA</span>
            <span><i className="is-free" /> Disponible</span>
            <span><i className="is-busy" /> Perso</span>
          </div>
        </div>
      )}

      {sheet && portalHost && createPortal(
        <SlotSheet
          mode={sheet.mode}
          slot={sheet.mode === 'edit' ? sheet.slot : undefined}
          dateLabel={model.selectedLabel}
          defaultPrice={defaultPrice}
          onClose={() => setSheet(null)}
          onSave={save}
        />,
        portalHost,
      )}

      {syncOpen && portalHost && createPortal(
        <SyncSheet model={model} onClose={() => setSyncOpen(false)} />,
        portalHost,
      )}
    </div>
  )
}

/* ---------- lignes ---------- */

function AvailabilityBar({ unavailable, onChange }: { unavailable: boolean; onChange: (v: boolean) => void }) {
  const startX = useRef(0)
  const [dx, setDx] = useState(0)
  const drag = useRef(false)

  const end = () => {
    if (!drag.current) return
    drag.current = false
    if (Math.abs(dx) > 34) { haptic('light'); onChange(!unavailable) }
    setDx(0)
  }

  return (
    <div
      className={'ag-status' + (unavailable ? ' is-off' : '')}
      onPointerDown={e => { drag.current = true; startX.current = e.clientX }}
      onPointerMove={e => { if (drag.current) setDx(Math.max(-54, Math.min(54, e.clientX - startX.current))) }}
      onPointerUp={end}
      onPointerCancel={() => { drag.current = false; setDx(0) }}
      style={{ '--ag-drag': `${dx}px` } as CSSProperties}
    >
      <span className="ag-state">
        <i className={unavailable ? 'is-off' : ''} />
        {unavailable ? 'Indisponible' : 'Disponible'}
      </span>
      <span className="ag-status-hint">{unavailable ? 'Vos créneaux sont fermés' : 'Vos créneaux sont ouverts'}</span>
      <button
        type="button"
        className={'ag-toggle' + (unavailable ? ' is-invite' : '')}
        onClick={() => { haptic('light'); onChange(!unavailable) }}
        aria-pressed={unavailable}
        aria-label={unavailable ? 'Me rendre disponible' : 'Me rendre indisponible'}
      >
        <span className="ag-toggle-knob" />
      </button>
    </div>
  )
}

/* ---------- vues mois & semaine ---------- */

type BookingItem = Extract<AgendaItem, { kind: 'booking' }>
type BusyItem = Extract<AgendaItem, { kind: 'busy' }>

function MonthView({ model, onOpenDay }: {
  model: ReturnType<typeof useAgendaModel>
  onOpenDay: (iso: string) => void
}) {
  return (
    <section className="ag-month" aria-label="Vue mensuelle">
      <div className="ag-month-weekdays" aria-hidden="true">
        {WEEKDAY_SHORT.map(d => <span key={d}>{d}</span>)}
      </div>
      <div className="ag-month-grid">
        {model.monthDays.map(d => {
          const iso = isoDate(d)
          const items = model.itemsFor(iso)
          const bookings = items.filter((i): i is BookingItem => i.kind === 'booking')
          const busy = items.filter((i): i is BusyItem => i.kind === 'busy')
          const outside = d.getMonth() !== model.monthIndex
          const loadHours = Math.round(bookings.reduce((sum, b) => sum + b.booking.duration, 0) / 6) / 10
          const selected = iso === model.selected
          return (
            <button
              key={iso}
              type="button"
              className={'ag-mday' + (outside ? ' is-out' : '') + (selected ? ' is-on' : '')}
              onClick={() => onOpenDay(iso)}
              aria-label={`${dayLabel(iso)}${bookings.length ? `, ${bookings.length} séance${bookings.length > 1 ? 's' : ''}` : ''}`}
            >
              <span className="ag-mday-n">{d.getDate()}</span>
              {bookings.length > 0 ? (
                <em className="ag-mday-load">{bookings.length} · {loadHours}h</em>
              ) : busy.length > 0 ? (
                <em className="ag-mday-load is-perso">Perso</em>
              ) : (
                <em className="ag-mday-load is-off">—</em>
              )}
            </button>
          )
        })}
      </div>
    </section>
  )
}

function WeekView({ model, onOpenDay, onOpenStudent }: {
  model: ReturnType<typeof useAgendaModel>
  onOpenDay: (iso: string) => void
  onOpenStudent: (id: AgendaStudentId) => void
}) {
  return (
    <section className="ag-weekview" aria-label="Vue semaine">
      <div className="ag-wk-scroll">
        <div className="ag-wk-board">
          <div className="ag-wk-head">
            <span className="ag-wk-gutter" aria-hidden="true" />
            {model.weekDays.map((d, i) => {
              const iso = isoDate(d)
              return (
                <button
                  key={iso}
                  type="button"
                  className={'ag-wk-day' + (iso === model.selected ? ' is-on' : '')}
                  onClick={() => onOpenDay(iso)}
                >
                  <span>{WEEKDAY_SHORT[i]}</span>
                  <strong>{d.getDate()}</strong>
                </button>
              )
            })}
          </div>
          <div className="ag-wk-grid" style={{ height: WEEK_HOURS * 60 * WEEK_PX_PER_MIN }}>
            <div className="ag-wk-hours" aria-hidden="true">
              {Array.from({ length: WEEK_HOURS + 1 }, (_, i) => (
                <span key={i} style={{ top: i * 60 * WEEK_PX_PER_MIN }}>
                  {String(7 + i).padStart(2, '0')}:00
                </span>
              ))}
            </div>
            <div className="ag-wk-cols">
              {model.weekDays.map(d => {
                const iso = isoDate(d)
                return (
                  <div key={iso} className={'ag-wk-col' + (iso === model.selected ? ' is-on' : '')}>
                    {model.itemsFor(iso).map(item => (
                      <WeekBlock
                        key={item.kind === 'booking' ? item.booking.id : item.kind === 'busy' ? item.event.id : `${iso}-${item.slot.id}`}
                        item={item}
                        onOpenStudent={onOpenStudent}
                        onOpenDay={() => onOpenDay(iso)}
                      />
                    ))}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function WeekBlock({ item, onOpenStudent, onOpenDay }: {
  item: AgendaItem
  onOpenStudent: (id: AgendaStudentId) => void
  onOpenDay: () => void
}) {
  const duration = item.kind === 'booking'
    ? item.booking.duration
    : item.kind === 'busy'
      ? Math.max(20, toMin(item.event.end) - toMin(item.event.start))
      : item.slot.duration
  const top = Math.max(0, (toMin(item.start) - WEEK_MIN) * WEEK_PX_PER_MIN)
  const height = Math.max(24, duration * WEEK_PX_PER_MIN - 2)

  if (item.kind === 'booking') {
    const b = item.booking
    return (
      <button
        type="button"
        className={'ag-wk-event is-book' + (b.evolia ? ' is-evol' : '')}
        style={{ top, height }}
        onClick={() => onOpenStudent(b.student)}
        aria-label={`${b.time}, ${b.name}, ${MODALITY_LABEL[b.modality]}, ${FORMAT_LABEL[b.format]}`}
      >
        <span className="ag-wk-time">{b.time}</span>
        <strong>{b.name.split(' ')[0]}</strong>
        <span className="ag-wk-meta">
          <ModalityIcon modality={b.modality} size={9} /> {b.format === 'groupe' ? 'G' : 'P'}
          {b.evolia && <em className="ag-wk-evolia">EVOLIA</em>}
        </span>
      </button>
    )
  }

  if (item.kind === 'busy') {
    return (
      <div className="ag-wk-event is-busy" style={{ top, height }}>
        <span className="ag-wk-time">{item.event.start}</span>
        <strong>{item.event.title}</strong>
      </div>
    )
  }

  const s = item.slot
  return (
    <button
      type="button"
      className={'ag-wk-event is-free' + (s.blocked ? ' is-blocked' : '')}
      style={{ top, height }}
      onClick={onOpenDay}
      aria-label={`${s.time}, ${s.blocked ? 'bloqué' : 'disponible'}`}
    >
      <span className="ag-wk-time">{s.time}</span>
      <strong>{s.blocked ? 'Bloqué' : 'Libre'}</strong>
    </button>
  )
}

function ModalityIcon({ modality, size = 14 }: { modality: Modality; size?: number }) {
  const name = modality === 'visio' ? 'video' : modality === 'appel' ? 'phone' : 'location'
  return <Icon name={name} size={size} />
}

function BookingRow({ booking, onOpen }: { booking: Booking; onOpen: () => void }) {
  return (
    <SwipeRow
      blockable={false}
      onTap={onOpen}
      label={`Séance de ${booking.time} avec ${booking.name}`}
    >
      <div className="ag-row is-booked">
        <span className="ag-time">
          <ModalityIcon modality={booking.modality} />
          <span>{booking.time}</span>
        </span>
        <span className="ag-copy">
          <span className="ag-name">
            <strong>{booking.name}</strong>
            {booking.evolia && <em className="ag-evolia"><i /> EVOLIA</em>}
            <em className="ag-badge">{FORMAT_LABEL[booking.format]}</em>
          </span>
          <span className="ag-meta">{booking.duration} min</span>
        </span>
        <span className="ag-right">
          <span className="ag-price">{booking.price} €</span>
          <Icon name="chevron-right" size={13} />
        </span>
      </div>
    </SwipeRow>
  )
}

function BusyRow({ event }: { event: BusyEvent }) {
  return (
    <div className="ag-row is-busy">
      <span className="ag-time">
        <Icon name="calendar" size={14} />
        <span>{event.start}</span>
      </span>
      <span className="ag-copy">
        <span className="ag-name"><strong>Occupé (agenda perso)</strong></span>
        <span className="ag-meta">{event.title} · {event.start} – {event.end}</span>
      </span>
      <span className="ag-right"><Icon name="calendar" size={14} /></span>
    </div>
  )
}

function FreeRow({ slot, onEdit, onBlock, onUnblock }: {
  slot: AgendaSlot
  onEdit: () => void
  onBlock: () => void
  onUnblock: () => void
}) {
  const label = slot.blocked
    ? `Créneau bloqué à ${slot.time}${slot.individual ? '. Appuyer pour le libérer.' : '.'}`
    : `Créneau disponible à ${slot.time}, ${MODALITY_LABEL[slot.modality]}, ${FORMAT_LABEL[slot.format]}. Glisser vers la gauche pour le bloquer.`

  return (
    <SwipeRow
      blockable={!slot.blocked}
      onTap={slot.blocked ? (slot.individual ? onUnblock : undefined) : onEdit}
      onBlock={onBlock}
      label={label}
    >
      <div className={'ag-row ' + (slot.blocked ? 'is-blocked' : 'is-free')}>
        <span className="ag-time">
          {slot.blocked ? <Icon name="lock" size={14} /> : <ModalityIcon modality={slot.modality} />}
          <span>{slot.time}</span>
        </span>
        <span className="ag-copy">
          <span className="ag-name">
            <strong>{slot.blocked ? 'Créneau bloqué' : 'Créneau disponible'}</strong>
            <em className="ag-badge">{FORMAT_LABEL[slot.format]}</em>
          </span>
          <span className="ag-meta">{slot.duration} min{slot.location ? ` · ${slot.location}` : ''}</span>
        </span>
        <span className="ag-right">
          {!slot.blocked && <><span className="ag-price">{slot.price} €</span><Icon name="chevron-right" size={13} /></>}
        </span>
      </div>
    </SwipeRow>
  )
}

/* ---------- swipe ---------- */

function SwipeRow({ children, blockable, onTap, onBlock, label }: {
  children: ReactNode
  blockable: boolean
  onTap?: () => void
  onBlock?: () => void
  label: string
}) {
  const [dx, setDx] = useState(0)
  const startX = useRef(0)
  const startY = useRef(0)
  const down = useRef(false)
  const moved = useRef(false)

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    down.current = true
    moved.current = false
    startX.current = e.clientX
    startY.current = e.clientY
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!down.current) return
    const deltaX = e.clientX - startX.current
    const deltaY = e.clientY - startY.current
    if (Math.abs(deltaX) < Math.abs(deltaY)) return
    if (Math.abs(deltaX) > 6) moved.current = true
    if (blockable) setDx(Math.max(-92, Math.min(0, deltaX)))
  }

  const onPointerUp = () => {
    if (!down.current) return
    down.current = false
    if (blockable && dx < -52) onBlock?.()
    setDx(0)
  }

  const onPointerCancel = () => {
    down.current = false
    setDx(0)
  }

  return (
    <div className={'ag-swipe' + (blockable ? ' is-drag' : '')}>
      {blockable && (
        <span className="ag-swipe-action" aria-hidden>
          <Icon name="lock" size={15} />
          Bloquer
        </span>
      )}
      <div
        className="ag-swipe-card"
        style={{
          transform: `translateX(${dx}px)`,
          transition: down.current ? 'none' : 'transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClick={() => { if (!moved.current) onTap?.() }}
        onKeyDown={e => {
          if (onTap && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            onTap()
          }
        }}
        role={onTap ? 'button' : undefined}
        tabIndex={onTap ? 0 : undefined}
        aria-label={label}
      >
        {children}
      </div>
    </div>
  )
}

/* ---------- feuilles ---------- */

function SheetShell({ children, onClose, label }: { children: ReactNode; onClose: () => void; label: string }) {
  return (
    <div className="ag-sheet-backdrop" onClick={onClose}>
      <div
        className="ag-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={e => e.stopPropagation()}
      >
        <span className="ag-grip" />
        {children}
      </div>
    </div>
  )
}

function SlotSheet({ mode, slot, dateLabel, defaultPrice, onClose, onSave }: {
  mode: 'create' | 'edit'
  slot?: AgendaSlot
  dateLabel: string
  defaultPrice: number
  onClose: () => void
  onSave: (data: SlotInput) => string | null
}) {
  const [time, setTime] = useState(slot?.time ?? '10:00')
  const [modality, setModality] = useState<Modality>(slot?.modality ?? 'visio')
  const [format, setFormat] = useState<SlotFormat>(slot?.format ?? 'prive')
  const [price, setPrice] = useState(String(slot?.price ?? defaultPrice))
  const [location, setLocation] = useState(slot?.location ?? '')
  const [repeat, setRepeat] = useState(slot ? Boolean(slot.templateId) : true)
  const [error, setError] = useState<string | null>(null)

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const value = Number.parseInt(price, 10) || 0
    if (value <= 0) { setError('Indiquez un tarif pour ce créneau.'); return }
    if (!time) { setError('Choisissez une heure.'); return }
    const err = onSave({ time, modality, format, price: value, location: location.trim() || undefined, repeat })
    if (err) setError(err)
  }

  return (
    <SheetShell onClose={onClose} label={mode === 'create' ? 'Ajouter un créneau' : 'Modifier le créneau'}>
      <div className="ag-sheet-head">
        <div>
          <span className="c2-eyebrow">{dateLabel.toUpperCase()}</span>
          <h2>{mode === 'create' ? 'Ajouter un créneau' : 'Modifier le créneau'}</h2>
        </div>
        <button type="button" className="c2-icon" onClick={onClose} aria-label="Fermer">
          <Icon name="close" size={18} />
        </button>
      </div>

      <form className="ag-form" onSubmit={submit}>
        <label className="ag-field">
          <span className="ag-label">Heure</span>
          <input
            className="ag-time-field"
            type="time"
            step={900}
            value={time}
            onChange={e => { setTime(e.target.value); setError(null) }}
          />
        </label>

        <div className="ag-field">
          <span className="ag-label">Modalité</span>
          <div className="ag-seg is-3" role="group" aria-label="Modalité">
            {(['visio', 'appel', 'presentiel'] as Modality[]).map(m => (
              <button
                key={m}
                type="button"
                className={modality === m ? 'is-on' : ''}
                onClick={() => setModality(m)}
                aria-pressed={modality === m}
              >
                <ModalityIcon modality={m} size={13} />
                {MODALITY_LABEL[m]}
              </button>
            ))}
          </div>
        </div>

        <div className="ag-two">
          <div className="ag-field">
            <span className="ag-label">Format</span>
            <div className="ag-seg is-2" role="group" aria-label="Format">
              {(['prive', 'groupe'] as SlotFormat[]).map(f => (
                <button
                  key={f}
                  type="button"
                  className={format === f ? 'is-on' : ''}
                  onClick={() => setFormat(f)}
                  aria-pressed={format === f}
                >
                  {FORMAT_LABEL[f]}
                </button>
              ))}
            </div>
          </div>

          <label className="ag-field">
            <span className="ag-label">Tarif</span>
            <span className="ag-price-input">
              <input
                value={price}
                inputMode="numeric"
                aria-label="Tarif du créneau en euros"
                onChange={e => { setPrice(e.target.value.replace(/\D/g, '').slice(0, 3)); setError(null) }}
              />
              <em>€</em>
            </span>
          </label>
        </div>

        <label className="ag-field">
          <span className="ag-label">Lieu</span>
          <input
            className="ag-text-field"
            value={location}
            onChange={e => setLocation(e.target.value)}
            placeholder={modality === 'presentiel' ? 'Studio, adresse…' : 'Visio ou téléphone'}
          />
        </label>

        {mode === 'create' ? (
          <div className="ag-field">
            <span className="ag-label">Répétition</span>
            <div className="ag-seg is-2" role="group" aria-label="Répétition">
              <button type="button" className={repeat ? 'is-on' : ''} onClick={() => setRepeat(true)} aria-pressed={repeat}>
                Chaque semaine
              </button>
              <button type="button" className={!repeat ? 'is-on' : ''} onClick={() => setRepeat(false)} aria-pressed={!repeat}>
                Une seule fois
              </button>
            </div>
          </div>
        ) : (
          <p className="ag-repeat-note">
            {slot?.templateId ? 'Semaine type · s’applique à toutes les semaines' : 'Ce jour uniquement'}
          </p>
        )}

        <p className="ag-inherit">
          <Icon name="sparkle" size={12} />
          Lieu, format et tarif restent attachés à ce créneau de la semaine type.
        </p>

        {error && <p className="ag-error" role="alert">{error}</p>}

        <button type="submit" className="c2-btn ag-submit">
          {mode === 'create' ? 'Ajouter le créneau' : 'Enregistrer'}
        </button>
      </form>
    </SheetShell>
  )
}

function SyncSheet({ model, onClose }: {
  model: ReturnType<typeof useAgendaModel>
  onClose: () => void
}) {
  const sources: { id: CalendarSource; name: string }[] = [
    { id: 'google', name: 'Google Calendar' },
    { id: 'apple', name: 'Apple Calendar' },
  ]

  return (
    <SheetShell onClose={onClose} label="Synchronisation des agendas">
      <div className="ag-sheet-head">
        <div>
          <span className="c2-eyebrow">AGENDAS PERSO</span>
          <h2>Synchronisation</h2>
        </div>
        <button type="button" className="c2-icon" onClick={onClose} aria-label="Fermer">
          <Icon name="close" size={18} />
        </button>
      </div>

      <p className="ag-sheet-sub">
        Vos agendas restent privés. EVOL les lit uniquement pour bloquer les créneaux déjà occupés.
      </p>

      <div className="ag-cals">
        {sources.map(src => {
          const on = model.calendars[src.id]
          return (
            <button
              key={src.id}
              type="button"
              className="ag-cal"
              onClick={() => (on ? model.disconnect(src.id) : model.connect(src.id))}
              aria-pressed={on}
              aria-label={`${on ? 'Déconnecter' : 'Connecter'} ${src.name} en lecture seule`}
            >
              <span className="ag-cal-ico">
                {src.id === 'google' ? <GoogleIcon size={18} /> : <AppleIcon size={18} />}
              </span>
              <span className="ag-cal-copy">
                <strong>{src.name}</strong>
                <span>{on ? 'Connecté · lecture seule' : 'Connecter en lecture seule'}</span>
              </span>
              {on
                ? <span className="ag-cal-check"><Icon name="check" size={13} strokeWidth={2.4} /></span>
                : <span className="ag-cal-plus"><Icon name="plus" size={16} /></span>}
            </button>
          )
        })}
      </div>

      <p className="ag-readonly">
        <Icon name="lock" size={12} />
        Lecture seule : EVOL ne crée, ne modifie et ne supprime jamais d’événement dans vos agendas.
      </p>
    </SheetShell>
  )
}
