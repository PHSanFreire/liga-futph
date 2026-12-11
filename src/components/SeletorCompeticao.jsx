import SeletorSuperliga from './SeletorSuperliga.jsx'

// Dois seletores: a superliga e a série dela
export default function SeletorCompeticao({ superligas, divisoes, competicao }) {
  const { superligaId, nivel, escolherSuperliga, escolherSerie } = competicao

  return (
    <div className="mb-3 space-y-2">
      <SeletorSuperliga superligas={superligas} ativa={superligaId} aoEscolher={escolherSuperliga} />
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
