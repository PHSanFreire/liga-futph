import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { buscarJogosFaseDeLiga, buscarRankingContinental, diretosNasOitavas, ultimoDoPlayoff } from '../lib/copas.js'
import { buscarPausas } from '../lib/partidas.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraClube } from './Bandeira.jsx'
import ComUltimaRodada from './ComUltimaRodada.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import PartidasPorDia from './PartidasPorDia.jsx'
import SiglaSuperliga from './SiglaSuperliga.jsx'
import Tabs from './ui/Tabs.jsx'

// Os pontos vêm logo depois do clube. true: só cabe em tela mais larga (some no celular em pé)
const colunas = [
  ['J', 'jogos'],
  ['V', 'vitorias'],
  ['E', 'empates'],
  ['D', 'derrotas'],
  ['SG', 'saldo'],
  ['GP', 'gols_pro', true],
  ['GC', 'gols_contra', true],
]

// 1–8 direto às oitavas; dali até ultimoDoPlayoff (24 na Champions, 16 na Continental), playoff; o resto sai.
// Copa sem a etapa 'playoff': os 16 primeiros vão às oitavas
const zonas = {
  oitavas: { cor: 'bg-success-500', fundo: 'bg-success-500/10', rotulo: 'Oitavas' },
  playoff: { cor: 'bg-amber-500', fundo: 'bg-amber-500/10', rotulo: 'Playoff' },
  fora: { cor: 'bg-red-500', fundo: 'bg-red-500/10', rotulo: 'Eliminado' },
}
const zonaDaPos = (pos, copa) => (pos <= diretosNasOitavas(copa) ? 'oitavas' : pos <= ultimoDoPlayoff(copa) ? 'playoff' : 'fora')

const seta = 'rounded-lg border border-slate-700 px-4 py-2 disabled:opacity-30'
const doClube = (p, id) => p.mandante_id === id || p.visitante_id === id

function Ranking({ linhas, copa, nomes, meuClubeId }) {
  if (linhas.length === 0) return <Vazio>Nenhum clube nesta copa.</Vazio>
  // Sem nenhum jogo disputado, a ordem é só desempate de id: não mostra posição nem faixas
  const comecou = linhas.some((l) => Number(l.jogos) > 0)
  return (
    <>
      <div className="relative overflow-x-auto rounded-xl border border-slate-800 bg-slate-900 lg:overflow-visible">
        <table className="w-full text-[11px] tabular-nums lg:text-sm">
          <thead className="text-slate-500 [&_th]:bg-slate-900">
            <tr>
              <th className="py-2 pr-1 pl-2 text-center font-medium">Pos</th>
              <th className="px-1 py-2 text-left font-medium">Clube</th>
              {/* O pote só interessa antes de a bola rolar */}
              {!comecou && <th className="px-1 py-2 text-center font-medium">Pote</th>}
              <th className="px-1 py-2 text-center font-bold text-slate-300">Pts</th>
              {colunas.map(([titulo, , larga]) => (
                <th key={titulo} className={`px-1 py-2 text-center font-medium ${larga ? 'hidden sm:table-cell' : ''}`}>{titulo}</th>
              ))}
              <th className="py-2 pr-2 pl-1 text-center font-medium">Liga</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => {
              const zona = comecou ? zonas[zonaDaPos(l.pos, copa)] : null
              return (
                <tr key={l.clube_id} className={`border-t border-slate-800 ${l.clube_id === meuClubeId ? 'bg-sky-900/60 font-semibold text-sky-200' : (zona?.fundo ?? '')}`}>
                  <td className="relative py-2.5 pr-1 pl-2 text-center text-slate-400">
                    {zona && (
                      <span className={`absolute inset-y-0 left-0 w-1.5 ${zona.cor}`}>
                        <span className="sr-only">{zona.rotulo}</span>
                      </span>
                    )}
                    {comecou ? l.pos : '–'}
                  </td>
                  <td className="w-full max-w-0 px-1 py-2.5 sm:w-[30%]">
                    <span className="flex items-center gap-1">
                      <BandeiraClube id={l.clube_id} />
                      <Link to={`/clubes/${l.clube_id}`} className="truncate">{nomes.get(l.clube_id)?.nome ?? '—'}</Link>
                    </span>
                  </td>
                  {!comecou && <td className="px-1 py-2.5 text-center text-slate-400">{l.pote}</td>}
                  <td className="px-1 py-2.5 text-center text-sm font-bold text-emerald-400">{l.pontos}</td>
                  {colunas.map(([titulo, campo, larga]) => (
                    <td key={titulo} className={`px-1 py-2.5 text-center text-slate-300 ${larga ? 'hidden sm:table-cell' : ''}`}>{l[campo]}</td>
                  ))}
                  <td className="py-2.5 pr-2 pl-1 text-center"><SiglaSuperliga id={l.clube_id} /></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {!comecou && <p className="mt-2 text-xs text-slate-500">A classificação começa após a 1ª rodada.</p>}
      {comecou && (
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        {Object.entries(zonas).map(([chave, z]) => {
          const posicoes = linhas.filter((l) => zonaDaPos(l.pos, copa) === chave).map((l) => l.pos)
          return posicoes.length > 0 && (
          <li key={chave} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-2.5 rounded-sm ${z.cor}`} />
            {Math.min(...posicoes)}º ao {Math.max(...posicoes)}º · {z.rotulo}{chave === 'playoff' && copa.codigo === 'continental' && ' contra quem cai no playoff da Champions'}
          </li>
          )
        })}
      </ul>
      )}
    </>
  )
}

function Jogos({ partidas, pausas, nomes, meuClubeId, hoje }) {
  const [soMeus, setSoMeus] = useState(false)
  const [escolhida, setEscolhida] = useState(null)
  const temMeus = Boolean(meuClubeId) && partidas.some((p) => doClube(p, meuClubeId))
  const lista = soMeus && temMeus ? partidas.filter((p) => doClube(p, meuClubeId)) : partidas
  const rodadas = [...new Set(lista.map((p) => p.rodada))].sort((a, b) => a - b)
  if (rodadas.length === 0) return <Vazio>Os jogos aparecem quando o calendário for gerado.</Vazio>

  // Abre na rodada do próximo jogo a partir da data da liga
  const proxima = lista.find((p) => p.status === 'agendada' && (!hoje || p.data_jogo >= hoje)) ?? lista.find((p) => p.status === 'agendada')
  const rodada = rodadas.includes(escolhida) ? escolhida : (proxima?.rodada ?? rodadas.at(-1))
  const indice = rodadas.indexOf(rodada)
  const daRodada = lista.filter((p) => p.rodada === rodada)
  const primeira = daRodada.reduce((m, p) => (p.data_jogo && (!m || p.data_jogo < m) ? p.data_jogo : m), null)
  const desde = lista.reduce((m, p) => (primeira && p.data_jogo && p.data_jogo < primeira && (!m || p.data_jogo > m) ? p.data_jogo : m), null)

  return (
    <>
      {temMeus && (
        <Tabs
          opcoes={[
            ['todos', 'Todos os jogos'],
            ['meus', 'Meus jogos'],
          ]}
          ativa={soMeus ? 'meus' : 'todos'}
          aoMudar={(v) => setSoMeus(v === 'meus')}
          className="mb-2"
        />
      )}
      <div className="mb-3 flex items-center gap-2">
        <button type="button" aria-label="Rodada anterior" disabled={indice <= 0} onClick={() => setEscolhida(rodadas[indice - 1])} className={seta}>‹</button>
        <select
          value={rodada}
          onChange={(e) => setEscolhida(Number(e.target.value))}
          aria-label="Rodada"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-center text-base"
        >
          {rodadas.map((r) => (
            <option key={r} value={r}>Rodada {r}</option>
          ))}
        </select>
        <button type="button" aria-label="Próxima rodada" disabled={indice >= rodadas.length - 1} onClick={() => setEscolhida(rodadas[indice + 1])} className={seta}>›</button>
      </div>
      <PartidasPorDia partidas={daRodada} nomes={nomes} meuClubeId={meuClubeId} pausas={pausas} desde={desde} />
      <p className="mt-3 text-xs text-slate-500">Datas da liga, horário da Bahia. Os jogos acontecem quando o calendário avança.</p>
    </>
  )
}

// Fase de liga de uma copa continental, uma parte por aba, como nas séries.
// parte: 'tabela' (ranking de todos os clubes) ou 'jogos' (por rodada, 1 a 8)
export default function FaseDeLiga({ parte, copa, temporadaId, nomes, meuClubeId, hoje, versao }) {
  const copaId = copa.id
  const buscar = useCallback(
    async () => {
      const [ranking, partidas, pausas] = await Promise.all([
        buscarRankingContinental(copaId),
        buscarJogosFaseDeLiga(copaId),
        // Falha nas pausas não derruba a tela
        buscarPausas(temporadaId).catch(() => []),
      ])
      return { data: { ranking, partidas, pausas }, versao }
    },
    [copaId, temporadaId, versao],
  )
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })

  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />

  if (parte === 'jogos') return <Jogos partidas={dados.partidas} pausas={dados.pausas} nomes={nomes} meuClubeId={meuClubeId} hoje={hoje} />
  return (
    <ComUltimaRodada partidas={dados.partidas} nomes={nomes} meuClubeId={meuClubeId}>
      <Ranking linhas={dados.ranking} copa={copa} nomes={nomes} meuClubeId={meuClubeId} />
    </ComUltimaRodada>
  )
}
