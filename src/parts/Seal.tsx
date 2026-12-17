import { useId } from 'react'
import { MONO } from '../mono'

export const Mono = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 196 196" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d={MONO} /></svg>
)

export const Ring = ({ className, size = 15.2 }: { className?: string; size?: number }) => {
  const id = useId()
  return (
    <svg className={className} viewBox="0 0 200 200" aria-hidden="true">
      <path id={id} d="M100 100 m-80 0 a80 80 0 1 1 160 0 a80 80 0 1 1 -160 0" fill="none" />
      <text fontSize={size} textLength="496" className="ring-text"><textPath href={`#${id}`}>THE CREATIVE MECHANIC · WORLD CLASS HUMAN · </textPath></text>
    </svg>
  )
}

export const Seal = ({ className }: { className?: string }) => (
  <span className={`seal-mini ${className ?? ''}`}><Ring className="spin" /><Mono className="m" /></span>
)
