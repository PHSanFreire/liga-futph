import { ArrowDown, ArrowUp, Minus } from 'lucide-react'
import { moeda, variacaoPct } from '../lib/formato.js'

// Seta e variação do dia: verde sobe, vermelho desce
export function Variacao({ pct, className = '' }) {
  const n = Number(pct ?? 0)
  const Seta = n > 0 ? ArrowUp : n < 0 ? ArrowDown : Minus
  const cor = n > 0 ? 'text-emerald-400' : n < 0 ? 'text-red-400' : 'text-slate-400'
  return (
    <span className={`inline-flex items-center gap-0.5 text-sm font-semibold tabular-nums ${cor} ${className}`}>
      <Seta aria-hidden="true" className="size-4" />
      {variacaoPct(n)}
      <span className="sr-only"> no dia</span>
    </span>
  )
}

export function Cotacao({ valor, pct }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <span className="font-display text-2xl font-bold tabular-nums">{moeda(valor)}</span>
      <Variacao pct={pct} />
    </div>
  )
}
