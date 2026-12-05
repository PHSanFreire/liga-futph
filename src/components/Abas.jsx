// opcoes: lista de [chave, rótulo]
export default function Abas({ opcoes, ativa, aoMudar }) {
  return (
    <div className="mb-3 flex gap-1 rounded-xl bg-slate-900 p-1">
      {opcoes.map(([chave, rotulo]) => (
        <button
          key={chave}
          type="button"
          onClick={() => aoMudar(chave)}
          aria-pressed={ativa === chave}
          className={`flex-1 rounded-lg py-2 font-medium whitespace-nowrap ${opcoes.length > 4 ? 'text-xs' : 'text-sm'} ${ativa === chave ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'}`}
        >
          {rotulo}
        </button>
      ))}
    </div>
  )
}
