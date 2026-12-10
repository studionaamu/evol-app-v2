import { createElement, type HTMLAttributes, type ReactNode } from 'react'

/**
 * Une famille de lignes en verre : un seul lavis rose → lilas derrière
 * le groupe, des lignes translucides sans bordure.
 */
export function GlassGroup({
  children,
  className = '',
  as = 'div',
  label,
}: {
  children: ReactNode
  className?: string
  as?: 'div' | 'section'
  label?: string
}) {
  return createElement(
    as,
    {
      className: `ev-glass-group${className ? ` ${className}` : ''}`,
      ...(label ? { 'aria-label': label } : {}),
    },
    <span className="ev-glass-wash" aria-hidden key="wash" />,
    children,
  )
}

export function GlassLine({
  children,
  className = '',
  as = 'div',
  ...rest
}: HTMLAttributes<HTMLElement> & {
  children: ReactNode
  as?: 'div' | 'article'
}) {
  return createElement(
    as,
    { className: `ev-glass-line${className ? ` ${className}` : ''}`, ...rest },
    children,
  )
}
