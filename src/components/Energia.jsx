// Energia do jogador (0 a 100): verde descansado, amarelo cansando, vermelho precisa poupar
const cor = (v) => (v >= 85 ? 'bg-emerald-400' : v >= 70 ? 'bg-amber-400' : 'bg-red-500')

export default function Energia({ valor, className = '' }) {
  if (valor == null) return null
  return (
    <span className={`inline-flex items-center gap-1 ${className}`} title={`Energia ${valor} de 100`}>
      <span className="sr-only">Energia</span>
      <span aria-hidden="true" className="h-1.5 w-8 overflow-hidden rounded-full bg-slate-700">
        <span className={`block h-full rounded-full ${cor(valor)}`} style={{ width: `${valor}%` }} />
      </span>
      <span className="tabular-nums">{valor}%</span>
    </span>
  )
}
