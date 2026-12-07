/* Retours haptiques légers — jamais appuyés.
   Silencieux quand le support ou l'utilisateur ne le permet pas. */

type HapticKind = 'light' | 'select' | 'success'

const PATTERNS: Record<HapticKind, number | number[]> = {
  light: 8,
  select: [6, 18, 6],
  success: [8, 26, 12],
}

export function haptic(kind: HapticKind = 'light') {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return
  try {
    navigator.vibrate(PATTERNS[kind])
  } catch {
    /* vibration refusée : on continue sans bruit */
  }
}
