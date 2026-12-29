import { useState } from 'react'
import { dataHoraJogo, jogada, textoPenaltis } from '../lib/partidas.js'
import GolsDaPartida from './GolsDaPartida.jsx'
import HoraReal from './HoraReal.jsx'
import Escudo from './Escudo.jsx'
import Odds from './Odds.jsx'
import SeloDuelo from './SeloDuelo.jsx'
import SiglaSuperliga from './SiglaSuperliga.jsx'

const resultados = {
  V: ['Vitória', 'bg-success-950 text-success-300'],
  E: ['Empate', 'bg-slate-800 text-slate-300'],
  D: ['Derrota', 'bg-red-950 text-red-300'],
}
const situacoes = { cancelada: 'Cancelado', wo: 'W.O.' }

// Partida simulada: o toque abre e fecha os gols
// resultadoDe: id do clube cujo resultado (vitória, empate, derrota) aparece no cartão, opcional
export default function CartaoPartida({ partida: p, nomes, meuClubeId, resultadoDe }) {
  const [aberto, setAberto] = useState(false)
  const meu = p.mandante_id === meuClubeId || p.visitante_id === meuClubeId
  const nome = (id) => nomes.get(id)?.nome ?? '—'
  const saldo = resultadoDe && jogada(p) ? (p.mandante_id === resultadoDe ? 1 : -1) * (p.gols_mandante - p.gols_visitante) : null
  const [nomeDoResultado, corDoResultado] = saldo == null ? [] : resultados[saldo > 0 ? 'V' : saldo < 0 ? 'D' : 'E']
  const expansivel = p.status === 'simulada'
  const Resumo = expansivel ? 'button' : 'div'
  // Só nos jogos de copa os clubes podem ser de superligas diferentes
  const sigla = (id) => p.copa_id && <SiglaSuperliga id={id} />

  return (
    <li className={`rounded-xl border ${meu ? 'border-sky-700 bg-sky-950/60' : 'border-slate-800 bg-slate-900'}`}>
      <Resumo
        {...(expansivel ? { type: 'button', onClick: () => setAberto((a) => !a), 'aria-expanded': aberto } : {})}
        className="block w-full p-3"
      >
        <SeloDuelo a={p.mandante_id} b={p.visitante_id} className="mb-1.5" />
        {p.rotulo && <span className="mb-1 block text-center text-[11px] font-semibold text-amber-300">{p.rotulo}</span>}
        <span className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 text-sm">
          <span className="flex min-w-0 items-center justify-end gap-1 font-medium">
            {sigla(p.mandante_id)}
            <span className="truncate">{nome(p.mandante_id)}</span>
            <Escudo id={p.mandante_id} />
          </span>
          <span className="min-w-12 text-center font-bold tabular-nums">
            {jogada(p) ? `${p.gols_mandante ?? '–'} x ${p.gols_visitante ?? '–'}` : 'x'}
          </span>
          <span className="flex min-w-0 items-center gap-1 font-medium">
            <Escudo id={p.visitante_id} />
            <span className="truncate">{nome(p.visitante_id)}</span>
            {sigla(p.visitante_id)}
          </span>
        </span>
        {jogada(p) && p.vencedor_penaltis_id !== null && (
          <span className="mt-1 block text-center text-xs font-medium break-words text-success-400">{nome(p.vencedor_penaltis_id)} venceu {p.penaltis_vencedor == null ? '' : 'por '}{textoPenaltis(p)}</span>
        )}
        <span className="mt-1 block text-center text-xs text-slate-500">
          {nomeDoResultado && <span className={`mr-1.5 rounded px-1.5 py-0.5 font-semibold ${corDoResultado}`}>{nomeDoResultado}</span>}
          {dataHoraJogo(p.agendada_para)}
          {p.publico != null && <span className="whitespace-nowrap"> · {Number(p.publico).toLocaleString('pt-BR')} pessoas</span>}
          {situacoes[p.status] && <span className="font-semibold text-amber-300"> · {situacoes[p.status]}</span>}
          {expansivel && <span aria-hidden="true"> {aberto ? '▲' : '▼'}</span>}
        </span>
        {p.status === 'agendada' && <HoraReal dia={p.data_jogo} hora={p.agendada_para} className="mt-0.5 block text-center" />}
        {p.status === 'agendada' && <Odds id={p.id} className="block text-center" />}
      </Resumo>
      {expansivel && aberto && (
        <div className="border-t border-slate-800 p-3">
          <GolsDaPartida partida={p} />
        </div>
      )}
    </li>
  )
}
