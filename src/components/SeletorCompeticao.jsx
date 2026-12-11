// Dois seletores: a superliga (chips que rolam para o lado) e a série dela
export default function SeletorCompeticao({ superligas, divisoes, competicao }) {
  const { superligaId, nivel, escolherSuperliga, escolherSerie } = competicao

  return (
    <div className="mb-3 space-y-2">
      <div role="group" aria-label="Superliga" className="flex gap-1.5 overflow-x-auto pb-1">
        {superligas.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={superligaId === s.id}
            // Traz o chip ativo para a área visível numa tela estreita
            ref={superligaId === s.id ? (el) => el?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) : null}
            onClick={() => escolherSuperliga(s.id)}
            className={`min-h-9 shrink-0 rounded-full border px-3 text-xs font-medium whitespace-nowrap ${
              superligaId === s.id ? 'border-emerald-500 bg-emerald-500 text-slate-950' : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            {s.nome.replace(/^Liga /, '')}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Série" className="grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1">
        {divisoes.map((d) => (
          <button
            key={d.nivel}
            type="button"
            aria-pressed={nivel === d.nivel}
            onClick={() => escolherSerie(d.nivel)}
            className={`font-display min-h-9 rounded-lg text-sm font-semibold tracking-wide uppercase ${
              nivel === d.nivel ? 'bg-slate-700 text-emerald-300' : 'text-slate-400'
            }`}
          >
            {d.nome}
          </button>
        ))}
      </div>
    </div>
  )
}
