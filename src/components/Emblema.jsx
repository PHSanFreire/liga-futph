import { useId } from 'react'

// Emblemas próprios da Liga FutPH (desenhos originais, sem relação com os das ligas de verdade).
// Cores fixas de propósito: são a marca da competição e valem nos dois temas.
const SIMBOLOS = {
  // Rosa
  1: (
    <>
      {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx="32" cy="17.5" r="7" transform={`rotate(${a} 32 27)`} fill="#fff" />)}
      <circle cx="32" cy="27" r="5" fill="#ffc83d" />
    </>
  ),
  // Sol sobre o mar
  2: (
    <>
      {[-75, -45, -15, 15, 45, 75].map((a) => <path key={a} d="M32 9v5" transform={`rotate(${a} 32 28)`} stroke="#ffd34d" strokeWidth="3" strokeLinecap="round" />)}
      <path d="M22 28a10 10 0 0 1 20 0Z" fill="#ffd34d" />
      <path d="M16 33q4-4 8 0t8 0 8 0 8 0M18 39q3.5-3.5 7 0t7 0 7 0 7 0" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
    </>
  ),
  // Torre
  4: (
    <>
      <path d="M20 13h5v4h4.5v-4h5v4H39v-4h5v11H20Z" fill="#ffce3a" />
      <path d="M23 25h18v16H23Z" fill="#ffe08a" />
      <path d="M28.5 41v-7a3.5 3.5 0 0 1 7 0v7Z" fill="#7d0f1c" />
    </>
  ),
  // Floco de neve
  5: (
    <g stroke="#fff" strokeWidth="2.8" strokeLinecap="round" fill="none">
      {[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d="M32 27V11M32 17l-4-3.5M32 17l4-3.5" transform={`rotate(${a} 32 27)`} />)}
    </g>
  ),
  // Touro
  6: (
    <>
      <path d="M13 13c1 9 6 12 13 12h12c7 0 12-3 13-12-4 5-8 6-13 6H26c-5 0-9-1-13-6Z" fill="#fff" />
      <path d="M23 22h18l-2 12-4 7h-6l-4-7Z" fill="#ffc53d" />
      <circle cx="28" cy="29" r="1.6" fill="#7a1206" /><circle cx="36" cy="29" r="1.6" fill="#7a1206" />
    </>
  ),
  // Montanhas
  7: (
    <>
      <circle cx="43" cy="16" r="5" fill="#ffd34d" />
      <path d="M12 41 27 16l8 13 5-6 12 18Z" fill="#fff" />
      <path d="M22 24.3 27 16l5.2 8.5-3 2.5-2.7-2.5-2.3 2.5Z" fill="#9b7bf0" />
    </>
  ),
  // Tucano
  8: (
    <>
      <path d="M17 41c-3-13 1-26 12-28 7-1 11 4 11 10 0 9-6 9-8 18Z" fill="#10231b" />
      <path d="M22 30c0-8 4-13 9-13 4 0 6 3 6 7 0 6-5 9-10 9-3 0-5-1-5-3Z" fill="#fff" />
      <path d="M36 15c10-3 18 3 18 15-3-5-9-6-17-5 1-3 1-7-1-10Z" fill="#ff9a1f" />
      <path d="M50 18.500c3 3 4 7 4 11.500-1.500-2.500-3.500-4-6-4.600 2-2 2.500-4.500 2-6.900Z" fill="#10231b" />
      <circle cx="31" cy="21.500" r="3.200" fill="#27b7ff" /><circle cx="31" cy="21.500" r="1.500" fill="#10231b" />
    </>
  ),
  // Globo e barco à vela
  9: (
    <>
      <circle cx="32" cy="26" r="16" fill="#ffffff22" stroke="#fff" strokeWidth="1.8" />
      <path d="M32 10c-9 9-9 23 0 32M32 10c9 9 9 23 0 32M16.500 22h31" fill="none" stroke="#fff" strokeWidth="1.300" opacity=".6" />
      <path d="M31 12v18H19Z" fill="#fff" />
      <path d="M33.500 16v14H44Z" fill="#ffd34d" />
      <path d="M17 32h30l-5 6H22Z" fill="#ff7a45" />
      <path d="M13 41q3.200-3 6.400 0t6.400 0 6.400 0 6.400 0 6.400 0 6.400 0" fill="none" stroke="#7fe9ff" strokeWidth="2.600" strokeLinecap="round" />
    </>
  ),
}
const CORES = { 1: ['#e0293f', '#241a6b'], 2: ['#12c4c9', '#0b4fb3'], 4: ['#d31f2f', '#26070c'], 5: ['#4cc3ff', '#123a86'], 6: ['#ff8a1f', '#b3160f'], 7: ['#9a5cff', '#3a1478'], 8: ['#19b35a', '#06402b'], 9: ['#1690a8', '#0a2540'] }
const SERIES = { 1: ['A', '#ffcf40', '#5a3c00'], 2: ['B', '#dfe6ee', '#2b3a4a'], 3: ['C', '#e39a5b', '#4a2207'] }
const TACA = 'M20 14h24v9c0 8-4.5 13-9.5 14.5V44H41v5H23v-5h6.5v-6.5C24.5 36 20 31 20 23Z'
const ALCAS = 'M20 18h-6c0 8 3 12 8.5 13M44 18h6c0 8-3 12-8.5 13'

function Fundo({ id, cores }) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={cores[0]} />
        <stop offset="1" stopColor={cores[1]} />
      </linearGradient>
    </defs>
  )
}

// tipo: 'liga' (superliga e, opcional, nivel), 'nacional' (superliga), 'champions', 'pre_champions' (mesmo desenho da champions) ou 'continental'
export default function Emblema({ tipo, superliga, nivel, className = 'size-14' }) {
  const id = `emb${useId().replace(/\W/g, '')}`
  const cor = `url(#${id})`
  const svg = { viewBox: '0 0 64 64', 'aria-hidden': true, className: `shrink-0 ${className}` }

  if (tipo === 'champions' || tipo === 'pre_champions') {
    return (
      <svg {...svg}>
        <Fundo id={id} cores={['#6a2bff', '#070b3f']} />
        <path d="M32 2 58 17v30L32 62 6 47V17Z" fill={cor} stroke="#f7c948" strokeWidth="2.5" strokeLinejoin="round" />
        <ellipse cx="32" cy="32" rx="25" ry="8" transform="rotate(-24 32 32)" fill="none" stroke="#27e0ff" strokeWidth="2.2" />
        <path d={ALCAS} fill="none" stroke="#f7c948" strokeWidth="2.8" />
        <path d={TACA} fill="#ffdc6b" />
        <path d="M25 17h4v7c0 5 1 8 3 10-4.5-2-7-6-7-11Z" fill="#fff" opacity=".75" />
        <path d="M9 41q23 6 46-19" fill="none" stroke="#ff4fc3" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    )
  }
  if (tipo === 'continental') {
    return (
      <svg {...svg}>
        <Fundo id={id} cores={['#ffb21e', '#e8481c']} />
        <circle cx="32" cy="32" r="29" fill={cor} />
        <circle cx="32" cy="29" r="16" fill="#0d5c4a" stroke="#fff" strokeWidth="2.5" />
        <path d="M16 29h32M32 13c-10 9-10 23 0 32M32 13c10 9 10 23 0 32M19.5 20q12.5 6 25 0M19.5 38q12.5-6 25 0" fill="none" stroke="#7ff0c8" strokeWidth="1.7" />
        <path d="M11 34c1 12 9 20 20 21M53 34c-1 12-9 20-20 21" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="5 3.5" />
      </svg>
    )
  }

  const cores = CORES[superliga] ?? ['#00c27a', '#064e3b']
  const simbolo = SIMBOLOS[superliga] ?? <circle cx="32" cy="27" r="11" fill="#fff" />
  if (tipo === 'nacional') {
    return (
      <svg {...svg}>
        <Fundo id={id} cores={cores} />
        <circle cx="32" cy="32" r="29" fill={cor} stroke="#ffd25a" strokeWidth="2.5" />
        <path d={ALCAS} fill="none" stroke="#ffd25a" strokeWidth="3" />
        <path d={TACA} fill="#ffd25a" />
        <circle cx="32" cy="24" r="8.5" fill={cores[1]} />
        <g transform="translate(19.2 13.2) scale(.4)">{simbolo}</g>
      </svg>
    )
  }
  const serie = SERIES[nivel]
  return (
    <svg {...svg}>
      <Fundo id={id} cores={cores} />
      <path d="M32 2 57 8v25c0 14-10 23-25 29C17 56 7 47 7 33V8Z" fill={cor} stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      {simbolo}
      {serie && (
        <>
          <circle cx="32" cy="51" r="8.5" fill={serie[1]} stroke="#fff" strokeWidth="1.5" />
          <text x="32" y="55.2" textAnchor="middle" fontSize="12" fontWeight="800" fontFamily="Rajdhani, sans-serif" fill={serie[2]}>{serie[0]}</text>
        </>
      )}
    </svg>
  )
}
