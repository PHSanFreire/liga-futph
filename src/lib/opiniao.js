import { comCache } from './cache.js'
import { exigir } from './dados.js'
import { textoDaNota } from './premios.js'
import { supabase } from './supabase.js'

// Opinião da comissão sobre o meu elenco (RPC opiniao_elenco): { staff: { analista, treinador, fisiologista }, jogadores: { id: dados } }
// dados: jogos, media, forma (média dos últimos 5), n5, idade, titular, fora, fez e espera (% dos minutos), opcao (nome)
export const buscarOpinioes = () => comCache('opiniao_elenco', async () => exigir(await supabase.rpc('opiniao_elenco')))

const JOGOS_MINIMOS = 3
const CANSADO = 62

// Fase do jogador pelas notas dos últimos jogos: [rótulo, classes da etiqueta]
export function fase(o) {
  if (!o) return null
  if (o.n5 < JOGOS_MINIMOS) return ['Jogou pouco', 'bg-slate-800 text-slate-300']
  if (o.forma >= 7.3) return ['Voando', 'bg-success-950 text-success-300']
  if (o.forma >= 6.85) return ['Vai bem', 'bg-success-950 text-success-300']
  if (o.forma >= 6.4) return ['Regular', 'bg-slate-800 text-slate-200']
  return ['Vai mal', 'bg-red-950 text-red-300']
}

// Analista: o desempenho, só com o que aconteceu em campo
function doAnalista(o) {
  if (o.jogos === 0) return 'Ainda não jogou nesta temporada. Não dá para avaliar.'
  if (o.n5 < JOGOS_MINIMOS) return `Só ${o.jogos} ${o.jogos === 1 ? 'jogo' : 'jogos'} na temporada. É pouco para avaliar.`
  const forma = textoDaNota(o.forma)
  const abre =
    o.forma >= 7.3 ? `Está voando: média ${forma} nos últimos ${o.n5} jogos.`
    : o.forma >= 6.85 ? `Vem bem: média ${forma} nos últimos ${o.n5} jogos.`
    : o.forma >= 6.4 ? `Regular: média ${forma} nos últimos ${o.n5} jogos.`
    : `Vem mal: média ${forma} nos últimos ${o.n5} jogos.`
  if (o.jogos <= o.n5) return abre
  const media = textoDaNota(o.media)
  const muda = o.forma - o.media
  if (muda >= 0.2) return `${abre} Está subindo: na temporada, a média é ${media}.`
  if (muda <= -0.2) return `${abre} Está caindo: na temporada, a média é ${media}.`
  return `${abre} Mantém o nível da temporada.`
}

// Treinador: o lugar dele no time
function doTreinador(o) {
  if (o.fora) return 'Está fora agora. Volto a pensar nele quando puder jogar.'
  if (o.titular) {
    if (o.opcao) return `É titular, mas ${o.opcao} está em fase melhor e rende quase o mesmo ali. Eu testaria a troca.`
    if (o.n5 >= JOGOS_MINIMOS && o.forma < 6.4) return 'É titular e está devendo, mas o banco não tem opção melhor hoje.'
    return o.n5 >= JOGOS_MINIMOS && o.forma >= 6.85 ? 'É titular e merece o lugar.' : 'É titular, e hoje ninguém do banco pede a vaga.'
  }
  if (o.opcao) return `Merece uma chance: está em fase melhor que ${o.opcao}.`
  if (o.idade <= 21 && o.fez < 15) return 'É jovem e quase não joga. Um empréstimo ou jogos menores ajudariam.'
  if (o.jogos === 0) return 'Não usei nesta temporada.'
  if (o.fez + 15 < o.espera) return 'É reserva e joga menos do que espera. Pode reclamar.'
  return 'É opção de banco.'
}

function doFisiologista(energia) {
  if (energia == null || energia >= 84) return null
  if (energia < CANSADO) return `Está com ${energia}% de energia. Eu pouparia no próximo jogo.`
  return `Está com ${energia}% de energia. Joga, mas não rende tudo.`
}

// Lista [cargo, nome, texto] do que cada um da comissão diz do jogador
export function opinioes(dados, jogadorId, energia) {
  const o = dados?.jogadores?.[jogadorId]
  if (!o) return []
  const { analista, treinador, fisiologista } = dados.staff
  const fisio = fisiologista && doFisiologista(energia)
  return [
    ['Analista', analista, analista ? doAnalista(o) : 'Seu clube está sem analista. Contrate um para avaliar o desempenho.'],
    ...(treinador ? [['Treinador', treinador, doTreinador(o)]] : []),
    ...(fisio ? [['Fisiologista', fisiologista, fisio]] : []),
  ]
}
