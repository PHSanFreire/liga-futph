import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { buscarArtilhariaGeral, buscarPesosDaChuteira } from '../lib/gols.js'
import { nomeCurto, nomeDaSerie } from '../lib/superligas.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraJogador } from './Bandeira.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import PosBadge from './PosBadge.jsx'
import Escudo from './Escudo.jsx'
import SiglaSuperliga from './SiglaSuperliga.jsx'
import Tabs from './ui/Tabs.jsx'

const ordens = [
  ['pontos', 'Chuteira de Ouro'],
  ['gols', 'Gols'],
  ['assistencias', 'Assistências'],
]

// A primeira coluna é a que ordena a lista
const colunas = {
  pontos: [['Pts', 'pontos'], ['G', 'gols']],
  gols: [['G', 'gols'], ['A', 'assistencias']],
  assistencias: [['A', 'assistencias'], ['G', 'gols']],
}

const numero = (n) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 })

// "Liga 20 · Copa 3 · Continental 5"
const divisaoDosGols = (l) =>
  [['Liga', l.gols_liga], ['Copa', l.gols_nacional], ['Continental', l.gols_continental]]
    .filter(([, n]) => n > 0)
    .map(([nome, n]) => `${nome} ${n}`)
    .join(' · ')

const nomeDaCopa = { champions: 'Liga dos Campeões', continental: 'Liga Continental', nacional: 'Copas Nacionais' }

// Pesos lidos do banco (chuteira_pesos), agrupados por valor: "×2: Liga dos Campeões, Britânica Série A..."
function Pesos({ superligas }) {
  const { dados } = useConsulta(buscarPesosDaChuteira)
  if (!dados?.length) return null
  const nome = (p) => (p.tipo === 'liga' ? `${nomeCurto(superligas.find((s) => s.id === p.superliga_id))} ${nomeDaSerie(p.nivel)}` : nomeDaCopa[p.tipo])
  const grupos = new Map()
  for (const p of dados) grupos.set(Number(p.peso), [...(grupos.get(Number(p.peso)) ?? []), nome(p)])

  return (
    <details className="mb-3 rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs text-slate-400">
      <summary className="cursor-pointer text-sm text-emerald-400">Quanto vale cada gol</summary>
      <dl className="mt-2 space-y-2">
        {[...grupos].sort((a, b) => b[0] - a[0]).map(([peso, nomes]) => (
          <div key={peso} className="flex gap-2">
            <dt className="w-16 shrink-0 font-semibold text-slate-200">{numero(peso)} {peso === 1 ? 'ponto' : 'pontos'}</dt>
            <dd>{nomes.join(', ')}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}

// Artilharia de todas as competições somadas. Chuteira de Ouro = gols com peso por competição.
export default function ArtilhariaGeral({ temporadaId, superligas, meuClubeId, versao }) {
  const [ordem, setOrdem] = useState('pontos')
  const buscar = useCallback(
    async () => ({ data: { ordem, linhas: await buscarArtilhariaGeral(temporadaId, ordem) }, versao }),
    [temporadaId, ordem, versao],
  )
  const { dados, erro, recarregar } = useConsulta(buscar, { manter: true })
  // Trocar de aba não pode mostrar a lista da aba anterior com as colunas da nova
  const linhas = dados?.ordem === ordem ? dados.linhas : null

  return (
    <>
      <Tabs opcoes={ordens} ativa={ordem} aoMudar={setOrdem} />
      {ordem === 'pontos' && <Pesos superligas={superligas} />}
      {erro && !linhas ? (
        <Erro erro={erro} aoTentar={recarregar} />
      ) : !linhas ? (
        <Carregando />
      ) : linhas.length === 0 ? (
        <Vazio>{ordem === 'assistencias' ? 'Ainda sem assistências nesta temporada.' : 'Ainda sem gols nesta temporada.'}</Vazio>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-slate-900">
          <table className="w-full table-fixed text-xs tabular-nums lg:text-sm">
            <thead className="text-slate-500">
              <tr>
                <th className="w-9 py-2 text-center font-medium">#</th>
                <th className="px-1 py-2 text-left font-medium">Jogador</th>
                <th className="w-[30%] px-1 py-2 text-left font-medium">Clube</th>
                {colunas[ordem].map(([titulo]) => (
                  <th key={titulo} className="w-10 py-2 text-center font-medium">{titulo}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.jogador_id} className={`border-t border-slate-800 ${l.clube_id === meuClubeId ? 'bg-sky-950/70 font-semibold' : ''}`}>
                  <td className="py-2 text-center text-slate-400">{l.pos}</td>
                  <td className="px-1 py-2">
                    <span className="block truncate">
                      <BandeiraJogador id={l.jogador_id} className="mr-1.5" />
                      <Link to={`/jogadores?jogador=${l.jogador_id}`}>{l.jogador}</Link>
                    </span>
                    <span className="block"><PosBadge pos={l.posicao} /></span>
                    {ordem !== 'assistencias' && <span className="mt-0.5 block text-[11px] text-slate-500">{divisaoDosGols(l)}</span>}
                  </td>
                  <td className="px-1 py-2">
                    <Link to={`/clubes/${l.clube_id}`} className="block truncate text-slate-300 underline decoration-slate-700 underline-offset-2"><Escudo id={l.clube_id} className="mr-1 size-[1.35em] align-middle" />{l.clube}</Link>
                    <SiglaSuperliga id={l.clube_id} />
                  </td>
                  {colunas[ordem].map(([titulo, campo], i) => (
                    <td key={titulo} className={`py-2 text-center ${i === 0 ? 'font-bold text-emerald-400' : 'text-slate-300'}`}>{numero(l[campo])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-xs text-slate-500">Top 50. Soma liga, playoff, copas nacionais e continentais.</p>
    </>
  )
}
