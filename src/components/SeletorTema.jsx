import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { definirTema, temaAtual } from '../lib/tema.js'

const opcoes = [
  ['claro', 'Claro', Sun],
  ['escuro', 'Escuro', Moon],
]

export default function SeletorTema({ className = '' }) {
  const [tema, setTema] = useState(temaAtual)

  function escolher(novo) {
    definirTema(novo)
    setTema(novo)
  }

  return (
    <div role="group" aria-label="Tema" className={`flex gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1 ${className}`}>
      {opcoes.map(([chave, rotulo, Icone]) => (
        <button
          key={chave}
          type="button"
          aria-pressed={tema === chave}
          onClick={() => escolher(chave)}
          className={`flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg text-sm font-medium ${
            tema === chave ? 'bg-emerald-400 text-slate-950' : 'text-slate-400'
          }`}
        >
          <Icone aria-hidden="true" className="size-4" />
          {rotulo}
        </button>
      ))}
    </div>
  )
}
