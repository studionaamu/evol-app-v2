/* Un seul endroit pour formater les jours et les heures.
   Les créneaux de démonstration contiennent encore un jour dans leur libellé
   (« Jeu 26 · 07:30 ») : on ne garde que l'heure, le sélecteur de jour fait foi. */

export function formatDayLong(date: Date): string {
  return date.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

export function slotTime(slot: string): string {
  return slot.match(/\d{1,2}:\d{2}/)?.[0] ?? slot
}

export function slotLabel(slot: string): string {
  const time = slotTime(slot)
  if (time === slot) return slot
  const day = slot.replace(/\s*[·-]?\s*\d{1,2}:\d{2}.*$/, '').trim()
  return /^(aujourd|demain)/i.test(day) ? `${day} · ${time}` : time
}

export function nextSlotLabel(slots: string[]): string {
  const now = new Date()
  const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const next = slots.find(slot => /^demain/i.test(slot) || slotTime(slot) >= nowTime)
  return slotLabel(next ?? slots[0] ?? '')
}

export function hasSlotToday(slots: string[]): boolean {
  return /^aujourd/i.test(nextSlotLabel(slots))
}
