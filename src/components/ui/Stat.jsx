// Rótulo pequeno em cima, número grande embaixo
export default function Stat({ rotulo, valor, destaque = false, className = '' }) {
  return (
    <div className={className}>
      <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">{rotulo}</p>
      <p className={`font-display text-2xl leading-tight font-bold tabular-nums ${destaque ? 'text-emerald-400' : 'text-slate-100'}`}>{valor}</p>
    </div>
  )
}
