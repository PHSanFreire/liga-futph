import { diasEntre } from './formato.js'

// A rotina do banco que solta os jogos (jogos_da_hora) roda a cada minuto
const VOLTA = 60 * 1000
const HORA = 60 * 60 * 1000

const formato = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Bahia', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
const partes = (instante) => Object.fromEntries(formato.formatToParts(new Date(instante)).map((x) => [x.type, x.value]))
const diaDe = (p) => `${p.day}/${p.month}`

// 18.5 -> "18h30"; de dois dias em diante, "3 dias e 4h"
function duracao(horas) {
  const minutos = Math.round(horas * 60)
  const [d, h, m] = [Math.floor(minutos / 1440), Math.floor((minutos % 1440) / 60), minutos % 60]
  if (d >= 2) return `${d} dias${h ? ` e ${h}h` : ''}`
  const inteiras = Math.floor(minutos / 60)
  return inteiras ? `${inteiras}h${m ? String(m).padStart(2, '0') : ''}` : `${m} min`
}

// Hora do jogo na liga, em horas (16h30 -> 16.5). Sem o horário, fim do dia: nessa altura todos já saíram
const relogio = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Bahia', hour: '2-digit', minute: '2-digit', hour12: false })
function horaNaLiga(hora) {
  if (!hora) return 24
  const [h, m] = relogio.format(new Date(hora)).split(':').map(Number)
  return h + m / 60
}

// Que horas são agora na liga, só a hora cheia (0 a 23), pela mesma conta de _hora_liga() no banco. Relógio parado: nulo.
// Depois das 24h, até a rotina virar o dia, fica em 23
export function horaDaLigaAgora(tempo, agora = Date.now()) {
  const porDia = Number(tempo?.horas_por_dia)
  if (!tempo?.proximo_dia_em || tempo.congelado || !(porDia > 0)) return null
  const passou = 1 - (new Date(tempo.proximo_dia_em).getTime() - agora) / (porDia * HORA)
  return Math.min(Math.max(Math.floor(passou * 24), 0), 23)
}

// O dia da liga dura horas_por_dia de verdade e o jogo sai na hora dele, em proporção: com meia hora por dia, o das 16h sai 20 min depois da virada.
// hora: agendada_para do jogo.
// tempo: resposta de liga_tempo(). Devolve { texto, parado } ou nulo se não der para saber
export function quandoDeVerdade(tempo, dia, hora, agora = Date.now()) {
  if (!tempo?.data_liga || !dia) return null
  const porDia = Number(tempo.horas_por_dia)
  const faltam = diasEntre(tempo.data_liga.slice(0, 10), dia.slice(0, 10))
  if (!(porDia > 0) || Number.isNaN(faltam)) return null
  if (tempo.congelado) return { parado: true, texto: duracao(Math.max(faltam, 0) * porDia) } // parado, o jogo sai quando o admin avança para o dia dele
  if (!tempo.proximo_dia_em) return null

  const exato = new Date(tempo.proximo_dia_em).getTime() + (faltam - 1 + horaNaLiga(hora) / 24) * porDia * HORA
  const instante = Math.ceil(exato / VOLTA) * VOLTA
  if (instante <= agora) return { parado: false, texto: 'a qualquer momento' }
  const p = partes(instante)
  const quando = diaDe(p) === diaDe(partes(agora)) ? 'hoje' : diaDe(p) === diaDe(partes(agora + 24 * HORA)) ? 'amanhã' : `${p.weekday.replace('.', '')} ${diaDe(p)}`
  return { parado: false, texto: `${quando} ${hora ? 'às' : 'até as'} ${p.hour}:${p.minute}` }
}
