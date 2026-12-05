// 1 -> "A", 2 -> "B"...
const letra = (grupo) => String.fromCharCode(64 + grupo)

function Chips({ rotulo, opcoes, ativa, aoEscolher }) {
  return (
    <div role="group" aria-label={rotulo} className="flex gap-1.5 overflow-x-auto pb-1">
      {opcoes.map(([valor, texto]) => (
        <button
          key={valor}
          type="button"
          aria-pressed={ativa === valor}
          // Traz o chip ativo para a área visível (ex.: Divisão 5 numa tela estreita)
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

export default function SeletorCompeticao({ divisoes, competicao }) {
  const { divisao, nivel, grupo, escolherDivisao, escolherGrupo } = competicao

  return (
    <div className="mb-3 space-y-1">
      <Chips rotulo="Divisão" opcoes={divisoes.map((d) => [d.nivel, d.nome])} ativa={nivel} aoEscolher={escolherDivisao} />
      {divisao.grupos > 1 && (
        <Chips
          rotulo="Grupo"
          opcoes={Array.from({ length: divisao.grupos }, (_, i) => [i + 1, `Grupo ${letra(i + 1)}`])}
          ativa={grupo}
          aoEscolher={escolherGrupo}
        />
      )}
    </div>
  )
}
