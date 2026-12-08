const cores = {
  V: 'bg-success-950 text-success-300',
  E: 'bg-slate-800 text-slate-300',
  D: 'bg-red-950 text-red-300',
}

// resultados: saída de ultimosResultados(), do mais recente para o mais antigo
export default function UltimosResultados({ resultados }) {
  if (resultados.length === 0) return <span className="text-xs text-slate-500">Sem jogos ainda</span>

  return (
    <span className="flex flex-wrap gap-1">
      {resultados.map((r) => (
        <span key={r.id} className={`rounded px-1.5 py-0.5 text-xs font-semibold tabular-nums ${cores[r.letra]}`}>
          {r.letra} {r.placar}
          {r.wo && ' W.O.'}
        </span>
      ))}
    </span>
  )
}
