import { exigir } from './dados.js'
import { diasEntre } from './formato.js'
import { supabase } from './supabase.js'

export const AMARELOS_PARA_SUSPENDER = 5

// Quem está fora e os cartões da temporada atual, só dos jogadores pedidos
export async function buscarDisponibilidade(jogadorIds) {
  if (jogadorIds.length === 0) return { fora: new Map(), cartoes: new Map() }

  const temporada = exigir(
    await supabase.from('temporadas').select('id').eq('ativa', true).order('id', { ascending: false }).limit(1).maybeSingle(),
  )
  const [indisponiveis, cartoes] = await Promise.all([
    supabase.from('indisponibilidades').select('jogador_id, motivo, jogos_restantes, gravidade, detalhe, desde, volta_em, sacrificio, evolucao, evolucao_dias').in('jogador_id', jogadorIds).then(exigir),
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

// "5 dias", "3 semanas", "4 meses"
export function textoTempo(dias) {
  const conta = (n, um, varios) => `${n} ${n === 1 ? um : varios}`
  if (dias < 14 && dias !== 7) return conta(Math.max(dias, 1), 'dia', 'dias')
  if (dias < 60) return conta(Math.round(dias / 7), 'semana', 'semanas')
  return conta(Math.round(dias / 30), 'mês', 'meses')
}

// Notícias e histórico guardam a lesão em "jogos": cada um vale 7 dias (mesma conta do banco, _lesao_volta)
export const tempoDaLesao = (jogos) => textoTempo(Number(jogos) * 7)

// Dias até voltar. Lesão tem data (volta_em); suspensão é contada em jogos, um por semana só para ordenar
export const diasFora = (i, hoje) => (i.volta_em && hoje ? diasEntre(hoje, i.volta_em) : i.jogos_restantes * 7)

// Última semana da lesão: não está 100%, mas o dono pode pôr para jogar no sacrifício (jogar_no_sacrificio e salvar_escalacao no banco)
const DIAS_EM_DUVIDA = 7
export const emDuvida = (i, hoje) => Boolean(i?.motivo === 'lesao' && i.volta_em && hoje && diasFora(i, hoje) <= DIAS_EM_DUVIDA)

export function textoFora(i, hoje) {
  if (i.motivo !== 'lesao') return `Suspenso (${textoJogos(i.jogos_restantes)})`
  if (emDuvida(i, hoje)) return i.sacrificio ? 'Joga no sacrifício' : 'Não está 100%'
  return `Previsão: ${textoTempo(diasFora(i, hoje))}`
}

// O prazo é previsão: a última mudança dele, se houve
export function textoEvolucao(i) {
  if (i.motivo !== 'lesao' || !i.evolucao) return null
  const dias = textoTempo(Math.abs(i.evolucao_dias))
  return { melhora: `Recuperação acima do esperado: ${dias} a menos`, atraso: `Recuperação mais lenta: ${dias} a mais`, recaida: `Teve uma recaída: ${dias} a mais` }[i.evolucao] ?? null
}

// Notícia de lesão: a nova diz quanto tempo fora; a de evolução, quanto falta agora. valor: em semanas
export function textoDaNoticia(motivo, valor) {
  const evolucao = /^(Recupera|Recaída)/.test(motivo ?? '')
  return { texto: `${evolucao ? 'volta em' : 'fora por'} cerca de ${tempoDaLesao(valor)}`, boa: /acima do esperado/.test(motivo ?? '') }
}

const gravidades = { leve: 'Lesão leve', media: 'Lesão média', grave: 'Lesão grave', vermelho: 'Cartão vermelho', amarelos: 'Acúmulo de amarelos' }

// Por que levou o vermelho (suspensão antiga não tem)
const vermelhos = { segundo_amarelo: 'segundo amarelo', impediu_gol: 'impediu um gol', falta_violenta: 'falta violenta', agressao: 'agressão' }

export const textoGravidade = (i) => [gravidades[i.gravidade], vermelhos[i.detalhe]].filter(Boolean).join(': ')

// Contagem até a próxima suspensão: a cada 5 amarelos o jogador cumpre um jogo
export function textoAmarelos(cartoes) {
  const total = cartoes?.amarelos ?? 0
  const naSerie = total % AMARELOS_PARA_SUSPENDER
  const extra = total >= AMARELOS_PARA_SUSPENDER ? ` (${total} na temporada)` : ''
  return `${naSerie}/${AMARELOS_PARA_SUSPENDER} amarelos${extra}`
}
