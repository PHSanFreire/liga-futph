import { useState } from 'react'

const atributos = [
  ['ritmo', 'Ritmo'],
  ['finalizacao', 'Finalização'],
  ['passe', 'Passe'],
  ['drible', 'Drible'],
  ['defesa', 'Defesa'],
  ['fisico', 'Físico'],
]

function corDaBarra(valor) {
  if (valor >= 80) return 'bg-emerald-400'
  if (valor >= 65) return 'bg-lime-400'
  if (valor >= 50) return 'bg-amber-400'
  return 'bg-red-400'
}

function Barra({ rotulo, valor }) {
  const largura = Math.max(0, Math.min(100, valor ?? 0))
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-20 shrink-0 text-slate-400">{rotulo}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full rounded-full ${corDaBarra(largura)}`} style={{ width: `${largura}%` }} />
      </div>
      <span className="w-7 text-right font-semibold tabular-nums">{valor ?? '—'}</span>
    </div>
  )
}

// detalhes: lista de [rótulo, valor] exibida abaixo do nome
export default function JogadorCard({ jogador, detalhes = [], acao }) {
  const [aberto, setAberto] = useState(false)

  return (
    <li className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        className="flex w-full items-center gap-3 p-3 text-left"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-lg font-bold text-emerald-400">
          {jogador.nota ?? '—'}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{jogador.nome}</span>
          <span className="flex flex-wrap gap-x-3 text-xs text-slate-400">
            <span className="font-semibold text-slate-300">{jogador.posicao}</span>
            {detalhes.map(([rotulo, valor]) => (
              <span key={rotulo}>
                {rotulo}: {valor}
              </span>
            ))}
          </span>
        </span>
        <span aria-hidden="true" className="text-slate-500">{aberto ? '▲' : '▼'}</span>
      </button>

      {aberto && (
        <div className="space-y-2 border-t border-slate-800 p-3">
          {atributos.map(([campo, rotulo]) => (
            <Barra key={campo} rotulo={rotulo} valor={jogador[campo]} />
          ))}
          {acao}
        </div>
      )}
    </li>
  )
}
