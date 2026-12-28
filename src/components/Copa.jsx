import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { buscarArtilhariaCopa, rotuloEtapa } from '../lib/copas.js'
import { useConsulta } from '../lib/useConsulta.js'
import Abas from './Abas.jsx'
import Artilharia from './Artilharia.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import PartidasPorDia from './PartidasPorDia.jsx'

const colunas = [
  ['J', 'jogos'],
  ['V', 'vitorias'],
  ['E', 'empates'],
  ['D', 'derrotas'],
  ['SG', 'saldo_gols'],
]

function Grupo({ numero, linhas, partidas, classificam, nomes, meuClubeId }) {
  const [verJogos, setVerJogos] = useState(false)

  return (
    <section>
      <h3 className="mb-1.5 text-sm font-semibold">Grupo {numero}</h3>
      <div className="relative overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
        <table className="w-full text-[11px] tabular-nums">
          <thead className="text-slate-500">
            <tr>
              <th className="py-1.5 pr-1 pl-2 text-center font-medium">Pos</th>
              <th className="px-1 py-1.5 text-left font-medium">Clube</th>
              <th className="px-1 py-1.5 text-center font-bold text-slate-300">Pts</th>
              {colunas.map(([titulo]) => (
                <th key={titulo} className="px-1 py-1.5 text-center font-medium">{titulo}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.clube_id} className={`border-t border-slate-800 ${l.clube_id === meuClubeId ? 'bg-sky-950/70 font-semibold' : ''}`}>
                <td className="relative py-2 pr-1 pl-2 text-center text-slate-400">
                  {l.pos <= classificam && (
                    <span className="absolute inset-y-0 left-0 w-1 bg-success-500">
                      <span className="sr-only">Classificado</span>
                    </span>
                  )}
                  {l.pos}
                </td>
                <td className="max-w-32 truncate px-1 py-2">
                  <Link to={`/clubes/${l.clube_id}`}>{nomes.get(l.clube_id)?.nome ?? '—'}</Link>
                </td>
                <td className="px-1 py-2 text-center text-sm font-bold text-emerald-400">{l.pontos}</td>
                {colunas.map(([titulo, campo]) => (
                  <td key={titulo} className="px-1 py-2 text-center text-slate-300">{l[campo]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {partidas.length > 0 && (
        <>
          <button type="button" aria-expanded={verJogos} onClick={() => setVerJogos((v) => !v)} className="py-2 text-xs text-emerald-400">
            {verJogos ? 'Esconder jogos ▲' : 'Ver jogos ▼'}
          </button>
          {verJogos && <PartidasPorDia partidas={partidas} nomes={nomes} meuClubeId={meuClubeId} />}
        </>
      )}
    </section>
  )
}

export function Grupos({ copa, linhas, partidas, nomes, meuClubeId }) {
  if (linhas.length === 0) return <Vazio>Os grupos ainda não foram sorteados.</Vazio>

  const classificam = copa.qual_por_grupo ?? 1
  const grupos = [...new Set(linhas.map((l) => l.grupo))].sort((a, b) => a - b)
  // O grupo do clube do usuário vem primeiro
  const meu = linhas.find((l) => l.clube_id === meuClubeId)?.grupo
  if (meu) grupos.sort((a, b) => (b === meu) - (a === meu))

  return (
    <div className="space-y-4">
      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        <span aria-hidden="true" className="size-2.5 rounded-sm bg-success-500" />
        {classificam === 1 ? 'O 1º de cada grupo se classifica' : `Os ${classificam} primeiros de cada grupo se classificam`}
      </p>
      {grupos.map((g) => (
        <Grupo
          key={g}
          numero={g}
          classificam={classificam}
          linhas={linhas.filter((l) => l.grupo === g)}
          partidas={partidas.filter((p) => p.etapa === 'grupos' && p.grupo === g)}
          nomes={nomes}
          meuClubeId={meuClubeId}
        />
      ))}
    </div>
  )
}

function Etapa({ etapa, partidas, aberta, nomes, meuClubeId }) {
  const [aberto, setAberto] = useState(aberta)

  return (
    <section>
      <button
        type="button"
        aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}
        className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-3 py-2.5 text-sm font-semibold"
      >
        {rotuloEtapa(etapa)}
        <span className="text-xs font-normal text-slate-500">
          {partidas.length} {partidas.length === 1 ? 'jogo' : 'jogos'} {aberto ? '▲' : '▼'}
        </span>
      </button>
      {aberto && (
        <div className="mt-2">
          <PartidasPorDia partidas={partidas} nomes={nomes} meuClubeId={meuClubeId} />
        </div>
      )}
    </section>
  )
}

export function ArtilhariaCopa({ copaId, meuClubeId }) {
  const [ordem, setOrdem] = useState('gols')
  const buscar = useCallback(async () => ({ data: await buscarArtilhariaCopa(copaId) }), [copaId])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })

  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />
  return (
    <Artilharia
      listas={dados}
      ordem={ordem}
      aoMudarOrdem={setOrdem}
      meuClubeId={meuClubeId}
      vazio={{ gols: 'Sem gols nesta copa ainda', assistencias: 'Sem assistências nesta copa ainda' }}
      nota="Top 20 desta copa."
      comSigla
    />
  )
}

function MataMata({ copa, partidas, nomes, meuClubeId }) {
  // Só as etapas que já têm jogos; a mais recente abre sozinha
  const etapas = copa.etapas.filter((e) => partidas.some((p) => p.etapa === e))
  if (etapas.length === 0) return <Vazio>O mata-mata ainda não começou.</Vazio>

  return (
    <div className="space-y-2">
      {etapas.map((e) => (
        <Etapa
          key={e}
          etapa={e}
          aberta={e === etapas.at(-1)}
          partidas={partidas.filter((p) => p.etapa === e)}
          nomes={nomes}
          meuClubeId={meuClubeId}
        />
      ))}
    </div>
  )
}

export default function Copa({ copa, linhas, partidas, nomes, meuClubeId }) {
  const temGrupos = Boolean(copa.etapas?.includes('grupos'))
  const [aba, setAba] = useState(temGrupos && copa.etapa_atual === 'grupos' ? 'grupos' : 'mata')
  const nome = (id) => nomes.get(id)?.nome ?? '—'

  return (
    <>
      {copa.finalizada && copa.campeao_id && (
        <div className="mb-3 rounded-xl border border-amber-800 bg-amber-950/40 p-4 text-center">
          <p className="text-xs text-amber-300">Campeão · {copa.nome}</p>
          <p className="mt-1 text-lg font-bold break-words">🏆 {nome(copa.campeao_id)}</p>
          {copa.vice_id && <p className="text-xs text-slate-400">Vice: {nome(copa.vice_id)}</p>}
        </div>
      )}
      <Abas
        opcoes={[...(temGrupos ? [['grupos', 'Grupos']] : []), ['mata', 'Mata-mata'], ['artilharia', 'Artilharia']]}
        ativa={aba}
        aoMudar={setAba}
      />
      {aba === 'artilharia' ? (
        <ArtilhariaCopa copaId={copa.id} meuClubeId={meuClubeId} />
      ) : temGrupos && aba === 'grupos' ? (
        <Grupos copa={copa} linhas={linhas} partidas={partidas} nomes={nomes} meuClubeId={meuClubeId} />
      ) : (
        <MataMata copa={copa} partidas={partidas} nomes={nomes} meuClubeId={meuClubeId} />
      )}
    </>
  )
}
