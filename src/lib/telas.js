import { buscarClubes, buscarParametros, exigir } from './dados.js'
import { buscarDisponibilidade } from './disponibilidade.js'
import { adiantar } from './cache.js'
import { buscarCopas } from './copas.js'
import { buscarEscalacaoDoClube } from './escalacao.js'
import { buscarInicio } from './inicio.js'
import { buscarOpinioes } from './opiniao.js'
import { buscarPausas } from './partidas.js'
import { buscarSerie } from './serie.js'
import { supabase } from './supabase.js'
import { buscarSuperligas, buscarVagas } from './superligas.js'

// Dados das quatro telas com roda. Ficam aqui, fora das telas, para serem buscados antes de a pessoa chegar nelas

// Jogadores do meu clube que estão emprestados a outros
async function buscarCedidos(clubeId) {
  const originais = exigir(
    await supabase
      .from('contratos')
      .select('jogador_id, jogadores(nome, posicao, nota)')
      .eq('clube_id', clubeId)
      .eq('status', 'emprestado'),
  )
  if (originais.length === 0) return []

  const emprestimos = exigir(
    await supabase
      .from('contratos')
      .select('jogador_id, clube_id, fim')
      .eq('tipo', 'emprestimo')
      .eq('status', 'ativo')
      .in('jogador_id', originais.map((c) => c.jogador_id)),
  )
  const porJogador = new Map(emprestimos.map((e) => [e.jogador_id, e]))

  return originais
    .map((c) => ({
      id: c.jogador_id,
      ...c.jogadores,
      destinoId: porJogador.get(c.jogador_id)?.clube_id,
      retorno: porJogador.get(c.jogador_id)?.fim,
    }))
    .sort((a, b) => b.nota - a.nota || a.nome.localeCompare(b.nome))
}

export async function buscarMeuClube(usuarioId) {
  const [{ meuClube, porId }, parametros] = await Promise.all([buscarClubes(usuarioId), buscarParametros()])
  if (!meuClube) return { meuClube, porId, parametros, elenco: [], cedidos: [], disponibilidade: null, opiniao: null, emprestar: new Set(), aVenda: new Map() }

  const doElenco = async () => {
    const elenco = exigir(await supabase.from('elenco_atual').select('*').eq('clube_id', meuClube.id).order('nota', { ascending: false }).order('nome'))
    // Se a leitura de lesões falhar, o resto da tela continua funcionando
    return [elenco, await buscarDisponibilidade(elenco.map((j) => j.id)).catch(() => null)]
  }
  const [[elenco, disponibilidade], cedidos, vendas, emprestimos, opiniao] = await Promise.all([
    doElenco(),
    buscarCedidos(meuClube.id),
    // Se falharem, só não mostram as etiquetas "À venda" e da fase
    supabase.from('jogadores_a_venda').select('jogador_id, minimo').eq('clube_id', meuClube.id),
    supabase.from('jogadores_para_emprestar').select('jogador_id').eq('clube_id', meuClube.id),
    buscarOpinioes().catch(() => null),
  ])
  return {
    meuClube,
    porId,
    parametros,
    elenco,
    cedidos,
    disponibilidade,
    opiniao,
    emprestar: new Set((emprestimos.data ?? []).map((v) => v.jogador_id)),
    aVenda: new Map((vendas.data ?? []).map((v) => [v.jogador_id, v.minimo])),
  }
}

export async function buscarMercado(usuarioId) {
  const [{ clubes, porId, meuClube }, parametros, ligas, superligas] = await Promise.all([
    buscarClubes(usuarioId),
    buscarParametros(),
    supabase.from('ligas_reais').select('id, nome, mercado_aberto').order('nome').then(exigir),
    buscarSuperligas(), // em cache: não refaz a consulta
  ])

  let emprestados = 0
  if (meuClube) {
    const { count, error } = await supabase
      .from('elenco_atual')
      .select('id', { count: 'exact', head: true })
      .eq('clube_id', meuClube.id)
      .eq('contrato_tipo', 'emprestimo')
    if (error) throw error
    emprestados = count ?? 0
  }

  return {
    clubes,
    porId,
    meuClube,
    parametros,
    ligas,
    superligas,
    emprestados,
    mercadoAberto: Boolean(ligas.find((l) => l.id === meuClube?.liga_real_id)?.mercado_aberto),
  }
}

const ordemEmCampo = ['GK', 'LB', 'CB', 'RB', 'CM', 'LW', 'ST', 'RW']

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

export async function buscarLiga(usuarioId) {
  const [{ porId, meuClube }, temporadas] = await Promise.all([
    buscarClubes(usuarioId),
    supabase.from('temporadas').select('id, nome, ativa, fase, inicio').order('id', { ascending: false }).then(exigir),
  ])
  const escalacao = meuClube ? await buscarEscalacao(meuClube.id) : null
  return { porId, meuClube, temporadas, escalacao }
}

export const buscarDivisoes = () => supabase.from('divisoes').select('nivel, nome, sobe_direto, sobe_playoff, cai').order('nivel')

export const buscarOndeEstava = (temporadaId, clubeId) =>
  supabase.from('temporada_clubes').select('nivel, superliga_id').eq('temporada_id', temporadaId).eq('clube_id', clubeId).maybeSingle()

export async function buscarSerieDoPainel(temporadaId, superligaId, nivel) {
  const [serie, pausas] = await Promise.all([buscarSerie(temporadaId, superligaId, nivel), buscarPausas(temporadaId).catch(() => [])])
  return { ...serie, pausas }
}

export const buscarHumor = () => supabase.rpc('humor_elenco')
export const buscarEnergia = (clubeId) => supabase.rpc('energia_elenco', { p_clube: clubeId })
export const buscarBaseDoClube = (clubeId) => supabase.rpc('base_clube', { p_clube: clubeId })
export const buscarStaff = (clubeId) => supabase.rpc('staff_clube', { p_clube: clubeId })
export const buscarJanela = () => supabase.rpc('mercado_janela')
export const buscarNoticiasDaSerie = (superligaId, nivel) => supabase.rpc('noticias_competicao', { p_superliga: superligaId, p_nivel: nivel, p_imprensa: true })

// Chaves do cache: a tela e o adiantamento precisam usar a mesma
export const chaves = {
  inicio: 'tela-inicio',
  meuClube: 'tela-meu-clube',
  mercado: 'tela-mercado',
  liga: 'tela-liga',
  divisoes: 'divisoes',
  superligas: 'lista-superligas',
  humor: 'humor',
  janela: 'janela',
  minha: (temporadaId, clubeId) => `minha-${temporadaId}-${clubeId}`,
  copas: (temporadaId) => `copas-${temporadaId}`,
  serie: (temporadaId, superligaId, nivel) => `serie-${temporadaId}-${superligaId}-${nivel}`,
  noticias: (superligaId, nivel, copaId) => `noticias-${copaId ? `copa-${copaId}` : `${superligaId}-${nivel}`}`,
  escalacao: (clubeId, editar) => `escalacao-${clubeId}-${editar}`,
  energia: (clubeId) => `energia-${clubeId}`,
  base: (clubeId) => `base-${clubeId}`,
  staff: (clubeId) => `staff-${clubeId}`,
}

const emData = (busca) => async () => ({ data: await busca() })

// Busca as telas com roda antes de a pessoa chegar nelas. O que já está guardado não é refeito; falha é ignorada
// (a tela busca de novo quando abrir)
export async function adiantarTelas(usuarioId) {
  const [liga] = await Promise.all([
    adiantar(chaves.liga, emData(() => buscarLiga(usuarioId))),
    adiantar(chaves.meuClube, emData(() => buscarMeuClube(usuarioId))),
    adiantar(chaves.divisoes, buscarDivisoes),
    adiantar(chaves.superligas, emData(buscarSuperligas)),
  ])
  if (!liga) return
  const { meuClube, temporadas } = liga
  const temporada = temporadas.find((t) => t.ativa) ?? temporadas[0]
  await Promise.all([
    adiantar(chaves.mercado, emData(() => buscarMercado(usuarioId))),
    adiantar(chaves.inicio, emData(() => buscarInicio(usuarioId))),
    adiantar(chaves.janela, buscarJanela),
    buscarVagas().catch(() => null),
    temporada && adiantar(chaves.copas(temporada.id), emData(() => buscarCopas(temporada.id))),
    ...(meuClube
      ? [
          adiantar(chaves.escalacao(meuClube.id, true), emData(() => buscarEscalacaoDoClube(meuClube.id, true))),
          adiantar(chaves.humor, buscarHumor),
          adiantar(chaves.energia(meuClube.id), () => buscarEnergia(meuClube.id)),
          adiantar(chaves.base(meuClube.id), () => buscarBaseDoClube(meuClube.id)),
          adiantar(chaves.staff(meuClube.id), () => buscarStaff(meuClube.id)),
          temporada && adiantar(chaves.minha(temporada.id, meuClube.id), () => buscarOndeEstava(temporada.id, meuClube.id)),
          ...(meuClube.nivel
            ? [
                adiantar(chaves.noticias(meuClube.superliga_id, meuClube.nivel), () => buscarNoticiasDaSerie(meuClube.superliga_id, meuClube.nivel)),
                temporada && adiantar(chaves.serie(temporada.id, meuClube.superliga_id, meuClube.nivel), emData(() => buscarSerieDoPainel(temporada.id, meuClube.superliga_id, meuClube.nivel))),
              ]
            : []),
        ]
      : []),
  ])
}
