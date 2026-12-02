/* Tokens sémantiques EVOL — source unique des couleurs, rayons, ombres et mouvements.
   Le parcours coaché utilise le thème clair par défaut ; l'espace coach force le sombre.
   Les exports `tokens` et `cssVariables` restent l'alias sombre consommé par la V2
   jusqu'à sa convergence dans le parcours principal. */

export type ThemeName = 'light' | 'dark'

const typography = {
  fontSans: '"Outfit", "Poppins", system-ui, -apple-system, sans-serif',
  /* Une seule famille pour les trois parcours (Classique, Evolia, Coach). */
  fontDisplay: '"Outfit", "Poppins", system-ui, -apple-system, sans-serif',
  size: {
    xs: '12px',
    sm: '14px',
    md: '16px',
    lg: '20px',
    xl: '28px',
    display: '34px',
  },
  weight: { regular: 400, semibold: 600 },
  line: { tight: 1.1, normal: 1.4, loose: 1.55 },
} as const

const space = {
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  7: '32px',
  8: '40px',
  9: '48px',
} as const

const radius = {
  xs: '8px',
  sm: '12px',
  md: '16px',
  lg: '20px',
  xl: '24px',
  pill: '9999px',
} as const

const motion = {
  press: '120ms',
  fast: '120ms',
  base: '200ms',
  slow: '300ms',
  sheet: '300ms',
  radar: '500ms',
  easing: 'cubic-bezier(0.2, 0, 0, 1)',
} as const

const icon = { sm: '16px', md: '20px', lg: '24px', xl: '32px' } as const
const breakpoint = { compact: 360, reference: 390, phoneMax: 430, tablet: 768 } as const

/* Dégradé de marque historique : il porte la tagline, le prénom, le radar et EVA. */
const signatureGradient = 'linear-gradient(100deg, #FF5B4D 0%, #C98AF2 46%, #5B6BFF 100%)'
/* Variante plus lumineuse pour les surfaces sombres (#0D0F13). */
const signatureGradientDark = 'linear-gradient(100deg, #FF9187 0%, #DDB8FF 46%, #9AA5FF 100%)'

const light = {
  color: {
    bg: {
      base: '#F4F4F6',
      elevated: '#FFFFFF',
      soft: '#ECECF0',
      deep: '#ECECF0',
    },
    text: {
      primary: '#111827',
      secondary: '#4B5563',
      muted: '#6B7280',
      inverse: '#FFFFFF',
    },
    border: {
      subtle: 'rgba(17, 24, 39, 0.06)',
      strong: 'rgba(17, 24, 39, 0.12)',
    },
    radar: {
      warm: '#FF5B4D',
      violet: '#C98AF2',
      cool: '#5B6BFF',
    },
    accent: {
      warm: '#1E3A5F',
      violet: '#272B40',
      cool: '#334155',
      mint: '#1E3A5F',
      sand: '#4B5563',
      evolia: '#65000B',
    },
    action: {
      bg: '#09090B',
      text: '#FFFFFF',
    },
  },
  gradient: {
    brand: 'linear-gradient(135deg, #1E3A5F 0%, #272B40 100%)',
    signature: signatureGradient,
    brandContrast: signatureGradient,
    glass: 'linear-gradient(145deg, rgba(255,255,255,0.72), rgba(255,255,255,0.42))',
    surface: 'linear-gradient(145deg, #FFFFFF 0%, #F4F4F5 100%)',
    page: 'linear-gradient(180deg, #F4F4F6 0%, #F4F4F6 100%)',
    secondary: 'linear-gradient(135deg, #334155 0%, #1F2937 100%)',
    program: 'linear-gradient(135deg, #65000B 0%, #26141E 100%)',
  },
  shadow: {
    card: '0 1px 2px rgba(17, 24, 39, 0.04)',
    float: '0 10px 30px rgba(17, 24, 39, 0.08)',
    sheet: '0 -16px 48px rgba(17, 24, 39, 0.12)',
  },
} as const

const dark = {
  color: {
    bg: {
      base: '#0D0F13',
      elevated: '#15181E',
      soft: '#1E222B',
      deep: '#090B0F',
    },
    text: {
      primary: '#F3F4F6',
      secondary: '#CBD5E1',
      muted: '#94A3B8',
      inverse: '#FFFFFF',
    },
    border: {
      subtle: 'rgba(226, 230, 236, 0.10)',
      strong: 'rgba(226, 230, 236, 0.18)',
    },
    radar: {
      warm: '#FF5B4D',
      violet: '#C98AF2',
      cool: '#5B6BFF',
    },
    accent: {
      warm: '#1E3A5F',
      violet: '#272B40',
      cool: '#334155',
      mint: '#1E3A5F',
      sand: '#4B5563',
      evolia: '#65000B',
    },
    action: {
      bg: '#F3F4F6',
      text: '#09090B',
    },
  },
  gradient: {
    brand: 'linear-gradient(135deg, #1E3A5F 0%, #272B40 100%)',
    signature: signatureGradientDark,
    brandContrast: signatureGradientDark,
    glass: 'linear-gradient(145deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))',
    surface: 'linear-gradient(145deg, #1B1F27 0%, #15181E 100%)',
    page: 'linear-gradient(180deg, #0D0F13 0%, #15181E 100%)',
    secondary: 'linear-gradient(135deg, #334155 0%, #1F2937 100%)',
    program: 'linear-gradient(135deg, #65000B 0%, #26141E 100%)',
  },
  shadow: {
    card: '0 1px 2px rgba(0, 0, 0, 0.24)',
    float: '0 10px 30px rgba(0, 0, 0, 0.32)',
    sheet: '0 -16px 48px rgba(0, 0, 0, 0.42)',
  },
} as const

export const themeTokens = {
  light: {
    ...light,
    typography,
    space,
    radius,
    motion,
    icon,
    breakpoint,
  },
  dark: {
    ...dark,
    typography,
    space,
    radius,
    motion,
    icon,
    breakpoint,
  },
} as const

/** Alias sombre historique, consommé par la V2 jusqu'à sa convergence. */
export const tokens = themeTokens.dark

export function themeCssVariables(theme: ThemeName): Record<string, string> {
  const t = themeTokens[theme]
  return {
    '--color-bg-base': t.color.bg.base,
    '--color-bg-elevated': t.color.bg.elevated,
    '--color-bg-soft': t.color.bg.soft,
    '--color-bg-deep': t.color.bg.deep,
    '--color-text-primary': t.color.text.primary,
    '--color-text-secondary': t.color.text.secondary,
    '--color-text-muted': t.color.text.muted,
    '--color-text-inverse': t.color.text.inverse,
    '--color-border-subtle': t.color.border.subtle,
    '--color-border-strong': t.color.border.strong,
    '--color-radar-warm': t.color.radar.warm,
    '--color-radar-violet': t.color.radar.violet,
    '--color-radar-cool': t.color.radar.cool,
    '--color-accent-warm': t.color.accent.warm,
    '--color-accent-violet': t.color.accent.violet,
    '--color-accent-cool': t.color.accent.cool,
    '--color-accent-mint': t.color.accent.mint,
    '--color-accent-sand': t.color.accent.sand,
    '--color-accent-evolia': t.color.accent.evolia,
    '--gradient-brand': t.gradient.brand,
    '--gradient-brand-contrast': t.gradient.brandContrast,
    '--gradient-signature': t.gradient.signature,
    '--gradient-glass': t.gradient.glass,
    '--gradient-surface': t.gradient.surface,
    '--gradient-page': t.gradient.page,
    '--gradient-secondary': t.gradient.secondary,
    '--gradient-program': t.gradient.program,
    '--font-sans': t.typography.fontSans,
    '--font-display': t.typography.fontDisplay,
    '--space-1': t.space[1],
    '--space-2': t.space[2],
    '--space-3': t.space[3],
    '--space-4': t.space[4],
    '--space-5': t.space[5],
    '--space-6': t.space[6],
    '--space-7': t.space[7],
    '--space-8': t.space[8],
    '--radius-xs': t.radius.xs,
    '--radius-sm': t.radius.sm,
    '--radius-md': t.radius.md,
    '--radius-lg': t.radius.lg,
    '--radius-xl': t.radius.xl,
    '--radius-pill': t.radius.pill,
    '--shadow-card': t.shadow.card,
    '--shadow-float': t.shadow.float,
    '--shadow-sheet': t.shadow.sheet,
    '--motion-fast': t.motion.fast,
    '--motion-press': t.motion.press,
    '--motion-base': t.motion.base,
    '--motion-slow': t.motion.slow,
    '--motion-radar': t.motion.radar,
    '--ease-out': t.motion.easing,

    /* Alias historiques consommés par les feuilles Classique. */
    '--bg': t.color.bg.base,
    '--bg-elev': t.color.bg.elevated,
    '--bg-soft': t.color.bg.soft,
    '--ink': t.color.text.primary,
    '--ink-2': t.color.text.secondary,
    '--ink-3': t.color.text.muted,
    '--line': t.color.border.subtle,
    '--line-strong': t.color.border.strong,
    '--grad': t.gradient.brand,
    '--grad-signature': t.gradient.signature,
    '--grad-brand-contrast': t.gradient.brandContrast,
    '--eva-stop-warm': theme === 'dark' ? '#FF9187' : '#FF5B4D',
    '--eva-stop-violet': theme === 'dark' ? '#DDB8FF' : '#C98AF2',
    '--eva-stop-cool': theme === 'dark' ? '#9AA5FF' : '#5B6BFF',
    '--login-tagline-grad': t.gradient.signature,
    '--accent-grad': t.gradient.brand,
    '--page-grad': t.gradient.page,
    '--surface-grad': t.gradient.surface,
    '--secondary-grad': t.gradient.secondary,
    '--program-grad': t.gradient.program,
    '--eva-grad': t.gradient.signature,
    '--r-card': t.radius.lg,
    '--r-btn': t.radius.sm,
    '--sans': t.typography.fontSans,
    '--disp': t.typography.fontDisplay,
    '--brand-red': t.color.accent.evolia,
    '--brand-blue': t.color.accent.violet,
    '--brand-purple': t.color.accent.cool,
  }
}

/** Alias sombre historique, consommé par les écrans V2 et legacy. */
export const cssVariables: Record<string, string> = themeCssVariables('dark')
