import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { data, moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraJogador } from './Bandeira.jsx'
import Escudo from './Escudo.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import PosBadge from './PosBadge.jsx'

const tipos = {
  contratou: ['Contratou', 'bg-success-950 text-success-300'],
  vendeu: ['Vendeu', 'bg-red-950 text-red-300'],
  pegou: ['Pegou emprestado', 'bg-sky-950 text-sky-300'],
  emprestou: ['Emprestou', 'bg-amber-950 text-amber-300'],
}

const tipoDo = (m, chegou) => (m.emprestimo ? (chegou ? 'pegou' : 'emprestou') : chegou ? 'contratou' : 'vendeu')

function Clube({ id, nomes }) {
  return (
    <Link to={`/clubes/${id}`} className="inline-flex min-w-0 items-center gap-1 hover:underline">
      <Escudo id={id} className="size-4" />
      <span className="truncate">{nomes.get(id) ?? '—'}</span>
    </Link>
  )
}

// Quem chegou e quem saiu dos clubes com dono (RPC movimentos_dos_donos).
// clubeId: só um clube, com o resumo do dinheiro; sem ele, todos, e donos (Map id -> nome do dono) diz de quem é cada negócio
export default function MovimentosDosDonos({ clubeId = null, nomes, donos }) {
  const buscar = useCallback(() => supabase.rpc('movimentos_dos_donos', { p_clube: clubeId }), [clubeId])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)
  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  if (dados.length === 0) return <Vazio>Nenhuma movimentação desde que o dono chegou.</Vazio>

  // Entre dois donos, a lista geral mostra o lado de quem recebeu o jogador
  const linhas = dados.map((m) => {
    const chegou = clubeId ? m.para === clubeId : donos.has(m.para)
    return { ...m, chegou, dele: chegou ? m.para : m.de, outro: chegou ? m.de : m.para }
  })
  const soma = (chegou) => linhas.filter((m) => m.chegou === chegou).reduce((s, m) => s + Number(m.valor ?? 0), 0)

  return (
    <>
      {clubeId && (
        <div className="mb-3 grid grid-cols-2 gap-2 text-center">
          {[
            ['Gastou', soma(true), linhas.filter((m) => m.chegou).length, 'chegaram'],
            ['Arrecadou', soma(false), linhas.filter((m) => !m.chegou).length, 'saíram'],
          ].map(([rotulo, valor, n, texto]) => (
            <div key={rotulo} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
              <p className="text-xs text-slate-400">{rotulo}</p>
              <p className="font-display text-lg font-bold tabular-nums">{moeda(valor)}</p>
              <p className="text-xs text-slate-500">{n} {n === 1 ? texto.replace('aram', 'ou').replace('íram', 'iu') : texto}</p>
            </div>
          ))}
        </div>
      )}
      <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
        {linhas.map((m) => {
          const [rotulo, cor] = tipos[tipoDo(m, m.chegou)]
          return (
            <li key={m.chave} className="p-3">
              {!clubeId && (
                <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                  <Escudo id={m.dele} className="size-4" />
                  <span className="min-w-0 truncate">{donos.get(m.dele)} · {nomes.get(m.dele)}</span>
                </p>
              )}
              <p className="flex items-center gap-2">
                <span className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold ${cor}`}>{rotulo}</span>
                <Link to={`/jogadores?jogador=${m.jogador_id}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:underline">
                  <BandeiraJogador id={m.jogador_id} className="mr-1.5" />
                  {m.jogador}
                </Link>
                <PosBadge pos={m.posicao} />
                <b className="shrink-0 text-sm tabular-nums">{m.nota}</b>
              </p>
              <p className="mt-1 flex items-center justify-between gap-3 text-xs text-slate-400">
                <span className="flex min-w-0 items-center gap-1">
                  {m.outro ? <>{m.chegou ? 'de' : 'para'} <Clube id={m.outro} nomes={nomes} /></> : 'estava sem clube'}
                </span>
                <span className="shrink-0 tabular-nums">
                  {Number(m.valor) > 0 ? `${m.emprestimo ? 'taxa ' : ''}${moeda(m.valor)}` : 'sem custo'} · {data(m.dia)}
                </span>
              </p>
            </li>
          )
        })}
      </ul>
    </>
  )
}
