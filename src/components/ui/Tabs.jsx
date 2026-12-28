import { mostrarNaBarra } from '../../lib/rolagem.js'
// opcoes: lista de [chave, rótulo]. Pílulas que rolam para o lado quando não cabem; a ativa brilha.
export default function Tabs({ opcoes, ativa, aoMudar, className = 'mb-3' }) {
  return (
    <div role="group" className={`flex gap-1.5 relative overflow-x-auto pb-1 [scrollbar-width:none] ${className}`}>
      {opcoes.map(([chave, rotulo]) => (
        <button
          key={chave}
          type="button"
          onClick={() => aoMudar(chave)}
          aria-pressed={ativa === chave}
          // Traz a aba ativa para a área visível numa tela estreita
          ref={ativa === chave ? mostrarNaBarra : null}
          className={`font-display min-h-10 shrink-0 rounded-full border px-4 text-sm font-semibold tracking-wide whitespace-nowrap uppercase transition-[box-shadow,background-color,color] duration-200 ${
            ativa === chave
              ? 'border-emerald-400 bg-emerald-400 text-slate-950 shadow-glow'
              : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-emerald-400/60 hover:text-slate-100'
          }`}
        >
          {rotulo}
        </button>
      ))}
    </div>
  )
}
