import { useCallback, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraClube, BandeiraJogador } from './Bandeira.jsx'
import { Carregando, Erro } from './Estado.jsx'
import NotaDoJogo from './NotaDoJogo.jsx'
import PosBadge from './PosBadge.jsx'

function Jogador({ j, trocadoPor }) {
  return (
    <li className="text-xs">
      <span className="flex min-w-0 items-center gap-1.5">
        <PosBadge pos={j.posicao} />
        <BandeiraJogador id={j.jogador_id} />
        <span className="min-w-0 truncate">{j.nome}</span>
        {j.gols > 0 && <span className="shrink-0" aria-label={`${j.gols} gol(s)`}>{'⚽'.repeat(Math.min(j.gols, 5))}</span>}
        {j.assistencias > 0 && <span className="shrink-0" aria-label={`${j.assistencias} assistência(s)`}>{'🅰'.repeat(Math.min(j.assistencias, 5))}</span>}
        <NotaDoJogo nota={j.nota} className="ml-auto" />
      </span>
      {trocadoPor && (
        <span className="mt-0.5 flex min-w-0 items-center gap-1.5 pl-3 text-slate-400">
          <span className="shrink-0 font-semibold text-emerald-400">↪ {trocadoPor.entrou}&#39;</span>
          <PosBadge pos={trocadoPor.posicao} />
          <BandeiraJogador id={trocadoPor.jogador_id} />
          <span className="min-w-0 truncate">{trocadoPor.nome}</span>
          {trocadoPor.gols > 0 && <span className="shrink-0">{'⚽'.repeat(Math.min(trocadoPor.gols, 5))}</span>}
          {trocadoPor.assistencias > 0 && <span className="shrink-0">{'🅰'.repeat(Math.min(trocadoPor.assistencias, 5))}</span>}
          <NotaDoJogo nota={trocadoPor.nota} className="ml-auto" />
        </span>
      )}
    </li>
  )
}

function Time({ clubeId, linhas }) {
  const titulares = linhas.filter((l) => l.entrou === 0)
  const quemEntrou = new Map(linhas.filter((l) => l.entrou > 0).map((l) => [l.substituiu, l]))
  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-xs font-semibold text-slate-400">
        <BandeiraClube id={clubeId} className="mr-1.5" />
        {quemEntrou.size} {quemEntrou.size === 1 ? 'troca' : 'trocas'}
      </p>
      <ul className="space-y-1.5">
        {titulares.map((j) => (
          <Jogador key={j.jogador_id} j={j} trocadoPor={quemEntrou.get(j.jogador_id)} />
        ))}
      </ul>
    </div>
  )
}

function Lista({ partida }) {
  const buscar = useCallback(() => supabase.rpc('partida_atuacoes', { p_partida: partida.id }), [partida.id])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)
  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  if (!dados.length) return <p className="text-center text-xs text-slate-500">Escalações deste jogo não disponíveis.</p>
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {[partida.mandante_id, partida.visitante_id].map((id) => (
        <Time key={id} clubeId={id} linhas={dados.filter((l) => l.clube_id === id)} />
      ))}
    </div>
  )
}

// Quem jogou e quem entrou no lugar de quem (RPC partida_atuacoes). Só carrega quando o usuário abre.
export default function AtuacoesDaPartida({ partida }) {
  const [aberto, setAberto] = useState(false)
  return (
    <div className="mt-3 border-t border-slate-800 pt-1">
      <button type="button" onClick={() => setAberto((a) => !a)} aria-expanded={aberto} className="min-h-11 w-full text-center text-xs font-semibold text-emerald-400">
        Escalações, notas e trocas {aberto ? '▲' : '▼'}
      </button>
      {aberto && <Lista partida={partida} />}
    </div>
  )
}
