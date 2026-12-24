import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { data } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraClube } from './Bandeira.jsx'
import Energia from './Energia.jsx'
import NotaDoJogo from './NotaDoJogo.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

function Numero({ rotulo, children }) {
  return (
    <span className="min-w-0 text-center">
      <span className="font-display block text-xl font-bold tabular-nums">{children}</span>
      <span className="block text-[11px] text-slate-500">{rotulo}</span>
    </span>
  )
}

// Jogos, minutos e energia do jogador na temporada, com os últimos 5 jogos (RPC jogador_participacao).
// Se a leitura falhar, a ficha continua sem este bloco.
export default function ParticipacaoJogador({ jogadorId }) {
  const buscar = useCallback(() => supabase.rpc('jogador_participacao', { p_jogador: jogadorId }), [jogadorId])
  const { dados } = useConsulta(buscar)
  if (!dados) return null

  return (
    <>
      <SectionTitle>Na temporada</SectionTitle>
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
        <div className="grid grid-cols-4 gap-2">
          <Numero rotulo="jogos">{dados.jogos}</Numero>
          <Numero rotulo="titular">{dados.titular}</Numero>
          <Numero rotulo="minutos">{Number(dados.minutos).toLocaleString('pt-BR')}</Numero>
          <span className="flex flex-col items-center justify-center gap-1 text-[11px] text-slate-500">
            <Energia valor={dados.energia} className="text-sm font-semibold text-slate-200" />
            energia
          </span>
        </div>
        {dados.ultimos.length > 0 ? (
          <ul className="mt-3 space-y-2 border-t border-slate-800 pt-3 text-xs">
            {dados.ultimos.map((u) => (
              <li key={u.partida_id} className="flex items-center gap-2">
                <span className="w-16 shrink-0 text-slate-500">{data(u.data)}</span>
                <span className="flex min-w-0 flex-1 items-center gap-1.5">
                  <BandeiraClube id={u.adversario_id} />
                  <Link to={`/clubes/${u.adversario_id}`} className="truncate">{u.adversario}</Link>
                  <span className={`shrink-0 font-semibold tabular-nums ${u.gols_pro > u.gols_contra ? 'text-success-400' : u.gols_pro < u.gols_contra ? 'text-red-300' : 'text-slate-300'}`}>
                    {u.gols_pro} x {u.gols_contra}
                  </span>
                </span>
                <span className="shrink-0 text-right text-slate-400">
                  {'⚽'.repeat(Math.min(u.gols, 5))}{'🅰'.repeat(Math.min(u.assistencias, 5))}{' '}
                  {u.entrou > 0 ? `entrou aos ${u.entrou}'` : u.saiu < 90 ? `saiu aos ${u.saiu}'` : '90 min'}
                </span>
                <NotaDoJogo nota={u.nota} className="w-7 text-right" />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 border-t border-slate-800 pt-3 text-xs text-slate-500">Ainda não jogou nesta temporada.</p>
        )}
      </div>
    </>
  )
}
