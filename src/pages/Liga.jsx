import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import Abas from '../components/Abas.jsx'
import AbaCopas from '../components/AbaCopas.jsx'
import Artilharia from '../components/Artilharia.jsx'
import ArtilhariaGeral from '../components/ArtilhariaGeral.jsx'
import CampoEscalacao from '../components/CampoEscalacao.jsx'
import Campeoes from '../components/Campeoes.jsx'
import Classificacao from '../components/Classificacao.jsx'
import Desfalques from '../components/Desfalques.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import JogosRodadas from '../components/JogosRodadas.jsx'
import ListaCompeticoes from '../components/ListaCompeticoes.jsx'
import Noticias from '../components/Noticias.jsx'
import Playoffs, { ConfrontoDoPlayoff } from '../components/Playoffs.jsx'
import Regulamento from '../components/Regulamento.jsx'
import SeletorCompeticao from '../components/SeletorCompeticao.jsx'
import SeletorTemporada from '../components/SeletorTemporada.jsx'
import SemClube from '../components/SemClube.jsx'
import ComUltimaRodada from '../components/ComUltimaRodada.jsx'
import Premios from '../components/Premios.jsx'
import TrocasAutomaticas from '../components/TrocasAutomaticas.jsx'
import { useAuth } from '../contexts/auth.js'
import { useCompeticao } from '../hooks/useCompeticao.js'
import { useEnergiaElenco } from '../hooks/useEnergiaElenco.js'
import { useTemporada } from '../hooks/useTemporada.js'
import { limparCache } from '../lib/cache.js'
import { irmasDaSuperliga, tituloDaSerie } from '../lib/competicoes.js'
import { buscarCopas, buscarJogosDeCopaDoClube } from '../lib/copas.js'
import { buscarClubes, exigir } from '../lib/dados.js'
import { buscarDisponibilidade } from '../lib/disponibilidade.js'
import { buscarArtilharia } from '../lib/gols.js'
import { buscarCalendario, buscarPausas } from '../lib/partidas.js'
import { comRotuloDePlayoff } from '../lib/playoffs.js'
import { supabase } from '../lib/supabase.js'
import { buscarSuperligas } from '../lib/superligas.js'
import { useConsulta } from '../lib/useConsulta.js'

// Abas dentro da página de uma série; qualquer outra coisa é aba do topo
const abasDaSerie = ['tabela', 'jogos', 'playoffs', 'artilharia']

const ordemEmCampo = ['GK', 'LB', 'CB', 'RB', 'CM', 'LW', 'ST', 'RW']

const buscarDivisoes = () =>
  supabase.from('divisoes').select('nivel, nome, sobe_direto, sobe_playoff, cai').order('nivel')

const buscarListaDeSuperligas = async () => ({ data: await buscarSuperligas() })

async function buscarEscalacao(clubeId) {
  const [escalacao, titulares] = await Promise.all([
    supabase.from('escalacoes').select('formacao, auto').eq('clube_id', clubeId).maybeSingle().then(exigir),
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
    auto: escalacao?.auto ?? true,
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
  const energias = useEnergiaElenco(clubeId)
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
        {escalacao.auto
          ? 'Escalação automática: a formação e os 11 são escolhidos antes de cada jogo.'
          : 'Escalação sua: só quem não pode jogar é trocado, até voltar.'}{' '}
        <Link to="/meu-clube" className="font-medium text-emerald-400">Mudar em Meu Clube</Link>
      </p>
      {escalacao.titulares.length === 0 ? (
        <Vazio>A escalação ainda não foi gerada. Ela aparece antes do primeiro jogo.</Vazio>
      ) : (
        <>
          <CampoEscalacao key={clubeId} clubeId={clubeId} fora={fora} energias={energias} versao={escalacao} />
        </>
      )}
    </>
  )
}

export default function Liga() {
  const { usuario } = useAuth()
  // Tudo fica no endereço. /liga = lista de competições; /liga?aba=jogos&temp=5&liga=1&div=3 = uma série;
  // /liga?aba=copas&copa=champions = uma copa. Links antigos sem aba, só com liga/div, abrem a tabela.
  const [busca, setBusca] = useSearchParams()
  const abaUrl = busca.get('aba') ?? (busca.has('liga') || busca.has('div') ? 'tabela' : 'competicoes')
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
  // A rodada escolhida só vale para a série em que foi escolhida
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
  const superligas = useConsulta(buscarListaDeSuperligas)
  const { temporada, escolher: escolherTemporada } = useTemporada(base.dados?.temporadas)
  const temporadaId = temporada?.id
  const meuClubeId = base.dados?.meuClube?.id

  // Onde o clube do usuário estava na temporada escolhida
  const buscarMinha = useCallback(async () => {
    if (!temporadaId || !meuClubeId) return { data: null }
    return supabase.from('temporada_clubes').select('nivel, superliga_id').eq('temporada_id', temporadaId).eq('clube_id', meuClubeId).maybeSingle()
  }, [temporadaId, meuClubeId])
  const minha = useConsulta(buscarMinha)

  const buscarCopasDaTemporada = useCallback(async () => ({ data: temporadaId ? await buscarCopas(temporadaId) : [] }), [temporadaId])
  const copas = useConsulta(buscarCopasDaTemporada)
  // Sem copas na temporada, a página da copa volta para a lista
  const semCopas = !copas.carregando && !copas.erro && (copas.dados ?? []).length === 0
  const aba = abaUrl === 'copas' && semCopas ? 'competicoes' : abaUrl

  // Onde o clube está: a temporada escolhida manda; sem ela, vale o cadastro atual do clube
  const ondeEstou = minha.dados ?? base.dados?.meuClube ?? null
  const competicao = useCompeticao(superligas.dados, divisoes.dados, ondeEstou)
  const { superligaId, nivel } = competicao
  const chave = `${temporadaId}-${superligaId}-${nivel}`
  // Espera saber onde o clube estava, para não buscar uma série à toa e trocar em seguida
  const pronta = Boolean(temporadaId) && superligaId !== null && nivel !== null && !minha.carregando

  // Sempre filtrado por temporada + superliga + série, para não bater no limite de 1000 linhas
  const buscarCompeticao = useCallback(async () => {
    if (!pronta) return { data: null }
    const daSerie = (tabela, colunas) =>
      supabase.from(tabela).select(colunas).eq('temporada_id', temporadaId).eq('superliga_id', superligaId).eq('nivel', nivel)
    const [inscritos, linhas, partidas] = await Promise.all([
      daSerie('temporada_clubes', 'clube_id, pos, resultado').then(exigir),
      daSerie('classificacao', '*')
        .order('pontos', { ascending: false })
        .order('vitorias', { ascending: false })
        .order('saldo_gols', { ascending: false })
        .order('gols_pro', { ascending: false })
        .then(exigir),
      buscarCalendario(temporadaId, superligaId, nivel),
    ])
    // A chave impede que a série anterior apareça sob o seletor da nova
    const daChave = `${temporadaId}-${superligaId}-${nivel}`
    return { data: { chave: daChave, inscritos, linhas, partidas: comRotuloDePlayoff(partidas) } }
  }, [pronta, temporadaId, superligaId, nivel])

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
  const inscritos = jogos.dados?.chave === chave ? jogos.dados.inscritos : null
  const buscarGoleadores = useCallback(async () => {
    if (!naArtilharia || !inscritos) return { data: null }
    return { data: await buscarArtilharia(temporadaId, nivel, inscritos.map((i) => i.clube_id)) }
  }, [naArtilharia, inscritos, temporadaId, nivel])
  const goleadores = useConsulta(buscarGoleadores)

  const { recarregar: recarregarBase } = base
  const { recarregar: recarregarDivisoes } = divisoes
  const { recarregar: recarregarSuperligas } = superligas
  const { recarregar: recarregarMinha } = minha
  const { recarregar: recarregarJogos } = jogos
  const { recarregar: recarregarJogosDeCopa } = jogosDeCopa
  const { recarregar: recarregarGoleadores } = goleadores
  const { recarregar: recarregarCopas } = copas
  const recarregar = useCallback(() => {
    recarregarBase()
    recarregarDivisoes()
    recarregarSuperligas()
    recarregarMinha()
    recarregarJogos()
    recarregarJogosDeCopa()
    recarregarGoleadores()
    recarregarCopas()
  }, [recarregarBase, recarregarDivisoes, recarregarSuperligas, recarregarMinha, recarregarJogos, recarregarJogosDeCopa, recarregarGoleadores, recarregarCopas])
  const atualizando =
    base.atualizando ||
    divisoes.atualizando ||
    minha.atualizando ||
    jogos.atualizando ||
    goleadores.atualizando ||
    copas.atualizando

  // Temporada encerrada não muda: não precisa ficar atualizando
  const encerrada = temporada?.fase === 'encerrada'
  useEffect(() => {
    if (encerrada) return undefined
    const timer = setInterval(recarregar, 60000)
    return () => clearInterval(timer)
  }, [encerrada, recarregar])

  // Abas que mudaram de lugar: links antigos continuam funcionando
  if (aba === 'contratacoes') return <Navigate to="/mercado?aba=liga&sub=concluidas" replace />
  if (aba === 'jogadores') return <Navigate to={busca.get('jogador') ? `/jogadores?jogador=${busca.get('jogador')}` : '/jogadores'} replace />

  if (base.carregando) return <Carregando />
  if (base.erro && !base.dados) return <Erro erro={base.erro} aoTentar={recarregar} />

  const { porId, meuClube, temporadas, escalacao } = base.dados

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

  const naSerie = abasDaSerie.includes(aba)
  const daTemporada = naSerie || aba === 'copas' || aba === 'competicoes' || aba === 'chuteira' || aba === 'premios'
  const ativa = temporadas.find((t) => t.ativa)
  const nomeNoTopo = daTemporada ? temporada?.nome : ativa?.nome

  // A Série A não tem playoff: quem vinha dessa aba em outra série cai na tabela
  const temPlayoff = competicao.divisao?.sobe_playoff > 0
  const abaDaSerie = aba === 'playoffs' && !temPlayoff ? 'tabela' : aba

  // Sem temporada ainda dá para ver quem está em cada série (tabela zerada)
  function conteudoSemTemporada() {
    if (abaDaSerie !== 'tabela') return <Vazio>A temporada ainda não começou.</Vazio>
    const daSerie = [...porId.values()]
      .filter((c) => c.superliga_id === superligaId && c.nivel === nivel)
      .sort((a, b) => a.nome.localeCompare(b.nome))
    return (
      <>
        <p className="mb-2 text-xs text-slate-400">A temporada ainda não começou. Clubes em ordem alfabética.</p>
        <Classificacao
          divisao={competicao.divisao}
          superligaId={superligaId}
          // A posição aqui só mantém a ordem alfabética
          inscritos={daSerie.map((c, i) => ({ clube_id: c.id, pos: i + 1 }))}
          linhas={[]}
          nomes={porId}
          meuClubeId={meuClube?.id}
        />
      </>
    )
  }

  function conteudoDaSerie() {
    if (!temporada) return conteudoSemTemporada()
    if (minha.erro || jogos.erro) return <Erro erro={minha.erro ?? jogos.erro} aoTentar={recarregar} />
    if (jogos.carregando || jogos.dados?.chave !== chave) return <Carregando />
    if (naArtilharia) return conteudoArtilharia()
    const comum = { nomes: porId, meuClubeId: meuClube?.id }
    if (abaDaSerie === 'tabela') {
      return (
        <ComUltimaRodada partidas={jogos.dados.partidas.filter((p) => p.fase === 'grupos')} {...comum}>
          <Classificacao encerrada={encerrada} divisao={competicao.divisao} superligaId={superligaId} {...jogos.dados} {...comum} />
          <ConfrontoDoPlayoff className="mt-4" partidas={jogos.dados.partidas} {...comum} />
        </ComUltimaRodada>
      )
    }
    if (abaDaSerie === 'playoffs') return <Playoffs encerrada={encerrada} divisao={competicao.divisao} {...jogos.dados} {...comum} />
    return (
      <JogosRodadas
        partidas={jogos.dados.partidas}
        partidasDeCopa={jogosDeCopa.dados ?? []}
        pausas={pausas.dados ?? []}
        {...comum}
        escolhida={escolha.competicao === chave ? escolha.rodada : null}
        aoEscolher={(rodada) => setEscolha({ competicao: chave, rodada })}
      />
    )
  }

  function conteudoCompeticao() {
    const erro = superligas.erro ?? divisoes.erro
    if (erro) return <Erro erro={erro} aoTentar={recarregar} />
    if (superligas.carregando || divisoes.carregando) return <Carregando />
    if (!competicao.superliga || !competicao.divisao) return <Vazio>Nenhuma superliga cadastrada.</Vazio>

    return (
      <>
        <SeletorCompeticao
          titulo={tituloDaSerie(competicao.superliga, nivel)}
          emblema={{ tipo: 'liga', superliga: competicao.superliga.id, nivel }}
          irmas={irmasDaSuperliga({
            superliga: competicao.superliga,
            divisoes: divisoes.dados,
            copas: copas.dados ?? [],
            ativa: nivel,
            temp: busca.get('temp'),
            aba: abaDaSerie,
          })}
          temp={busca.get('temp')}
        />
        {temporada && <SeletorTemporada temporadas={temporadas} temporada={temporada} aoEscolher={escolherTemporada} />}
        <Abas
          opcoes={[
            ['tabela', 'Tabela'],
            ['jogos', 'Jogos'],
            ...(temPlayoff ? [['playoffs', 'Playoffs']] : []),
            ['artilharia', 'Artilharia'],
          ]}
          ativa={abaDaSerie}
          aoMudar={setAba}
        />
        {conteudoDaSerie()}
      </>
    )
  }

  function conteudoLista() {
    const erro = superligas.erro ?? divisoes.erro ?? copas.erro
    if (erro) return <Erro erro={erro} aoTentar={recarregar} />
    if (superligas.carregando || divisoes.carregando || copas.carregando || minha.carregando) return <Carregando />
    return (
      <>
        {temporada && <SeletorTemporada temporadas={temporadas} temporada={temporada} aoEscolher={escolherTemporada} />}
        <ListaCompeticoes
          superligas={superligas.dados ?? []}
          divisoes={divisoes.dados ?? []}
          copas={copas.dados ?? []}
          ondeEstou={ondeEstou}
          meuClubeId={meuClube?.id}
          temp={busca.get('temp')}
        />
      </>
    )
  }

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Competições</h2>
          <p className="text-xs text-slate-500">{nomeNoTopo ?? 'Sem temporada ativa'}</p>
        </div>
        <button type="button" disabled={atualizando} onClick={atualizarAgora} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm disabled:opacity-50">
          {atualizando ? 'Atualizando…' : 'Atualizar'}
        </button>
      </div>

      {/* Dentro de uma série ou copa vale o "Todas as competições" do topo dela */}
      {!naSerie && aba !== 'copas' && (
        <Abas
          opcoes={[
            ['competicoes', 'Competições'],
            ['chuteira', 'Artilharia'],
            ['premios', 'Prêmios'],
            ['campeoes', 'Campeões'],
            ['desfalques', 'Desfalques'],
            ['regulamento', 'Regulamento'],
            ['time', 'Meu time'],
            ['noticias', 'Notícias'],
          ]}
          ativa={aba}
          aoMudar={setAba}
        />
      )}

      {aba === 'competicoes' && conteudoLista()}
      {naSerie && conteudoCompeticao()}
      {aba === 'chuteira' &&
        (temporada ? (
          <>
            <SeletorTemporada temporadas={temporadas} temporada={temporada} aoEscolher={escolherTemporada} />
            <ArtilhariaGeral temporadaId={temporada.id} superligas={superligas.dados ?? []} meuClubeId={meuClube?.id} versao={base.dados} />
          </>
        ) : (
          <Vazio>A temporada ainda não começou.</Vazio>
        ))}
      {aba === 'premios' &&
        (temporada ? (
          <>
            <SeletorTemporada temporadas={temporadas} temporada={temporada} aoEscolher={escolherTemporada} />
            <Premios key={temporada.id} temporadaId={temporada.id} superligas={superligas.dados ?? []} meuClubeId={meuClube?.id} versao={base.dados} />
          </>
        ) : (
          <Vazio>A temporada ainda não começou.</Vazio>
        ))}
      {aba === 'copas' && temporada && (
        superligas.carregando || divisoes.carregando ? (
          <Carregando />
        ) : (
          <AbaCopas
            temporadas={temporadas}
            temporada={temporada}
            aoEscolherTemporada={escolherTemporada}
            superligas={superligas.dados ?? []}
            divisoes={divisoes.dados ?? []}
            superligaId={superligaId}
            nomes={porId}
            meuClubeId={meuClube?.id}
            versao={base.dados}
          />
        )
      )}
      {aba === 'copas' && !temporada && <Vazio>Nenhuma temporada cadastrada.</Vazio>}
      {aba === 'desfalques' && <Desfalques clubes={porId} versao={base.dados} meuClubeId={meuClube?.id} />}
      {aba === 'campeoes' &&
        (superligas.carregando || divisoes.carregando ? (
          <Carregando />
        ) : (
          <Campeoes
            superligas={superligas.dados ?? []}
            superligaId={superligaId}
            aoEscolherSuperliga={competicao.escolherSuperliga}
            nomes={porId}
            meuClubeId={meuClube?.id}
          />
        ))}
      {aba === 'noticias' && <Noticias />}
      {aba === 'regulamento' && <Regulamento />}
      {aba === 'time' && (escalacao ? <MeuTime clubeId={meuClube.id} escalacao={escalacao} /> : <SemClube />)}
    </section>
  )
}
