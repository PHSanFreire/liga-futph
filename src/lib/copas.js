import { comCache } from './cache.js'
import { exigir } from './dados.js'
import { buscarEmBlocos, colunasDoCartao, jogada } from './partidas.js'
import { supabase } from './supabase.js'

const ORDEM = ['nacional', 'champions', 'continental', 'pre_champions', 'aberta', 'topo', 'meio', 'base']
const ordenar = (copas) => [...copas].sort((a, b) => ORDEM.indexOf(a.codigo) - ORDEM.indexOf(b.codigo))

const colunasDaCopa = 'id, temporada_id, codigo, nome, etapa_atual, etapas, pernas, qual_por_grupo, finalizada, campeao_id, vice_id, superliga_id'

const rotulos = {
  grupos: 'Fase de grupos',
  playoff: 'Playoff',
  previa: 'Fase prévia',
  r256: 'Fase de abertura',
  r128: 'Primeira fase',
  r64: 'Segunda fase',
  r32: 'Terceira fase',
  r16: 'Oitavas',
  qf: 'Quartas',
  sf: 'Semifinais',
  final: 'Final',
}

export const rotuloEtapa = (etapa) => rotulos[etapa] ?? etapa

// Copas continentais (Fase 3): fase de liga (etapa 'grupos', 8 rodadas) e depois mata-mata
export const ehContinental = (codigo) => codigo === 'champions' || codigo === 'continental'

// Fase de liga: até que posição vai direto às oitavas e até qual joga o playoff.
// Na Continental, 9º ao 16º pegam os 8 eliminados no playoff da Liga dos Campeões
const comPlayoff = (copa) => copa.etapas?.includes('playoff') ?? true
export const diretosNasOitavas = (copa) => (comPlayoff(copa) ? 8 : 16)
export const ultimoDoPlayoff = (copa) => (!comPlayoff(copa) || copa.codigo === 'continental' ? 16 : 24)

// Prévia da Liga dos Campeões: um clube por superliga, jogo único
export const ehPreChampions = (codigo) => codigo === 'pre_champions'

// "Liga dos Campeões · Rodada 3" (fase de liga) ou "Liga dos Campeões · Oitavas" (mata-mata)
export const rotuloDoJogoContinental = (copa, p) =>
  p.etapa === 'grupos' ? `${copa.nome} · Rodada ${p.rodada}` : `${copa.nome} · ${rotuloEtapa(p.etapa)}`

// Ranking da fase de liga (uma linha por clube, já ordenadas por pos)
export async function buscarRankingContinental(copaId) {
  return exigir(await supabase.rpc('ranking_continental', { p_copa: copaId }))
}

// Jogos da fase de liga de uma continental
export function buscarJogosFaseDeLiga(copaId) {
  return buscarEmBlocos(() =>
    supabase.from('partidas').select(colunasDoCartao).eq('copa_id', copaId).eq('etapa', 'grupos').order('agendada_para').order('id'),
  )
}

// A Copa Nacional (v2) usa nomes próprios para as etapas (r32 = 32 clubes = 16 avos)
const rotulosNacional = { previa: 'Prévia', r32: '16 avos', r16: 'Oitavas', qf: 'Quartas', sf: 'Semi', final: 'Final' }
export const rotuloEtapaDaCopa = (codigo, etapa) => (codigo === 'nacional' ? rotulosNacional[etapa] : null) ?? rotuloEtapa(etapa)

export async function buscarCopas(temporadaId) {
  return ordenar(exigir(await supabase.from('copas').select(colunasDaCopa).eq('temporada_id', temporadaId)))
}

// Tabelas dos grupos e todos os jogos de uma copa
export async function buscarCopa(temporadaId, copaId) {
  const [linhas, partidas] = await Promise.all([
    // Em blocos: a Copa Equinócio já tem 96 linhas e pode crescer
    buscarEmBlocos(
      () =>
        supabase
          .from('classificacao_copa')
          .select('grupo, pos, clube_id, jogos, vitorias, empates, derrotas, saldo_gols, pontos')
          .eq('temporada_id', temporadaId)
          .eq('copa_id', copaId)
          .order('grupo')
          .order('pos'),
      (l) => l.clube_id,
    ),
    buscarEmBlocos(() =>
      supabase.from('partidas').select(colunasDoCartao).eq('copa_id', copaId).order('agendada_para').order('id'),
    ),
  ])
  return { linhas, partidas }
}

// Copas encerradas de todas as temporadas (8 por temporada)
export function buscarCopasDecididas() {
  return comCache('copas-decididas', async () =>
    ordenar(
      await buscarEmBlocos(() =>
        supabase
          .from('copas')
          .select('id, temporada_id, codigo, nome, campeao_id, vice_id, superliga_id')
          .eq('finalizada', true)
          // A Pré-Champions acaba sem campeão
          .not('campeao_id', 'is', null)
          .order('temporada_id', { ascending: false })
          .order('id'),
      ),
    ),
  )
}

// Quem passou de um jogo de mata-mata (mesma regra do banco)
function vencedor(p) {
  if (p.status === 'cancelada') return p.mandante_id
  if (p.gols_mandante > p.gols_visitante) return p.mandante_id
  if (p.gols_mandante < p.gols_visitante) return p.visitante_id
  return p.vencedor_penaltis_id ?? p.mandante_id
}

// Quem passou de um confronto (1 ou 2 jogos do mesmo clube contra o mesmo adversário)
function vencedorDoConfronto(daEtapa, clubeId) {
  if (daEtapa.length === 1) return vencedor(daEtapa[0])
  const saldo = daEtapa.reduce((s, p) => s + (p.mandante_id === clubeId ? 1 : -1) * (p.gols_mandante - p.gols_visitante), 0)
  if (saldo !== 0) return saldo > 0 ? clubeId : null
  const penaltis = daEtapa.map((p) => p.vencedor_penaltis_id).filter(Boolean).at(-1)
  return penaltis ?? clubeId
}

// jogos: só os do clube nesta copa, em ordem de data. posGrupo: posição na fase de grupos
function situacao(copa, clubeId, jogos, posGrupo) {
  if (copa.finalizada && copa.campeao_id === clubeId) return 'Campeão'
  if (copa.finalizada && copa.vice_id === clubeId) return 'Vice-campeão'

  const ultimo = jogos.filter((p) => p.etapa !== 'grupos').at(-1)
  if (ultimo) {
    const etapa = rotuloEtapaDaCopa(copa.codigo, ultimo.etapa)
    // Ida e volta: o confronto é decidido pelo agregado, não só pelo último jogo
    const daEtapa = jogos.filter((p) => p.etapa === ultimo.etapa)
    if (daEtapa.some((p) => p.status === 'agendada')) return `Disputa: ${etapa}`
    return vencedorDoConfronto(daEtapa, clubeId) === clubeId ? `Classificado (${etapa})` : `Eliminado: ${etapa}`
  }
  if (ehContinental(copa.codigo) && posGrupo) {
    if (copa.etapa_atual === 'grupos') return `Fase de liga · ${posGrupo}º lugar`
    if (posGrupo <= diretosNasOitavas(copa)) return 'Classificado direto às oitavas'
    if (posGrupo <= ultimoDoPlayoff(copa)) return 'Foi ao playoff'
    return 'Eliminado na fase de liga'
  }
  if (posGrupo) {
    if (copa.etapa_atual === 'grupos') return `Fase de grupos · ${posGrupo}º do grupo`
    return posGrupo <= copa.qual_por_grupo ? 'Classificado para o mata-mata' : `Eliminado na fase de grupos · ${posGrupo}º do grupo`
  }
  return copa.finalizada ? 'Sem jogos' : 'Aguardando entrar'
}

// Competições do clube na temporada ativa + copas que ele decidiu em qualquer temporada
export async function buscarCopasDoClube(clubeId) {
  const [temporadas, decididas] = await Promise.all([
    supabase.from('temporadas').select('id, nome, ativa').then(exigir),
    supabase
      .from('copas')
      .select('id, temporada_id, codigo, nome, campeao_id, vice_id')
      .eq('finalizada', true)
      .or(`campeao_id.eq.${clubeId},vice_id.eq.${clubeId}`)
      .order('temporada_id', { ascending: false })
      .then(exigir),
  ])
  const nomeTemporada = new Map(temporadas.map((t) => [t.id, t.nome]))
  const historico = decididas.map((c) => ({ ...c, temporada: nomeTemporada.get(c.temporada_id) ?? '—' }))

  const ativa = temporadas.find((t) => t.ativa)
  if (!ativa) return { atuais: [], historico }

  const copas = await buscarCopas(ativa.id)
  if (copas.length === 0) return { atuais: [], historico }

  const ids = copas.map((c) => c.id)
  const [inscricoes, partidas, linhas] = await Promise.all([
    supabase.from('copa_clubes').select('copa_id').eq('clube_id', clubeId).in('copa_id', ids).then(exigir),
    supabase
      .from('partidas')
      .select(colunasDoCartao)
      .eq('temporada_id', ativa.id)
      .eq('fase', 'copa')
      .or(`mandante_id.eq.${clubeId},visitante_id.eq.${clubeId}`)
      .order('agendada_para')
      .order('id')
      .then(exigir),
    supabase.from('classificacao_copa').select('copa_id, pos').eq('temporada_id', ativa.id).eq('clube_id', clubeId).then(exigir),
  ])

  // Posição na fase de liga das continentais em que o clube está
  const posContinental = new Map()
  await Promise.all(
    copas
      .filter((c) => ehContinental(c.codigo) && inscricoes.some((i) => i.copa_id === c.id))
      .map(async (c) => {
        const linha = (await buscarRankingContinental(c.id)).find((l) => l.clube_id === clubeId)
        if (linha) posContinental.set(c.id, linha.pos)
      }),
  )

  const atuais = copas
    .filter((c) => inscricoes.some((i) => i.copa_id === c.id))
    .map((copa) => {
      const jogos = partidas.filter((p) => p.copa_id === copa.id)
      const disputados = jogos.filter(jogada)
      const saldo = (p) => (p.mandante_id === clubeId ? 1 : -1) * (p.gols_mandante - p.gols_visitante)
      return {
        ...copa,
        jogos: disputados.length,
        vitorias: disputados.filter((p) => saldo(p) > 0).length,
        empates: disputados.filter((p) => saldo(p) === 0).length,
        derrotas: disputados.filter((p) => saldo(p) < 0).length,
        situacao: situacao(copa, clubeId, jogos, posContinental.get(copa.id) ?? linhas.find((l) => l.copa_id === copa.id)?.pos),
      }
    })

  return { atuais, historico }
}

// Texto "Copa Aberta · Oitavas" para jogos de copa em listas que misturam competições
export async function comRotuloDeCopa(partidas) {
  const ids = [...new Set(partidas.map((p) => p.copa_id).filter(Boolean))]
  if (ids.length === 0) return partidas
  const copas = exigir(await supabase.from('copas').select('id, codigo, nome, etapas, pernas').in('id', ids))
  const porId = new Map(copas.map((c) => [c.id, c]))
  // "Copa Nacional · Oitavas · Ida": Ida/Volta só nas etapas de ida e volta
  const perna = (copa, p) => {
    const duplo = copa?.pernas?.[copa.etapas?.indexOf(p.etapa)] === 2
    return duplo && p.perna ? ` · ${p.perna === 1 ? 'Ida' : 'Volta'}` : ''
  }
  return partidas.map((p) => {
    if (!p.copa_id) return p
    const copa = porId.get(p.copa_id)
    if (copa && ehContinental(copa.codigo)) return { ...p, rotulo: `${rotuloDoJogoContinental(copa, p)}${p.etapa === 'grupos' ? '' : perna(copa, p)}` }
    return { ...p, rotulo: `${copa?.nome ?? 'Copa'} · ${rotuloEtapaDaCopa(copa?.codigo, p.etapa)}${perna(copa, p)}` }
  })
}

// Todos os jogos de copa de um clube na temporada (para "Meus jogos"), já com o rótulo
export async function buscarJogosDeCopaDoClube(temporadaId, clubeId) {
  const partidas = await buscarEmBlocos(() =>
    supabase
      .from('partidas')
      .select(colunasDoCartao)
      .eq('temporada_id', temporadaId)
      .not('copa_id', 'is', null)
      .or(`mandante_id.eq.${clubeId},visitante_id.eq.${clubeId}`)
      .order('agendada_para')
      .order('id'),
  )
  return comRotuloDeCopa(partidas)
}

const colunasArtilhariaCopa = 'jogador_id, jogador, posicao, clube_id, clube, gols, assistencias'

// Top 20 de uma copa, por gols e por assistências (mesmo formato da artilharia da liga)
export function buscarArtilhariaCopa(copaId) {
  const top = (primeiro, segundo) =>
    supabase
      .from('artilharia_copa')
      .select(colunasArtilhariaCopa)
      .eq('copa_id', copaId)
      .order(primeiro, { ascending: false })
      .order(segundo, { ascending: false })
      .order('jogador')
      .order('jogador_id')
      .limit(20)
      .then(exigir)
  return Promise.all([top('gols', 'assistencias'), top('assistencias', 'gols')]).then(([gols, assistencias]) => ({
    gols: gols.filter((l) => l.gols > 0),
    assistencias: assistencias.filter((l) => l.assistencias > 0),
  }))
}

// Artilheiro (o primeiro da lista) de cada copa pedida: Map copa_id -> linha. Copa sem gols fica de fora.
export async function buscarArtilheirosDasCopas(copaIds) {
  const linhas = await Promise.all(
    copaIds.map((id) =>
      supabase
        .from('artilharia_copa')
        .select(`copa_id, ${colunasArtilhariaCopa}`)
        .eq('copa_id', id)
        .gt('gols', 0)
        .order('gols', { ascending: false })
        .order('assistencias', { ascending: false })
        .order('jogador')
        .order('jogador_id')
        .limit(1)
        .then(exigir),
    ),
  )
  return new Map(linhas.flat().map((l) => [l.copa_id, l]))
}
