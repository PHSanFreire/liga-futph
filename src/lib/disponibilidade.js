import { exigir } from './dados.js'
import { supabase } from './supabase.js'

export const AMARELOS_PARA_SUSPENDER = 5

// Quem está fora e os cartões da temporada atual, só dos jogadores pedidos
export async function buscarDisponibilidade(jogadorIds) {
  if (jogadorIds.length === 0) return { fora: new Map(), cartoes: new Map() }

  const temporada = exigir(
    await supabase.from('temporadas').select('id').eq('ativa', true).order('id', { ascending: false }).limit(1).maybeSingle(),
  )
  const [indisponiveis, cartoes] = await Promise.all([
    supabase.from('indisponibilidades').select('jogador_id, motivo, jogos_restantes, gravidade, desde').in('jogador_id', jogadorIds).then(exigir),
    temporada
      ? supabase.from('cartoes').select('jogador_id, amarelos, vermelhos').eq('temporada_id', temporada.id).in('jogador_id', jogadorIds).then(exigir)
      : [],
  ])

  return {
    fora: new Map(indisponiveis.map((i) => [i.jogador_id, i])),
    cartoes: new Map(cartoes.map((c) => [c.jogador_id, c])),
  }
}

export const textoJogos = (n) => `${n} ${n === 1 ? 'jogo' : 'jogos'}`

export const textoFora = (i) => `${i.motivo === 'lesao' ? 'Lesionado' : 'Suspenso'} (${textoJogos(i.jogos_restantes)})`

const gravidades = { leve: 'Lesão leve', media: 'Lesão média', grave: 'Lesão grave', vermelho: 'Cartão vermelho', amarelos: 'Acúmulo de amarelos' }

export const textoGravidade = (i) => gravidades[i.gravidade] ?? ''

// Contagem até a próxima suspensão: a cada 5 amarelos o jogador cumpre um jogo
export function textoAmarelos(cartoes) {
  const total = cartoes?.amarelos ?? 0
  const naSerie = total % AMARELOS_PARA_SUSPENDER
  const extra = total >= AMARELOS_PARA_SUSPENDER ? ` (${total} na temporada)` : ''
  return `${naSerie}/${AMARELOS_PARA_SUSPENDER} amarelos${extra}`
}
