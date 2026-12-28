import { mostrarNaBarra } from '../lib/rolagem.js'
import { nomeCurto } from '../lib/superligas.js'

// Chips das superligas, que rolam para o lado numa tela estreita.
// comTodas: põe o chip "Todas" na frente (ativa e aoEscolher usam null para ele)
export default function SeletorSuperliga({ superligas, ativa, aoEscolher, comTodas = false, className = '' }) {
  const opcoes = [...(comTodas ? [[null, 'Todas']] : []), ...superligas.map((s) => [s.id, nomeCurto(s)])]

  return (
    <div role="group" aria-label="Superliga" className={`flex gap-1.5 relative overflow-x-auto pb-1 ${className}`}>
      {opcoes.map(([id, rotulo]) => (
        <button
          key={id ?? 'todas'}
          type="button"
          aria-pressed={ativa === id}
          // Traz o chip ativo para a área visível
          ref={ativa === id ? mostrarNaBarra : null}
          onClick={() => aoEscolher(id)}
          className={`min-h-9 shrink-0 rounded-full border px-3 text-xs font-medium whitespace-nowrap ${
            ativa === id ? 'border-emerald-500 bg-emerald-500 text-slate-950' : 'border-slate-700 bg-slate-900 text-slate-400'
          }`}
        >
          {rotulo}
        </button>
      ))}
    </div>
  )
}
