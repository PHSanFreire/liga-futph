import { BandeiraClube, BandeiraJogador } from './Bandeira.jsx'
import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { useNomesLigas } from '../hooks/useNomesLigas.js'
import { exigir } from '../lib/dados.js'
import { textoGravidade } from '../lib/disponibilidade.js'
import { buscarEmBlocos } from '../lib/partidas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { SeloFora } from './Disponibilidade.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'

const IDS_POR_CONSULTA = 200 // para o endereço da consulta não ficar grande demais
const seletor = 'min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base'

// Todos os indisponíveis, com o clube do contrato ativo
async function buscarDesfalques() {
  const indisponiveis = await buscarEmBlocos(
    () => supabase.from('indisponibilidades').select('jogador_id, motivo, jogos_restantes, gravidade').order('jogador_id'),
    (i) => i.jogador_id,
  )
  const ids = indisponiveis.map((i) => i.jogador_id)
  const lotes = []
  for (let i = 0; i < ids.length; i += IDS_POR_CONSULTA) lotes.push(ids.slice(i, i + IDS_POR_CONSULTA))

  const contratos = (
    await Promise.all(
      lotes.map((lote) =>
        supabase.from('contratos').select('jogador_id, clube_id, jogadores(nome, posicao, nota)').eq('status', 'ativo').in('jogador_id', lote).then(exigir),
      ),
    )
  ).flat()
  const porJogador = new Map(contratos.map((c) => [c.jogador_id, c]))

  return indisponiveis
    .filter((i) => porJogador.has(i.jogador_id))
    .map((i) => ({ ...i, clubeId: porJogador.get(i.jogador_id).clube_id, ...porJogador.get(i.jogador_id).jogadores }))
    .sort((a, b) => a.jogos_restantes - b.jogos_restantes || b.nota - a.nota || a.nome.localeCompare(b.nome))
}

// clubes: Map id -> { nome, nivel, grupo }; versao: muda quando a Liga se atualiza
export default function Desfalques({ clubes, versao, meuClubeId }) {
  const buscar = useCallback(async () => ({ data: await buscarDesfalques(), versao }), [versao])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })
  const { ligas, nomeLiga } = useNomesLigas()
  const [liga, setLiga] = useState('')
  const [clube, setClube] = useState('')

  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />

  const daLiga = (clubeId) => !liga || `${clubes.get(clubeId)?.nivel}-${clubes.get(clubeId)?.grupo}` === liga
  const lista = dados.filter((d) => daLiga(d.clubeId) && (!clube || d.clubeId === Number(clube)))
  const opcoesDeClube = [...clubes.values()].filter((c) => daLiga(c.id)).sort((a, b) => a.nome.localeCompare(b.nome))
  const lesionados = lista.filter((d) => d.motivo === 'lesao').length

  return (
    <>
      <div className="mb-3 grid grid-cols-2 gap-2">
        <select
          value={liga}
          onChange={(e) => {
            setLiga(e.target.value)
            setClube('')
          }}
          aria-label="Filtrar por liga"
          className={seletor}
        >
          <option value="">Todas as ligas</option>
          {ligas.map((l) => (
            <option key={`${l.nivel}-${l.grupo}`} value={`${l.nivel}-${l.grupo}`}>{l.nome}</option>
          ))}
        </select>
        <select value={clube} onChange={(e) => setClube(e.target.value)} aria-label="Filtrar por clube" className={seletor}>
          <option value="">Todos os clubes</option>
          {opcoesDeClube.map((c) => (
            <option key={c.id} value={c.id}>{c.nome}</option>
          ))}
        </select>
      </div>

      <p className="mb-2 text-xs text-slate-500">
        {lesionados} {lesionados === 1 ? 'lesionado' : 'lesionados'} · {lista.length - lesionados}{' '}
        {lista.length - lesionados === 1 ? 'suspenso' : 'suspensos'} · quem volta primeiro no topo
      </p>

      {lista.length === 0 ? (
        <Vazio>Nenhum desfalque com esse filtro.</Vazio>
      ) : (
        <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
          {lista.map((d) => (
            <li key={d.jogador_id}>
              <Link to={`/clubes/${d.clubeId}`} className={`flex items-center justify-between gap-3 p-3 ${d.clubeId === meuClubeId ? 'bg-sky-950/60' : ''}`}>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    <BandeiraJogador id={d.jogador_id} className="mr-1.5" />
                    {d.nome}
                  </span>
                  <span className="block truncate text-xs text-slate-400">
                    {d.posicao} · {d.nota} · <BandeiraClube id={d.clubeId} className="mx-0.5" /> {clubes.get(d.clubeId)?.nome ?? '—'}
                  </span>
                  <span className="block truncate text-xs text-slate-500">
                    {nomeLiga(clubes.get(d.clubeId)?.nivel, clubes.get(d.clubeId)?.grupo)} · {textoGravidade(d)}
                  </span>
                </span>
                <span className="shrink-0">
                  <SeloFora indisponivel={d} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
