import { useId, useState } from 'react'
import { Icon } from './Icon'

export function Avatar({ hue, initials, photo, size = 44, ring = false }: {
  hue: string
  initials: string
  photo?: string
  size?: number
  ring?: boolean
}) {
  const [failed, setFailed] = useState(false)
  const showPhoto = photo && !failed
  return (
    <div
      className={'avatar' + (showPhoto ? ' has-photo' : '') + (ring ? ' ring' : '')}
      style={{
        width: size, height: size,
        ...(showPhoto ? {} : {
          background: `linear-gradient(140deg, hsl(${hue} 20% 90%), hsl(${hue} 12% 80%))`,
          fontSize: size * 0.34,
        }),
      }}
    >
      {showPhoto
        ? <img src={photo} alt={initials} onError={() => setFailed(true)} />
        : initials}
    </div>
  )
}

/* EVA — icône ronde organique, gradient signature, sans visage ni yeux */
export function EvaAvatar({ size = 46 }: { size?: number }) {
  const uid = useId().replace(/:/g, '')
  const clip = `eva-clip-${uid}`
  const base = `eva-base-${uid}`
  const blur = `eva-blur-${uid}`
  return (
    <span className="eva-avatar" style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 48 48" width={size} height={size}>
        <defs>
          <clipPath id={clip}>
            <path d="M24 1.6c8 0 13.7 3.7 16.9 9.4 3.2 5.8 2.8 13.2-.7 19.3-3.5 6.1-9.4 9.6-16.6 9.6-7 0-12.9-3.3-16.4-9.3C3.6 24.5 3.8 17 7.2 11.1 10.4 5.5 16 1.6 24 1.6Z" />
          </clipPath>
          <linearGradient id={base} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--eva-stop-warm, var(--color-radar-warm))" />
            <stop offset="0.46" stopColor="var(--eva-stop-violet, var(--color-radar-violet))" />
            <stop offset="1" stopColor="var(--eva-stop-cool, var(--color-radar-cool))" />
          </linearGradient>
          <radialGradient id={`${base}-glow`} cx="32%" cy="24%" r="78%">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.5" />
            <stop offset="0.55" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <filter id={blur} x="-45%" y="-45%" width="190%" height="190%">
            <feGaussianBlur stdDeviation="4.5" />
          </filter>
        </defs>
        <g clipPath={`url(#${clip})`}>
          <rect x="0" y="0" width="48" height="48" fill={`url(#${base})`} />
          <ellipse cx="12" cy="15" rx="13" ry="11" className="eva-blob-a" fill="var(--color-radar-warm)" opacity="0.55" filter={`url(#${blur})`} />
          <ellipse cx="37" cy="14" rx="11" ry="13" className="eva-blob-b" fill="var(--color-radar-violet)" opacity="0.45" filter={`url(#${blur})`} />
          <ellipse cx="18" cy="37" rx="14" ry="10" className="eva-blob-c" fill="var(--color-radar-cool)" opacity="0.65" filter={`url(#${blur})`} />
          <ellipse cx="38" cy="36" rx="10" ry="9" className="eva-blob-d" fill="var(--color-radar-violet)" opacity="0.7" filter={`url(#${blur})`} />
          <rect x="0" y="0" width="48" height="48" fill={`url(#${base}-glow)`} />
        </g>
        <path
          d="M24 1.6c8 0 13.7 3.7 16.9 9.4 3.2 5.8 2.8 13.2-.7 19.3-3.5 6.1-9.4 9.6-16.6 9.6-7 0-12.9-3.3-16.4-9.3C3.6 24.5 3.8 17 7.2 11.1 10.4 5.5 16 1.6 24 1.6Z"
          fill="none"
          stroke="rgba(255,255,255,0.32)"
          strokeWidth="0.9"
        />
      </svg>
    </span>
  )
}

/* Version immersive : même orbe, état d’écoute / réflexion / réponse */
export function EvaOrb({ size = 96, state = 'idle' }: { size?: number; state?: 'idle' | 'listening' | 'thinking' | 'replying' }) {
  return (
    <span className={'eva-orb ' + state}>
      <EvaAvatar size={size} />
    </span>
  )
}

/* Bascule de thème — piste, curseur et libellé restent lisibles dans les deux palettes */
export function ThemeToggle({ theme, onChange }: {
  theme: 'dark' | 'light'
  onChange: (theme: 'dark' | 'light') => void
}) {
  const light = theme === 'light'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={light}
      aria-label={light ? 'Passer au thème sombre' : 'Passer au thème clair'}
      title={light ? 'Passer au thème sombre' : 'Passer au thème clair'}
      className={'theme-toggle' + (light ? ' on' : '')}
      onClick={() => onChange(light ? 'dark' : 'light')}
    >
      <span className="theme-toggle-knob" aria-hidden>
        <Icon name={light ? 'sun' : 'moon'} size={13} strokeWidth={1.8} />
      </span>
    </button>
  )
}

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden>
      <circle cx="20" cy="20" r="18.5" stroke="currentColor" strokeWidth="1.4" opacity="0.5" />
      <path d="M20 7c3.4 4.7 7.2 6.8 12.7 7.5C27.2 15.2 23.4 17.3 20 22c-3.4-4.7-7.2-6.8-12.7-7.5C12.8 13.8 16.6 11.7 20 7Z" fill="currentColor" />
      <circle cx="20" cy="29.5" r="2.1" fill="currentColor" />
    </svg>
  )
}
