function Chips({ rotulo, opcoes, ativa, aoEscolher }) {
  return (
    <div role="group" aria-label={rotulo} className="flex gap-1.5 overflow-x-auto pb-1">
      {opcoes.map(([valor, texto]) => (
        <button
          key={valor}
          type="button"
          aria-pressed={ativa === valor}
          // Traz o chip ativo para a área visível numa tela estreita
          ref={ativa === valor ? (el) => el?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) : null}
          onClick={() => aoEscolher(valor)}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
            ativa === valor ? 'border-emerald-500 bg-emerald-500 text-slate-950' : 'border-slate-700 bg-slate-900 text-slate-400'
          }`}
        >
          {texto}
        </button>
      ))}
    </div>
  )
}

// ligas: [{ nivel, grupo, nome }]; copas: da temporada escolhida (vazio = só ligas)
export default function SeletorCompeticao({ ligas, copas, competicao }) {
  const { nivel, grupo, copa, escolherLiga, escolherCopa } = competicao

  return (
    <div className="mb-3 space-y-1">
      <Chips
        rotulo="Liga"
        opcoes={ligas.map((l) => [`${l.nivel}-${l.grupo}`, l.nome])}
        ativa={copa ? null : `${nivel}-${grupo}`}
        aoEscolher={(chave) => escolherLiga(...chave.split('-').map(Number))}
      />
      {copas.length > 0 && (
        <Chips rotulo="Copa" opcoes={copas.map((c) => [c.codigo, c.nome])} ativa={copa?.codigo ?? null} aoEscolher={escolherCopa} />
      )}
    </div>
  )
}
