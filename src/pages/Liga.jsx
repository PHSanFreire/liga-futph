import { useCallback, useEffect, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import Abas from '../components/Abas.jsx'
import AbaCopas from '../components/AbaCopas.jsx'
import Artilharia from '../components/Artilharia.jsx'
import Campeoes from '../components/Campeoes.jsx'
import Classificacao from '../components/Classificacao.jsx'
import Copa from '../components/Copa.jsx'
import Desfalques from '../components/Desfalques.jsx'
import { SeloFora } from '../components/Disponibilidade.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import JogosRodadas from '../components/JogosRodadas.jsx'
import Noticias from '../components/Noticias.jsx'
import Playoffs from '../components/Playoffs.jsx'
import SeletorCompeticao from '../components/SeletorCompeticao.jsx'
import SeletorTemporada from '../components/SeletorTemporada.jsx'
import SemClube from '../components/SemClube.jsx'
import TrocasAutomaticas from '../components/TrocasAutomaticas.jsx'
import { useAuth } from '../contexts/auth.js'
import { useCompeticao } from '../hooks/useCompeticao.js'
import { useNomesLigas } from '../hooks/useNomesLigas.js'
import { useTemporada } from '../hooks/useTemporada.js'
import { limparCache } from '../lib/cache.js'
import { buscarCopa, buscarCopas, buscarJogosDeCopaDoClube } from '../lib/copas.js'
import { buscarClubes, exigir } from '../lib/dados.js'
import { buscarDisponibilidade } from '../lib/disponibilidade.js'
import { buscarArtilharia } from '../lib/gols.js'
import { buscarCalendario, buscarPausas } from '../lib/partidas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import SectionTitle from '../components/ui/SectionTitle.jsx'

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

function MeuTime({ clubeId, escalacao }) {
  const buscar = useCallback(
    async () => ({ data: await buscarDisponibilidade(escalacao.titulares.map((t) => t.jogador_id)) }),
    [escalacao],
  )
  const disponibilidade = useConsulta(buscar, { manter: true })
  const fora = disponibilidade.dados?.fora ?? new Map()

  return (
    <>
      <TrocasAutomaticas key={clubeId} clubeId={clubeId} versao={escalacao} />
      {disponibilidade.erro && !disponibilidade.dados && (
        <p className="mb-3 rounded-xl border border-amber-800 bg-amber-950/50 p-3 text-xs text-amber-300">
          Não foi possível carregar lesões e suspensões.
        </p>
      )}
      {fora.size > 0 && (
        <p className="mb-3 rounded-xl border border-red-800 bg-red-950/50 p-3 text-xs text-red-300">
          Há titular indisponível nesta escalação. O sistema refaz o time antes do próximo jogo.
        </p>
      )}
      <p className="mb-3 rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs text-slate-400">
        Escalação automática: os 11 melhores por posição são escolhidos antes de cada jogo.
      </p>
      {escalacao.titulares.length === 0 ? (
        <Vazio>A escalação ainda não foi gerada. Ela aparece antes do primeiro jogo.</Vazio>
      ) : (
        <>
          <SectionTitle className="mb-2">Formação {escalacao.formacao ?? '—'}</SectionTitle>
          <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
            {escalacao.titulares.map((t) => (
              <li key={t.slot} className={`flex items-center gap-3 p-3 ${fora.has(t.jogador_id) ? 'bg-red-950/30' : ''}`}>
                <span className="w-9 shrink-0 text-xs font-bold text-slate-400">{t.posicao_slot}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{t.jogador?.nome ?? '—'}</span>
                  <span className="text-xs text-slate-500">Posição: {t.jogador?.posicao ?? '—'}</span>
                  {fora.has(t.jogador_id) && (
                    <span className="mt-1 block">
                      <SeloFora indisponivel={fora.get(t.jogador_id)} />
                    </span>
                  )}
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
  // Aba, temporada e competição ficam no endereço (/liga?aba=jogos&temp=5&div=3&grupo=2 ou &copa=topo)
  const [busca, setBusca] = useSearchParams()
  const abaUrl = busca.get('aba') ?? 'tabela'
  const setAba = (nova) =>
    setBusca(
      (atual) => {
        const novo = new URLSearchParams(atual)
        novo.set('aba', nova)
        novo.delete('jogador')
        return novo
      },
      { replace: true },
    )
  // A rodada escolhida só vale para a competição em que foi escolhida
  const [escolha, setEscolha] = useState({ competicao: null, rodada: null })

  const buscarBase = useCallback(async () => {
    const [{ porId, meuClube }, temporadas] = await Promise.all([
      buscarClubes(usuario.id),
      supabase.from('temporadas').select('id, nome, ativa, fase').order('id', { ascending: false }).then(exigir),
    ])
    const escalacao = meuClube ? await buscarEscalacao(meuClube.id) : null
    return { data: { porId, meuClube, temporadas, escalacao } }
  }, [usuario.id])

  // Uma atualização automática que falhe não derruba a tela: ficam os dados anteriores
  const base = useConsulta(buscarBase, { manter: true })
  // Separada da base: se falhar, "Meu time" e "Notícias" continuam funcionando
  const divisoes = useConsulta(buscarDivisoes)
  const { temporada, escolher: escolherTemporada } = useTemporada(base.dados?.temporadas)
  const temporadaId = temporada?.id
  const meuClubeId = base.dados?.meuClube?.id

  // Onde o clube do usuário estava na temporada escolhida
  const buscarMinha = useCallback(async () => {
    if (!temporadaId || !meuClubeId) return { data: null }
    return supabase.from('temporada_clubes').select('nivel, grupo').eq('temporada_id', temporadaId).eq('clube_id', meuClubeId).maybeSingle()
  }, [temporadaId, meuClubeId])
  const minha = useConsulta(buscarMinha)

  const { ligas } = useNomesLigas()
  const buscarCopasDaTemporada = useCallback(async () => ({ data: temporadaId ? await buscarCopas(temporadaId) : [] }), [temporadaId])
  const copas = useConsulta(buscarCopasDaTemporada)
  // Ainda não existem copas (voltam nas Fases 2 e 3): sem dados, a aba some
  const semCopas = !copas.carregando && !copas.erro && (copas.dados ?? []).length === 0
  const aba = abaUrl === 'copas' && semCopas ? 'tabela' : abaUrl

  // Tabela, Jogos e Artilharia são só das ligas; as copas ficam na aba Copas
  const copasNoSeletor = []
  // Onde o clube está: a temporada escolhida manda; sem ela, vale a divisão atual do clube
  const clubeAtual = base.dados?.meuClube
  const ondeEstou = minha.dados ?? (clubeAtual?.nivel ? { nivel: clubeAtual.nivel, grupo: clubeAtual.grupo } : null)
  const competicao = useCompeticao(divisoes.dados, ondeEstou, copasNoSeletor)
  const { nivel, grupo, copa } = competicao
  const variosGrupos = (competicao.divisao?.grupos ?? 1) > 1
  const copaId = copa?.id
  // Espera saber onde o clube estava, para não buscar uma liga à toa e trocar em seguida
  const pronta = Boolean(temporadaId) && nivel !== null && !minha.carregando

  const buscarDaCopa = useCallback(
    async () => ({ data: temporadaId && copaId ? await buscarCopa(temporadaId, copaId) : null }),
    [temporadaId, copaId],
  )
  const daCopa = useConsulta(buscarDaCopa)

  // Sempre filtrado por temporada + divisão + grupo, para não bater no limite de 1000 linhas
  const buscarCompeticao = useCallback(async () => {
    if (!pronta || copaId) return { data: null }
    const doGrupo = (tabela, colunas) =>
      supabase.from(tabela).select(colunas).eq('temporada_id', temporadaId).eq('nivel', nivel).eq('grupo', grupo).then(exigir)
    const [inscritos, linhas] = await Promise.all([
      doGrupo('temporada_clubes', 'clube_id, pos, resultado'),
      doGrupo('classificacao', '*'),
    ])
    // Série C: os jogos contra o outro grupo também são deste calendário (clubes do grupo como visitantes)
    const partidas = await buscarCalendario(temporadaId, nivel, grupo, variosGrupos ? inscritos.map((i) => i.clube_id) : [])
    return { data: { inscritos, linhas, partidas } }
  }, [pronta, copaId, temporadaId, nivel, grupo, variosGrupos])

  const jogos = useConsulta(buscarCompeticao)

  // Jogos de copa do clube do usuário, para "Meus jogos" (a liga filtra por nível, que a copa não tem)
  const buscarCopaDoClube = useCallback(
    async () => ({ data: temporadaId && meuClubeId && aba === 'jogos' ? await buscarJogosDeCopaDoClube(temporadaId, meuClubeId) : [] }),
    [temporadaId, meuClubeId, aba],
  )
  const jogosDeCopa = useConsulta(buscarCopaDoClube)

  // Períodos sem jogos (Data FIFA, férias), para avisar na lista de jogos
  const buscarPausasDaTemporada = useCallback(async () => ({ data: aba === 'jogos' ? await buscarPausas(temporadaId) : [] }), [aba, temporadaId])
  const pausas = useConsulta(buscarPausasDaTemporada)

  const [ordem, setOrdem] = useState('gols')
  const naArtilharia = aba === 'artilharia'
  const buscarGoleadores = useCallback(async () => {
    if (!naArtilharia || !pronta) return { data: null }
    return { data: await buscarArtilharia(temporadaId, nivel, grupo) }
  }, [naArtilharia, pronta, temporadaId, nivel, grupo])
  const goleadores = useConsulta(buscarGoleadores)

  const { recarregar: recarregarBase } = base
  const { recarregar: recarregarDivisoes } = divisoes
  const { recarregar: recarregarMinha } = minha
  const { recarregar: recarregarJogos } = jogos
  const { recarregar: recarregarJogosDeCopa } = jogosDeCopa
  const { recarregar: recarregarGoleadores } = goleadores
  const { recarregar: recarregarCopas } = copas
  const { recarregar: recarregarDaCopa } = daCopa
  const recarregar = useCallback(() => {
    recarregarBase()
    recarregarDivisoes()
    recarregarMinha()
    recarregarJogos()
    recarregarJogosDeCopa()
    recarregarGoleadores()
    recarregarCopas()
    recarregarDaCopa()
  }, [recarregarBase, recarregarDivisoes, recarregarMinha, recarregarJogos, recarregarJogosDeCopa, recarregarGoleadores, recarregarCopas, recarregarDaCopa])
  const atualizando =
    base.atualizando ||
    divisoes.atualizando ||
    minha.atualizando ||
    jogos.atualizando ||
    goleadores.atualizando ||
    copas.atualizando ||
    daCopa.atualizando

  // Temporada encerrada não muda: não precisa ficar atualizando
  const encerrada = temporada?.fase === 'encerrada'
  useEffect(() => {
    if (encerrada) return undefined
    const timer = setInterval(recarregar, 60000)
    return () => clearInterval(timer)
  }, [encerrada, recarregar])

  // Abas que mudaram de lugar: links antigos continuam funcionando
  if (aba === 'contratacoes') return <Navigate to="/mercado?aba=negociacoes&sub=concluidas" replace />
  if (aba === 'jogadores') return <Navigate to={busca.get('jogador') ? `/jogadores?jogador=${busca.get('jogador')}` : '/jogadores'} replace />

  if (base.carregando) return <Carregando />
  if (base.erro && !base.dados) return <Erro erro={base.erro} aoTentar={recarregar} />

  const { porId, meuClube, temporadas, escalacao } = base.dados
  const chave = `${temporadaId}-${nivel}-${grupo}`

  // "Atualizar" ignora o cache de 60s
  function atualizarAgora() {
    limparCache()
    recarregar()
  }

  function conteudoArtilharia() {
    if (minha.erro || goleadores.erro) return <Erro erro={minha.erro ?? goleadores.erro} aoTentar={recarregar} />
    if (goleadores.carregando || !goleadores.dados) return <Carregando />
    return <Artilharia listas={goleadores.dados} ordem={ordem} aoMudarOrdem={setOrdem} meuClubeId={meuClube?.id} />
  }

  const naCompeticao = aba === 'tabela' || aba === 'jogos' || naArtilharia
  const ativa = temporadas.find((t) => t.ativa)
  const nomeNoTopo = naCompeticao || aba === 'copas' || aba === 'playoffs' ? temporada?.nome : ativa?.nome

  function conteudoCopa() {
    if (daCopa.erro) return <Erro erro={daCopa.erro} aoTentar={recarregar} />
    if (daCopa.carregando || !daCopa.dados) return <Carregando />
    return <Copa key={copa.id} copa={copa} {...daCopa.dados} nomes={porId} meuClubeId={meuClube?.id} />
  }

  function conteudoCompeticao() {
    // Espera as copas para não mostrar uma liga antes de abrir a copa pedida no endereço
    if (divisoes.carregando || copas.carregando) return <Carregando />
    if (copas.erro) return <Erro erro={copas.erro} aoTentar={recarregar} />
    if (divisoes.erro) return <Erro erro={divisoes.erro} aoTentar={recarregar} />
    if (!competicao.divisao) return <Vazio>Nenhuma liga cadastrada.</Vazio>

    return (
      <>
        <SeletorCompeticao ligas={ligas} copas={copasNoSeletor} competicao={competicao} />
        {copa ? (
          conteudoCopa()
        ) : naArtilharia ? (
          conteudoArtilharia()
        ) : minha.erro || jogos.erro ? (
          <Erro erro={minha.erro ?? jogos.erro} aoTentar={recarregar} />
        ) : jogos.carregando || !jogos.dados ? (
          <Carregando />
        ) : aba === 'tabela' ? (
          <Classificacao encerrada={encerrada} divisao={competicao.divisao} {...jogos.dados} nomes={porId} meuClubeId={meuClube?.id} />
        ) : (
          <JogosRodadas
            partidas={jogos.dados.partidas}
            partidasDeCopa={jogosDeCopa.dados ?? []}
            pausas={pausas.dados ?? []}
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
          <p className="text-xs text-slate-500">{nomeNoTopo ?? 'Sem temporada ativa'}</p>
        </div>
        <button type="button" disabled={atualizando} onClick={atualizarAgora} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm disabled:opacity-50">
          {atualizando ? 'Atualizando…' : 'Atualizar'}
        </button>
      </div>

      <Abas
        opcoes={[
          ['tabela', 'Tabela'],
          ['jogos', 'Jogos'],
          ['playoffs', 'Playoffs'],
          ['artilharia', 'Artilharia'],
          ...(semCopas ? [] : [['copas', 'Copas']]),
          ['desfalques', 'Desfalques'],
          ['campeoes', 'Campeões'],
          ['time', 'Meu time'],
          ['noticias', 'Notícias'],
        ]}
        ativa={aba}
        aoMudar={setAba}
      />

      {naCompeticao && !temporada && <Vazio>Nenhuma temporada cadastrada.</Vazio>}
      {naCompeticao && temporada && (
        <>
          <SeletorTemporada temporadas={temporadas} temporada={temporada} aoEscolher={escolherTemporada} />
          {conteudoCompeticao()}
        </>
      )}
      {aba === 'playoffs' && temporada && (
        <>
          <SeletorTemporada temporadas={temporadas} temporada={temporada} aoEscolher={escolherTemporada} />
          {divisoes.erro ? (
            <Erro erro={divisoes.erro} aoTentar={recarregar} />
          ) : divisoes.carregando || !divisoes.dados ? (
            <Carregando />
          ) : (
            <Playoffs temporada={temporada} divisoes={divisoes.dados} nomes={porId} meuClubeId={meuClube?.id} versao={base.dados} />
          )}
        </>
      )}
      {aba === 'playoffs' && !temporada && <Vazio>Nenhuma temporada cadastrada.</Vazio>}
      {aba === 'copas' && temporada && (
        <AbaCopas
          temporadas={temporadas}
          temporada={temporada}
          aoEscolherTemporada={escolherTemporada}
          nomes={porId}
          meuClubeId={meuClube?.id}
          versao={base.dados}
        />
      )}
      {aba === 'copas' && !temporada && <Vazio>Nenhuma temporada cadastrada.</Vazio>}
      {aba === 'desfalques' && <Desfalques clubes={porId} versao={base.dados} meuClubeId={meuClube?.id} />}
      {aba === 'campeoes' && <Campeoes nomes={porId} meuClubeId={meuClube?.id} />}
      {aba === 'noticias' && <Noticias />}
      {aba === 'time' && (escalacao ? <MeuTime clubeId={meuClube.id} escalacao={escalacao} /> : <SemClube />)}
    </section>
  )
}
