import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Abas from '../components/Abas.jsx'
import Classificacao from '../components/Classificacao.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import JogosRodadas from '../components/JogosRodadas.jsx'
import Noticias from '../components/Noticias.jsx'
import SeletorCompeticao from '../components/SeletorCompeticao.jsx'
import SemClube from '../components/SemClube.jsx'
import { useAuth } from '../contexts/auth.js'
import { useCompeticao } from '../hooks/useCompeticao.js'
import { buscarClubes, exigir } from '../lib/dados.js'
import { buscarCalendario } from '../lib/partidas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const ordemEmCampo = ['GK', 'LB', 'CB', 'RB', 'CM', 'LW', 'ST', 'RW']

const buscarDivisoes = () =>
  supabase.from('divisoes').select('nivel, nome, grupos, sobe_direto, sobe_playoff, cai').order('nivel')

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
  // Aba, divisão e grupo ficam no endereço (/liga?aba=jogos&div=3&grupo=2)
  const [busca, setBusca] = useSearchParams()
  const aba = busca.get('aba') ?? 'tabela'
  const setAba = (nova) =>
    setBusca(
      (atual) => {
        const novo = new URLSearchParams(atual)
        novo.set('aba', nova)
        return novo
      },
      { replace: true },
    )
  // A rodada escolhida só vale para a competição em que foi escolhida
  const [escolha, setEscolha] = useState({ competicao: null, rodada: null })

  const buscarBase = useCallback(async () => {
    const [{ porId, meuClube }, temporada] = await Promise.all([
      buscarClubes(usuario.id),
      supabase.from('temporadas').select('id, nome').eq('ativa', true).order('id', { ascending: false }).limit(1).maybeSingle().then(exigir),
    ])
    const escalacao = meuClube ? await buscarEscalacao(meuClube.id) : null
    return { data: { porId, meuClube, temporada, escalacao } }
  }, [usuario.id])

  const base = useConsulta(buscarBase)
  // Separada da base: se falhar, "Meu time" e "Notícias" continuam funcionando
  const divisoes = useConsulta(buscarDivisoes)
  const competicao = useCompeticao(divisoes.dados, base.dados?.meuClube)

  const temporadaId = base.dados?.temporada?.id
  const { nivel, grupo } = competicao
  const pronta = Boolean(temporadaId) && nivel !== null

  // Sempre filtrado por temporada + divisão + grupo, para não bater no limite de 1000 linhas
  const buscarCompeticao = useCallback(async () => {
    if (!pronta) return { data: null }
    const doGrupo = (tabela, colunas) =>
      supabase.from(tabela).select(colunas).eq('temporada_id', temporadaId).eq('nivel', nivel).eq('grupo', grupo).then(exigir)
    const [inscritos, linhas, partidas] = await Promise.all([
      doGrupo('temporada_clubes', 'clube_id'),
      doGrupo('classificacao', '*'),
      buscarCalendario(temporadaId, nivel, grupo),
    ])
    return { data: { inscritos, linhas, partidas } }
  }, [pronta, temporadaId, nivel, grupo])

  const jogos = useConsulta(buscarCompeticao)

  const { recarregar: recarregarBase } = base
  const { recarregar: recarregarDivisoes } = divisoes
  const { recarregar: recarregarJogos } = jogos
  const recarregar = useCallback(() => {
    recarregarBase()
    recarregarDivisoes()
    recarregarJogos()
  }, [recarregarBase, recarregarDivisoes, recarregarJogos])
  const atualizando = base.atualizando || divisoes.atualizando || jogos.atualizando

  useEffect(() => {
    const timer = setInterval(recarregar, 60000)
    return () => clearInterval(timer)
  }, [recarregar])

  if (base.carregando) return <Carregando />
  if (base.erro) return <Erro erro={base.erro} aoTentar={recarregar} />

  const { porId, meuClube, temporada, escalacao } = base.dados
  const chave = `${temporadaId}-${nivel}-${grupo}`

  function conteudoCompeticao() {
    if (!temporada) return <Vazio>Não há temporada ativa.</Vazio>
    if (divisoes.carregando) return <Carregando />
    if (divisoes.erro) return <Erro erro={divisoes.erro} aoTentar={recarregar} />
    if (!competicao.divisao) return <Vazio>Nenhuma divisão cadastrada.</Vazio>

    return (
      <>
        <SeletorCompeticao divisoes={divisoes.dados} competicao={competicao} />
        {jogos.erro ? (
          <Erro erro={jogos.erro} aoTentar={recarregar} />
        ) : jogos.carregando || !jogos.dados ? (
          <Carregando />
        ) : aba === 'tabela' ? (
          <Classificacao divisao={competicao.divisao} {...jogos.dados} nomes={porId} meuClubeId={meuClube?.id} />
        ) : (
          <JogosRodadas
            partidas={jogos.dados.partidas}
            nomes={porId}
            meuClubeId={meuClube?.id}
            escolhida={escolha.competicao === chave ? escolha.rodada : null}
            aoEscolher={(rodada) => setEscolha({ competicao: chave, rodada })}
          />
        )}
      </>
    )
  }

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

      {(aba === 'tabela' || aba === 'jogos') && conteudoCompeticao()}
      {aba === 'noticias' && <Noticias />}
      {aba === 'time' && (escalacao ? <MeuTime escalacao={escalacao} /> : <SemClube />)}
    </section>
  )
}
