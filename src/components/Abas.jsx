// opcoes: lista de [chave, rótulo]. Com muitas abas, a barra rola para o lado.
export default function Abas({ opcoes, ativa, aoMudar }) {
  return (
    <div className="mb-3 flex gap-1 overflow-x-auto rounded-xl bg-slate-900 p-1 [scrollbar-width:none]">
      {opcoes.map(([chave, rotulo]) => (
        <button
          key={chave}
          type="button"
          onClick={() => aoMudar(chave)}
          aria-pressed={ativa === chave}
          // Traz a aba ativa para a área visível numa tela estreita
          ref={ativa === chave ? (el) => el?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) : null}
          className={`flex-1 shrink-0 rounded-lg px-2 py-2 font-medium whitespace-nowrap ${opcoes.length > 4 ? 'text-xs' : 'text-sm'} ${ativa === chave ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'}`}
        >
          {rotulo}
        </button>
      ))}
    </div>
  )
}
