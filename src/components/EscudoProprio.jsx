import { useId } from 'react'

const FORMAS = [
  'M32 3 57 9v24c0 14-10 22-25 28C17 55 7 47 7 33V9Z',
  'M32 3a29 29 0 1 1 0 58 29 29 0 0 1 0-58Z',
  'M8 5h48v32c0 11-9 17-24 24C17 54 8 48 8 37Z',
  'M32 3 59 18v28L32 61 5 46V18Z',
  'M10 4q22 7 44 0 6 14 3 30-4 18-25 27Q11 52 7 34 4 18 10 4Z',
]
const DETALHES = [
  'M0 0h64v15H0Z',
  'M0 0h12v64H0ZM52 0h12v64H52Z',
  'M0 47h64v17H0Z',
  'M0 0h64v13H0ZM0 51h64v13H0Z',
  'M0 0h64L0 24Z',
]

// Escudo original da Liga FutPH: duas cores e a sigla do clube numa faixa.
export default function EscudoProprio({ sigla, a, b, texto, molde, className }) {
  const id = `esc${useId().replace(/\W/g, '')}`
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={`escudo inline-block shrink-0 ${className}`}>
      <clipPath id={id}><path d={FORMAS[molde]} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <path d="M0 0h64v64H0Z" fill={a} />
        <path d={DETALHES[molde]} fill={b} />
        <path d="M0 21h64v23H0Z" fill={b} />
        <path d="M0 23h64v19H0Z" fill={a} />
      </g>
      <text x="32" y="39" textAnchor="middle" fontSize="19" fontWeight="800" fontFamily="Rajdhani, sans-serif" fill={texto}>{sigla}</text>
      <path d={FORMAS[molde]} fill="none" stroke="#0b1220" strokeWidth="4.5" strokeLinejoin="round" />
      <path d={FORMAS[molde]} fill="none" stroke="#f1f5f9" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}
