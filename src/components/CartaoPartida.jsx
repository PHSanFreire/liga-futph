import { useState } from 'react'
import { dataHoraJogo, jogada } from '../lib/partidas.js'
import GolsDaPartida from './GolsDaPartida.jsx'

const situacoes = { cancelada: 'Cancelado', wo: 'W.O.' }

// Partida simulada: o toque abre e fecha os gols
export default function CartaoPartida({ partida: p, nomes, meuClubeId }) {
  const [aberto, setAberto] = useState(false)
  const meu = p.mandante_id === meuClubeId || p.visitante_id === meuClubeId
  const nome = (id) => nomes.get(id)?.nome ?? '—'
  const expansivel = p.status === 'simulada'
  const Resumo = expansivel ? 'button' : 'div'

  return (
    <li className={`rounded-xl border ${meu ? 'border-sky-700 bg-sky-950/60' : 'border-slate-800 bg-slate-900'}`}>
      <Resumo
        {...(expansivel ? { type: 'button', onClick: () => setAberto((a) => !a), 'aria-expanded': aberto } : {})}
        className="block w-full p-3"
      >
        {p.rotulo && <span className="mb-1 block text-center text-[11px] font-semibold text-amber-300">{p.rotulo}</span>}
        <span className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 text-sm">
          <span className="truncate text-right font-medium">{nome(p.mandante_id)}</span>
          <span className="min-w-12 text-center font-bold tabular-nums">
            {jogada(p) ? `${p.gols_mandante ?? '–'} x ${p.gols_visitante ?? '–'}` : 'x'}
          </span>
          <span className="truncate text-left font-medium">{nome(p.visitante_id)}</span>
        </span>
        {jogada(p) && p.vencedor_penaltis_id !== null && (
          <span className="mt-1 block text-center text-xs font-medium break-words text-emerald-400">(pên. {nome(p.vencedor_penaltis_id)})</span>
        )}
        <span className="mt-1 block text-center text-xs text-slate-500">
          {dataHoraJogo(p.agendada_para)}
          {situacoes[p.status] && <span className="font-semibold text-amber-300"> · {situacoes[p.status]}</span>}
          {expansivel && <span aria-hidden="true"> {aberto ? '▲' : '▼'}</span>}
        </span>
      </Resumo>
      {expansivel && aberto && (
        <div className="border-t border-slate-800 p-3">
          <GolsDaPartida partida={p} />
        </div>
      )}
    </li>
  )
}
