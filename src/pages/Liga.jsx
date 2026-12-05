import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Abas from '../components/Abas.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import Noticias from '../components/Noticias.jsx'
import SemClube from '../components/SemClube.jsx'
import { useAuth } from '../contexts/auth.js'
import { buscarClubes, exigir } from '../lib/dados.js'
import { buscarCalendario, horarioBahia, jogada } from '../lib/partidas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const ordemEmCampo = ['GK', 'LB', 'CB', 'RB', 'CM', 'LW', 'ST', 'RW']

const zerado = { jogos: 0, vitorias: 0, empates: 0, derrotas: 0, saldo_gols: 0, gols_pro: 0, pontos: 0 }

// Disputa a temporada quem tem partida nela. Não usa clubes.compete: quem compra um clube
// no meio da temporada já fica com compete=true, mas só entra no calendário da próxima.
function montarTabela(clubes, linhas, partidas) {
  const porClube = new Map(linhas.map((l) => [l.clube_id, l]))
  const naTemporada = new Set([...porClube.keys(), ...partidas.flatMap((p) => [p.mandante_id, p.visitante_id])])
  return clubes
    .filter((c) => naTemporada.has(c.id))
    .map((c) => ({ ...zerado, ...porClube.get(c.id), id: c.id, nome: c.nome, rating: c.rating }))
    .sort(
      (a, b) =>
        b.pontos - a.pontos || b.saldo_gols - a.saldo_gols || b.gols_pro - a.gols_pro || a.nome.localeCompare(b.nome),
    )
}

async function buscarEscalacao(clubeId) {
  const [escalacao, titulares] = await Promise.all([
    supabase.from('escalacoes').select('formacao').eq('clube_id', clubeId).maybeSingle().then(exigir),
    supabase.from('escalacao_jogadores').select('slot, jogador_id, posicao_slot').eq('clube_id', clubeId).order('slot').then(exigir),
  ])
  const jogadores = titulares.length
    ? exigir(await supabase.from('jogadores').select('id, nome, posicao, nota').in('id', titulares.map((t) => t.jogador_id)))
    : []
  const porId = new Map(jogadores.map((j) => [j.id, j]))
  const posicaoNaOrdem = (p) => {
    const i = ordemEmCampo.indexOf(p)
    return i === -1 ? ordemEmCampo.length : i
  }

  return {
    formacao: escalacao?.formacao,
    titulares: titulares
      .map((t) => ({ ...t, jogador: porId.get(t.jogador_id) }))
      .sort((a, b) => posicaoNaOrdem(a.posicao_slot) - posicaoNaOrdem(b.posicao_slot) || a.slot - b.slot),
  }
}

function Tabela({ linhas, meuClubeId }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
      <table className="w-full text-xs tabular-nums">
        <thead className="text-slate-500">
          <tr>
            <th className="px-1.5 py-2 text-center font-medium">#</th>
            <th className="px-1 py-2 text-left font-medium">Clube</th>
            {['J', 'V', 'E', 'D', 'SG', 'Pts', 'Rating'].map((t) => (
              <th key={t} className="px-1 py-2 text-center font-medium">{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l, i) => (
            <tr key={l.id} className={`border-t border-slate-800 ${l.id === meuClubeId ? 'bg-sky-950/70 font-semibold' : ''}`}>
              <td className="px-1.5 py-2.5 text-center">
                <span className={`inline-block size-5 rounded leading-5 ${i === 0 ? 'bg-emerald-500 font-bold text-slate-950' : 'text-slate-400'}`}>
                  {i + 1}
                </span>
              </td>
              <td className="max-w-28 truncate px-1 py-2.5">{l.nome}</td>
              {[l.jogos, l.vitorias, l.empates, l.derrotas, l.saldo_gols].map((v, n) => (
                <td key={n} className="px-1 py-2.5 text-center text-slate-300">{v}</td>
              ))}
              <td className="px-1 py-2.5 text-center font-bold text-emerald-400">{l.pontos}</td>
              <td className="px-1 py-2.5 text-center text-slate-400">{l.rating}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Rodada do próximo jogo agendado; se não houver, a última disputada
function rodadaInicial(partidas) {
  const proximo = partidas.find((p) => p.status === 'agendada')
  if (proximo) return proximo.rodada
  const ultima = partidas.filter(jogada).at(-1)
  return ultima?.rodada ?? partidas[0]?.rodada
}

function Jogos({ partidas, nomes, meuClubeId, escolhida, aoEscolher }) {
  if (partidas.length === 0) return <Vazio>Nenhuma partida nesta temporada.</Vazio>

  const rodadas = [...new Set(partidas.map((p) => p.rodada))].sort((a, b) => a - b)
  const rodada = rodadas.includes(escolhida) ? escolhida : rodadaInicial(partidas)
  const indice = rodadas.indexOf(rodada)
  const seta = 'rounded-lg border border-slate-700 px-4 py-2 disabled:opacity-30'

  return (
    <>
      <div className="mb-3 flex items-center gap-2">
        <button type="button" aria-label="Rodada anterior" disabled={indice <= 0} onClick={() => aoEscolher(rodadas[indice - 1])} className={seta}>‹</button>
        <select
          value={rodada}
          onChange={(e) => aoEscolher(Number(e.target.value))}
          aria-label="Rodada"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-center text-base"
        >
          {rodadas.map((r) => (
            <option key={r} value={r}>Rodada {r}</option>
          ))}
        </select>
        <button type="button" aria-label="Próxima rodada" disabled={indice >= rodadas.length - 1} onClick={() => aoEscolher(rodadas[indice + 1])} className={seta}>›</button>
      </div>

      <ul className="space-y-2">
        {partidas
          .filter((p) => p.rodada === rodada)
          .map((p) => {
            const meu = p.mandante_id === meuClubeId || p.visitante_id === meuClubeId
            return (
              <li key={p.id} className={`rounded-xl border p-3 ${meu ? 'border-sky-700 bg-sky-950/60' : 'border-slate-800 bg-slate-900'}`}>
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm">
                  <span className="truncate text-right font-medium">{nomes.get(p.mandante_id)?.nome ?? '—'}</span>
                  <span className="min-w-16 text-center font-bold tabular-nums">
                    {jogada(p) ? `${p.gols_mandante ?? '–'} x ${p.gols_visitante ?? '–'}` : 'x'}
                  </span>
                  <span className="truncate font-medium">{nomes.get(p.visitante_id)?.nome ?? '—'}</span>
                </div>
                <p className="mt-1 text-center text-xs text-slate-500">
                  {p.status === 'agendada' && horarioBahia(p.agendada_para)}
                  {p.status === 'simulada' && 'Encerrado'}
                  {p.status === 'wo' && <span className="font-semibold text-amber-300">W.O.</span>}
                  {p.status === 'cancelada' && 'Cancelado'}
                </p>
              </li>
            )
          })}
      </ul>
      <p className="mt-3 text-xs text-slate-500">Horários da Bahia. O resultado pode demorar até 5 minutos.</p>
    </>
  )
}

function MeuTime({ escalacao }) {
  return (
    <>
      <p className="mb-3 rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs text-slate-400">
        Escalação automática: os 11 melhores por posição são escolhidos antes de cada jogo.
      </p>
      {escalacao.titulares.length === 0 ? (
        <Vazio>A escalação ainda não foi gerada. Ela aparece antes do primeiro jogo.</Vazio>
      ) : (
        <>
          <h3 className="mb-2 font-semibold">Formação {escalacao.formacao ?? '—'}</h3>
          <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
            {escalacao.titulares.map((t) => (
              <li key={t.slot} className="flex items-center gap-3 p-3">
                <span className="w-9 shrink-0 text-xs font-bold text-slate-400">{t.posicao_slot}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{t.jogador?.nome ?? '—'}</span>
                  <span className="text-xs text-slate-500">Posição: {t.jogador?.posicao ?? '—'}</span>
                </span>
                <span className="font-bold text-emerald-400">{t.jogador?.nota ?? '—'}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

export default function Liga() {
  const { usuario } = useAuth()
  // A aba fica no endereço para dar para abrir as notícias direto (/liga?aba=noticias)
  const [busca, setBusca] = useSearchParams()
  const aba = busca.get('aba') ?? 'tabela'
  const setAba = (nova) => setBusca({ aba: nova }, { replace: true })
  const [rodada, setRodada] = useState(null)

  const buscar = useCallback(async () => {
    const [{ clubes, porId, meuClube }, temporada] = await Promise.all([
      buscarClubes(usuario.id),
      supabase.from('temporadas').select('id, nome').eq('ativa', true).order('id', { ascending: false }).limit(1).maybeSingle().then(exigir),
    ])
    const [classificacao, partidas, escalacao] = await Promise.all([
      temporada ? supabase.from('classificacao').select('*').eq('temporada_id', temporada.id).then(exigir) : [],
      temporada ? buscarCalendario(temporada.id) : [],
      meuClube ? buscarEscalacao(meuClube.id) : null,
    ])
    return { data: { porId, meuClube, temporada, tabela: montarTabela(clubes, classificacao, partidas), partidas, escalacao } }
  }, [usuario.id])

  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar)

  useEffect(() => {
    const timer = setInterval(recarregar, 60000)
    return () => clearInterval(timer)
  }, [recarregar])

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { porId, meuClube, temporada, tabela, partidas, escalacao } = dados

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Liga</h2>
          <p className="text-xs text-slate-500">{temporada?.nome ?? 'Sem temporada ativa'}</p>
        </div>
        <button type="button" disabled={atualizando} onClick={recarregar} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm disabled:opacity-50">
          {atualizando ? 'Atualizando…' : 'Atualizar'}
        </button>
      </div>

      <Abas
        opcoes={[
          ['tabela', 'Tabela'],
          ['jogos', 'Jogos'],
          ['time', 'Meu time'],
          ['noticias', 'Notícias'],
        ]}
        ativa={aba}
        aoMudar={setAba}
      />

      {aba === 'tabela' && !temporada && <Vazio>Não há temporada ativa.</Vazio>}
      {aba === 'tabela' && temporada && (
        <>
          {meuClube && !tabela.some((l) => l.id === meuClube.id) && (
            <p className="mb-3 text-xs text-amber-300">O {meuClube.nome} não tem jogos nesta temporada.</p>
          )}
          {tabela.length === 0 ? (
            <Vazio>Nenhum clube com jogos nesta temporada.</Vazio>
          ) : (
            <Tabela linhas={tabela} meuClubeId={meuClube?.id} />
          )}
        </>
      )}
      {aba === 'jogos' && (
        <Jogos partidas={partidas} nomes={porId} meuClubeId={meuClube?.id} escolhida={rodada} aoEscolher={setRodada} />
      )}
      {aba === 'noticias' && <Noticias />}
      {aba === 'time' && (escalacao ? <MeuTime escalacao={escalacao} /> : <SemClube />)}
    </section>
  )
}
