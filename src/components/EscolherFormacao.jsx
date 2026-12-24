import { Check } from 'lucide-react'
import { posicionarTitulares } from '../lib/formacoes.js'
import { corPosicao } from '../lib/posicao.js'
import FolhaInferior from './FolhaInferior.jsx'

// Campo em miniatura: um ponto por jogador, na cor do setor
function MiniCampo({ modelo }) {
  const linha = { stroke: 'rgba(255,255,255,0.3)', strokeWidth: 1, fill: 'none' }
  const pontos = posicionarTitulares(modelo.formacao, modelo.slots.map((posicao_slot, i) => ({ slot: i + 1, posicao_slot })))
  return (
    <svg viewBox="0 0 100 110" className="w-full rounded-md bg-[#0d3b26]" aria-hidden="true">
      <rect x="4" y="4" width="92" height="102" {...linha} />
      <line x1="4" y1="55" x2="96" y2="55" {...linha} />
      <circle cx="50" cy="55" r="11" {...linha} />
      <rect x="30" y="4" width="40" height="13" {...linha} />
      <rect x="30" y="93" width="40" height="13" {...linha} />
      {pontos.map((p) => (
        <circle key={p.slot} cx={p.x} cy={p.y * 1.1} r="5.5" fill={corPosicao(p.posicao_slot).borda} />
      ))}
    </svg>
  )
}

// Escolha da formação do dono. modelos: formacoes_modelo; o rótulo vem como "4-3-3 · com volante"
export default function EscolherFormacao({ modelos, modeloId, aoEscolher, aoFechar }) {
  // Variações da mesma formação lado a lado
  const primeira = (m) => modelos.findIndex((o) => o.formacao === m.formacao)
  const emOrdem = [...modelos].sort((a, b) => primeira(a) - primeira(b) || a.id - b.id)

  return (
    <FolhaInferior titulo="Formação" aoFechar={aoFechar}>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {emOrdem.map((m) => {
          const atual = m.id === modeloId
          const detalhe = m.rotulo?.split(' · ')[1]
          return (
            <li key={m.id}>
              <button
                type="button"
                aria-pressed={atual}
                onClick={() => aoEscolher(m.id)}
                className={`relative flex h-full w-full flex-col items-center rounded-xl border p-1.5 text-center ${atual ? 'border-emerald-400 bg-emerald-950' : 'border-slate-800 bg-slate-900 hover:border-emerald-400/50'}`}
              >
                <MiniCampo modelo={m} />
                <span className={`font-display mt-1 text-base leading-tight font-bold ${atual ? 'text-emerald-400' : 'text-slate-100'}`}>{m.formacao}</span>
                {detalhe && <span className="text-[11px] leading-tight text-slate-400">{detalhe}</span>}
                {atual && (
                  <span className="absolute top-2.5 right-2.5 rounded-full bg-emerald-500 p-0.5 text-slate-950">
                    <Check aria-hidden="true" className="size-3" strokeWidth={3} />
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </FolhaInferior>
  )
}
