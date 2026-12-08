// >=85 dourado · 80-84 verde neon · 70-79 ciano · 60-69 cinza claro · <60 cinza
function estiloDaNota(nota) {
  const n = Number(nota)
  if (!Number.isFinite(n)) return 'bg-slate-800 text-slate-500'
  if (n >= 85) return 'bg-amber-400/15 text-ouro ring-1 ring-amber-400/50'
  if (n >= 80) return 'bg-success-400/15 text-success-400 ring-1 ring-success-400/50'
  if (n >= 70) return 'bg-cyan-400/15 text-cyan-300 ring-1 ring-cyan-400/40'
  if (n >= 60) return 'bg-slate-300/10 text-slate-200 ring-1 ring-slate-300/25'
  return 'bg-slate-800 text-slate-400'
}

export default function NotaBadge({ nota, className = 'size-11 text-xl' }) {
  return (
    <span className={`font-display inline-flex shrink-0 items-center justify-center rounded-lg font-bold tabular-nums ${estiloDaNota(nota)} ${className}`}>
      {nota ?? '—'}
    </span>
  )
}
