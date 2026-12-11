import { comCache } from './cache.js'
import { exigir } from './dados.js'
import { buscarEmBlocos } from './partidas.js'
import { supabase } from './supabase.js'

// Gols de UMA partida, em ordem de minuto
export function buscarGols(partidaId) {
  return comCache(`gols-${partidaId}`, async () =>
    exigir(
      await supabase
        .from('gols_detalhe')
        .select('id, minuto, clube_id, jogador, assistente')
        .eq('partida_id', partidaId)
        .order('minuto')
        .order('id'),
    ),
  )
}

const colunas = 'jogador_id, jogador, posicao, clube_id, clube, gols, assistencias'

// Top 20 de uma série. A view não tem superliga: o filtro é pelos clubes dela.
// principal: 'gols' ou 'assistencias'
function top20(temporadaId, nivel, clubeIds, principal, desempate) {
  return supabase
    .from('artilharia_temporada')
    .select(colunas)
    .eq('temporada_id', temporadaId)
    .eq('nivel', nivel)
    .in('clube_id', clubeIds)
    .gt(principal, 0)
    .order(principal, { ascending: false })
    .order(desempate, { ascending: false })
    .order('jogador')
    .limit(20)
    .then(exigir)
}

export function buscarArtilharia(temporadaId, nivel, clubeIds) {
  if (clubeIds.length === 0) return Promise.resolve({ gols: [], assistencias: [] })
  return comCache(`artilharia-${temporadaId}-${nivel}-${clubeIds.join(',')}`, async () => {
    const [gols, assistencias] = await Promise.all([
      top20(temporadaId, nivel, clubeIds, 'gols', 'assistencias'),
      top20(temporadaId, nivel, clubeIds, 'assistencias', 'gols'),
    ])
    return { gols, assistencias }
  })
}

// Quem marcou ou deu assistência por um clube na temporada ativa
export function buscarArtilhariaDoClube(clubeId) {
  return comCache(`artilharia-clube-${clubeId}`, async () => {
    const temporada = exigir(
      await supabase.from('temporadas').select('id').eq('ativa', true).order('id', { ascending: false }).limit(1).maybeSingle(),
    )
    if (!temporada) return []
    return exigir(
      await supabase
        .from('artilharia_temporada')
        .select('jogador_id, jogador, posicao, gols, assistencias')
        .eq('temporada_id', temporada.id)
        .eq('clube_id', clubeId)
        .order('gols', { ascending: false })
        .order('assistencias', { ascending: false })
        .order('jogador'),
    )
  })
}

export function buscarCarreira(jogadorId) {
  return comCache(`carreira-${jogadorId}`, async () =>
    exigir(await supabase.from('artilharia_carreira').select('gols, assistencias').eq('jogador_id', jogadorId).maybeSingle()),
  )
}

// Numa temporada de 30 rodadas o artilheiro passa folgado disso; cortar quem fez menos
// evita baixar centenas de jogadores por temporada
const MINIMO_DE_ARTILHEIRO = 5

// Artilheiro(s) da Divisão 1 de cada temporada pedida: Map temporada_id -> linhas empatadas no topo
export function buscarArtilheirosD1(temporadaIds) {
  if (temporadaIds.length === 0) return Promise.resolve(new Map())

  return comCache(`artilheiros-d1-${temporadaIds.join(',')}`, async () => {
    const linhas = await buscarEmBlocos(
      () =>
        supabase
          .from('artilharia_temporada')
          .select('temporada_id, grupo, jogador_id, jogador, gols')
          .eq('nivel', 1)
          .in('temporada_id', temporadaIds)
          .gte('gols', MINIMO_DE_ARTILHEIRO)
          .order('temporada_id', { ascending: false })
          .order('gols', { ascending: false })
          .order('jogador')
          .order('jogador_id'),
      (l) => `${l.temporada_id}-${l.grupo}-${l.jogador_id}`,
    )
    // Já vêm do maior para o menor: o primeiro de cada temporada define o topo
    const topo = new Map()
    for (const linha of linhas) {
      const atual = topo.get(linha.temporada_id)
      if (!atual) topo.set(linha.temporada_id, [linha])
      else if (atual[0].gols === linha.gols) atual.push(linha)
    }
    return topo
  })
}
