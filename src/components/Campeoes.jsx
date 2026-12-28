import { Link } from 'react-router-dom'
import { buscarArtilheirosDasCopas, buscarCopasDecididas } from '../lib/copas.js'
import { exigir } from '../lib/dados.js'
import { buscarArtilheirosD1 } from '../lib/gols.js'
import { nomeDaSerie } from '../lib/superligas.js'
import { supabase } from '../lib/supabase.js'
import { buscarTitulos, buscarVices } from '../lib/titulos.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraJogador } from './Bandeira.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import SeletorSuperliga from './SeletorSuperliga.jsx'
import Escudo from './Escudo.jsx'
import SiglaSuperliga from './SiglaSuperliga.jsx'

async function buscarCampeoes() {
  const [titulos, vices, copas, temporadas] = await Promise.all([
    buscarTitulos(),
    buscarVices(),
    buscarCopasDecididas(),
    supabase.from('temporadas').select('id, nome').order('id', { ascending: false }).then(exigir),
  ])
  const artilheiros = await buscarArtilheirosD1([...new Set(titulos.map((t) => t.temporada_id))])
  const artilheirosCopas = await buscarArtilheirosDasCopas(copas.map((c) => c.id)).catch(() => new Map())
  return { data: { titulos, vices, copas, temporadas, artilheiros, artilheirosCopas } }
}

// Campeões da superliga escolhida (as continentais, que são de todas, aparecem sempre).
// nomes: Map clube_id -> { nome, superliga_id }
export default function Campeoes({ superligas, superligaId, aoEscolherSuperliga, nomes, meuClubeId }) {
  const { dados, erro, carregando, recarregar } = useConsulta(buscarCampeoes)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  // O clube não muda de superliga: a do cadastro vale para as temporadas passadas
  const daSuperliga = (clubeId) => nomes.get(clubeId)?.superliga_id === superligaId

  // Entra a temporada que já tem liga encerrada ou alguma copa decidida
  const temporadas = dados.temporadas
    .map((t) => ({
      ...t,
      titulos: dados.titulos.filter((x) => x.temporada_id === t.id && daSuperliga(x.clube_id)),
      copas: dados.copas.filter((x) => x.temporada_id === t.id && (!x.superliga_id || x.superliga_id === superligaId)),
    }))
    .filter((t) => t.titulos.length > 0 || t.copas.length > 0)

  const clube = (id, comSigla = false) =>
    id ? (
      <>
        <Link to={`/clubes/${id}`} className={`break-words ${id === meuClubeId ? 'font-semibold text-sky-300' : ''}`}>
          <Escudo id={id} className="mr-1 size-[1.35em] align-middle" />
          {nomes.get(id)?.nome ?? '—'}
        </Link>
        {comSigla && <SiglaSuperliga id={id} className="ml-1.5" />}
      </>
    ) : (
      '—'
    )

  // Artilheiro(s) da Série A da superliga: os empatados no topo (as linhas já vêm do maior para o menor)
  const artilheirosDa = (temporadaId) => {
    const linhas = (dados.artilheiros.get(temporadaId) ?? []).filter((l) => daSuperliga(l.clube_id))
    return linhas.filter((l) => l.gols === linhas[0].gols)
  }

  return (
    <>
      {aoEscolherSuperliga && <SeletorSuperliga superligas={superligas} ativa={superligaId} aoEscolher={aoEscolherSuperliga} className="mb-3" />}
      {temporadas.length === 0 ? (
        <Vazio>Nenhum campeão ainda.</Vazio>
      ) : (
        <ul className="space-y-2">
          {temporadas.map((t) => {
            const principal = t.titulos.find((x) => x.nivel === 1)
            const outros = t.titulos.filter((x) => x.nivel !== 1)
            const vice = dados.vices.find((v) => v.temporada_id === t.id && v.superliga_id === superligaId)
            const artilheiros = artilheirosDa(t.id)

            return (
              <li key={t.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm">
                <h3 className="text-xs font-semibold text-slate-500">{t.nome}</h3>
                {principal && (
                  <>
                    <p className="mt-2 text-xs text-slate-500">Campeão da superliga</p>
                    <p>🏆 {clube(principal.clube_id)}</p>
                    <p className="text-xs text-slate-400">Vice: {clube(vice?.clube_id)}</p>
                    {artilheiros.length > 0 && (
                      <p className="text-xs break-words text-slate-400">
                        ⚽ Artilheiro:{' '}
                        {artilheiros.map((a, i) => (
                          <span key={a.jogador_id}>
                            {i > 0 && ', '}
                            <BandeiraJogador id={a.jogador_id} className="mr-1" />
                            {a.jogador}
                          </span>
                        ))}{' '}
                        ({artilheiros[0].gols} gols)
                      </p>
                    )}
                  </>
                )}
                {t.copas.map((c) => {
                  const artilheiro = dados.artilheirosCopas.get(c.id)
                  // Sigla só nas continentais: na Copa Nacional todos são da mesma superliga
                  const continental = !c.superliga_id
                  return (
                    <div key={c.id} className="mt-2">
                      <p className="text-xs text-slate-500">{c.nome}</p>
                      <p>🏆 {clube(c.campeao_id, continental)}</p>
                      <p className="text-xs text-slate-400">Vice: {clube(c.vice_id, continental)}</p>
                      {artilheiro && (
                        <p className="text-xs break-words text-slate-400">
                          ⚽ Artilheiro: <BandeiraJogador id={artilheiro.jogador_id} className="mr-1" />
                          <Link to={`/jogadores?jogador=${artilheiro.jogador_id}`}>{artilheiro.jogador}</Link> (
                          {clube(artilheiro.clube_id, continental)}) · {artilheiro.gols} gols
                        </p>
                      )}
                    </div>
                  )
                })}
                {outros.length > 0 && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs text-emerald-400">Campeões das outras séries</summary>
                    <ul className="mt-2 space-y-1.5 text-xs">
                      {outros.map((x) => (
                        <li key={x.nivel} className="flex justify-between gap-3">
                          <span className="shrink-0 text-slate-500">{nomeDaSerie(x.nivel)}</span>
                          <span className="min-w-0 text-right">{clube(x.clube_id)}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
