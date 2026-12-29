import { BandeiraClube, BandeiraJogador } from './Bandeira.jsx'
import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSuperligas } from '../hooks/useSuperligas.js'
import { exigir } from '../lib/dados.js'
import { useLiga } from '../contexts/liga.js'
import { diasFora, textoGravidade } from '../lib/disponibilidade.js'
import { data } from '../lib/formato.js'
import { buscarEmBlocos } from '../lib/partidas.js'
import { nomeCurto, nomeDaSerie } from '../lib/superligas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { SeloFora } from './Disponibilidade.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import PosBadge from './PosBadge.jsx'

const IDS_POR_CONSULTA = 200 // para o endereço da consulta não ficar grande demais
const seletor = 'min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base'

// Todos os indisponíveis, com o clube do contrato ativo
async function buscarDesfalques() {
  const indisponiveis = await buscarEmBlocos(
    () => supabase.from('indisponibilidades').select('jogador_id, motivo, jogos_restantes, gravidade, detalhe, volta_em, sacrificio').order('jogador_id'),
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
}

// clubes: Map id -> { nome, superliga_id, nivel }; versao: muda quando a Liga se atualiza
// soClubes: Set de ids; mostra só eles, sem os filtros (painel ao lado da roda)
export default function Desfalques({ clubes, versao, meuClubeId, soClubes }) {
  const buscar = useCallback(async () => ({ data: await buscarDesfalques(), versao }), [versao])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })
  const { superligas, textoDoClube } = useSuperligas()
  const { hoje } = useLiga()
  const [superliga, setSuperliga] = useState('')
  const [serie, setSerie] = useState('')
  const [clube, setClube] = useState('')

  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />

  const noFiltro = (clubeId) => {
    if (soClubes) return soClubes.has(clubeId)
    const c = clubes.get(clubeId)
    return (!superliga || c?.superliga_id === Number(superliga)) && (!serie || c?.nivel === Number(serie))
  }
  const lista = dados
    .filter((d) => noFiltro(d.clubeId) && (!clube || d.clubeId === Number(clube)))
    .sort((a, b) => diasFora(a, hoje) - diasFora(b, hoje) || b.nota - a.nota || a.nome.localeCompare(b.nome))
  const opcoesDeClube = [...clubes.values()].filter((c) => noFiltro(c.id)).sort((a, b) => a.nome.localeCompare(b.nome))
  const lesionados = lista.filter((d) => d.motivo === 'lesao').length

  // Trocar superliga ou série zera o clube, que pode ter saído do filtro
  const mudar = (setar) => (e) => {
    setar(e.target.value)
    setClube('')
  }

  return (
    <>
      {!soClubes && <div className="mb-3 grid grid-cols-2 gap-2">
        <select value={superliga} onChange={mudar(setSuperliga)} aria-label="Filtrar por superliga" className={seletor}>
          <option value="">Todas as superligas</option>
          {superligas.map((s) => (
            <option key={s.id} value={s.id}>{nomeCurto(s)}</option>
          ))}
        </select>
        <select value={serie} onChange={mudar(setSerie)} aria-label="Filtrar por série" className={seletor}>
          <option value="">Todas as séries</option>
          {[1, 2, 3].map((n) => (
            <option key={n} value={n}>{nomeDaSerie(n)}</option>
          ))}
        </select>
        <select value={clube} onChange={(e) => setClube(e.target.value)} aria-label="Filtrar por clube" className={`${seletor} col-span-2`}>
          <option value="">Todos os clubes</option>
          {opcoesDeClube.map((c) => (
            <option key={c.id} value={c.id}>{c.nome}</option>
          ))}
        </select>
      </div>}

      <p className="mb-2 text-xs text-slate-500">
        {lesionados} {lesionados === 1 ? 'lesionado' : 'lesionados'} · {lista.length - lesionados}{' '}
        {lista.length - lesionados === 1 ? 'suspenso' : 'suspensos'} · quem volta primeiro no topo
      </p>

      {lista.length === 0 ? (
        <Vazio>{soClubes ? 'Nenhum desfalque nesta competição.' : 'Nenhum desfalque com esse filtro.'}</Vazio>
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
                    <PosBadge pos={d.posicao} className="mr-1.5" />{d.nota} · <BandeiraClube id={d.clubeId} className="mx-0.5" /> {clubes.get(d.clubeId)?.nome ?? '—'}
                  </span>
                  <span className="block truncate text-xs text-slate-500">
                    {[textoDoClube(clubes.get(d.clubeId)), textoGravidade(d), d.volta_em && `previsão ${data(d.volta_em)}`].filter(Boolean).join(' · ')}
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
