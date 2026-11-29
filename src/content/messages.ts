import type { DomainState } from '../types/evol'

/* Textes bienveillants, moins de 140 caractères, sans point d'exclamation insistant. */

export const GLOBAL_MESSAGES = [
  'Vous évoluez, à votre rythme.',
  'Chaque petit pas compte, même les plus discrets.',
  'Votre écosystème grandit avec vous.',
]

export const STATE_MESSAGES: Record<'calm' | 'paused' | 'resume', string[]> = {
  calm: [
    'Un parcours n’est jamais une ligne droite. Votre [domaine] vous attend, à votre rythme.',
    'Les pauses font partie du chemin. Ce que vous avez construit reste là.',
    'Une seule minute suffit pour reprendre.',
  ],
  paused: [
    'Prendre du recul, c’est aussi avancer. Votre acquis en [domaine] est intact.',
    'Quand vous le voudrez, [coach] sera ravi(e) de reprendre avec vous.',
    'Chaque belle trajectoire a ses creux. Vous gardez tout ce que vous avez appris.',
  ],
  resume: [
    'Content de vous revoir. On reprend en douceur, une petite étape à la fois.',
    'Ce retour compte autant que le départ.',
  ],
}

export function dailyPhrase(seed = 0): string {
  return GLOBAL_MESSAGES[Math.abs(seed) % GLOBAL_MESSAGES.length]
}

export function stateMessage(
  state: DomainState,
  domainLabel: string,
  coachName: string,
  seed = 0,
): string | null {
  if (state === 'active') return null
  const key = state === 'paused' ? 'paused' : state === 'resume' ? 'resume' : 'calm'
  const bank = STATE_MESSAGES[key]
  return bank[Math.abs(seed) % bank.length]
    .split('[domaine]').join(domainLabel)
    .split('[coach]').join(coachName)
}
