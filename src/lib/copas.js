import { comCache } from './cache.js'
import { exigir } from './dados.js'
import { buscarEmBlocos, colunasDoCartao, jogada } from './partidas.js'
import { supabase } from './supabase.js'

const ORDEM = ['aberta', 'topo', 'meio', 'base']
const ordenar = (copas) => [...copas].sort((a, b) => ORDEM.indexOf(a.codigo) - ORDEM.indexOf(b.codigo))

const colunasDaCopa = 'id, temporada_id, codigo, nome, etapa_atual, etapas, qual_por_grupo, finalizada, campeao_id, vice_id'

const rotulos = {
  grupos: 'Fase de grupos',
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

// Copas encerradas de todas as temporadas (4 por temporada)
export function buscarCopasDecididas() {
  return comCache('copas-decididas', async () =>
    ordenar(
      await buscarEmBlocos(() =>
        supabase
          .from('copas')
          .select('id, temporada_id, codigo, nome, campeao_id, vice_id')
          .eq('finalizada', true)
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

// jogos: só os do clube nesta copa, em ordem de data. posGrupo: posição na fase de grupos
function situacao(copa, clubeId, jogos, posGrupo) {
  if (copa.finalizada && copa.campeao_id === clubeId) return 'Campeão'
  if (copa.finalizada && copa.vice_id === clubeId) return 'Vice-campeão'

  const ultimo = jogos.filter((p) => p.etapa !== 'grupos').at(-1)
  if (ultimo) {
    const etapa = rotuloEtapa(ultimo.etapa)
    if (ultimo.status === 'agendada') return `Disputa: ${etapa}`
    return vencedor(ultimo) === clubeId ? `Classificado (${etapa})` : `Eliminado: ${etapa}`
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
        situacao: situacao(copa, clubeId, jogos, linhas.find((l) => l.copa_id === copa.id)?.pos),
      }
    })

  return { atuais, historico }
}

// Texto "Copa Aberta · Oitavas" para jogos de copa em listas que misturam competições
export async function comRotuloDeCopa(partidas) {
  const ids = [...new Set(partidas.map((p) => p.copa_id).filter(Boolean))]
  if (ids.length === 0) return partidas
  const copas = exigir(await supabase.from('copas').select('id, nome').in('id', ids))
  const nomes = new Map(copas.map((c) => [c.id, c.nome]))
  return partidas.map((p) => (p.copa_id ? { ...p, rotulo: `${nomes.get(p.copa_id) ?? 'Copa'} · ${rotuloEtapa(p.etapa)}` } : p))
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
