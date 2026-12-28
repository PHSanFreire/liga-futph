// Ano da temporada, com setas para a seguinte (▲) e a anterior (▼). Sem outra temporada, a seta fica apagada.
export default function CaixaAno({ temporadas, temporada, aoEscolher }) {
  const lista = [...temporadas].sort((a, b) => a.id - b.id)
  const atual = lista.findIndex((t) => t.id === temporada.id)
  const ano = (t) => t.inicio?.slice(0, 4) ?? t.nome

  const seta = (passo, desenho, texto) => {
    const destino = lista[atual + passo]
    return (
      <button
        type="button"
        disabled={!destino}
        onClick={() => aoEscolher(destino.id)}
        aria-label={destino ? `${texto}: ${ano(destino)}` : `Não há ${texto.toLowerCase()}`}
        className="flex h-9 w-8 items-center justify-center text-emerald-400 enabled:hover:brightness-125 disabled:text-slate-500 disabled:opacity-50"
      >
        <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3"><path d={desenho} fill="currentColor" /></svg>
      </button>
    )
  }

  return (
    <div role="group" aria-label="Temporada" className="flex items-center rounded-full border border-slate-700 bg-slate-900 shadow">
      {seta(-1, 'M1 3h10L6 10Z', 'Temporada anterior')}
      <span aria-live="polite" className="font-display min-w-9 text-center text-base font-bold tabular-nums">{ano(temporada)}</span>
      {seta(1, 'M1 9h10L6 2Z', 'Próxima temporada')}
    </div>
  )
}
