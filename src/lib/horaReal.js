import { diasEntre } from './formato.js'

// A rotina do banco que anda o relógio roda a cada 5 minutos: o jogo sai na primeira volta depois da hora
const VOLTA = 5 * 60 * 1000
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

// Os jogos de um dia da liga acontecem todos juntos, quando o relógio chega nesse dia.
// tempo: resposta de liga_tempo(). Devolve { texto, parado } ou nulo se não der para saber
export function quandoDeVerdade(tempo, dia, agora = Date.now()) {
  if (!tempo?.data_liga || !dia) return null
  const porDia = Number(tempo.horas_por_dia)
  const faltam = diasEntre(tempo.data_liga.slice(0, 10), dia.slice(0, 10))
  if (!(porDia > 0) || Number.isNaN(faltam)) return null
  if (tempo.congelado) return { parado: true, texto: duracao(Math.max(faltam, 0) * porDia) }
  if (!tempo.proximo_dia_em) return null

  const exato = new Date(tempo.proximo_dia_em).getTime() + (faltam - 1) * porDia * HORA
  const instante = Math.ceil(exato / VOLTA) * VOLTA
  if (faltam <= 0 || instante <= agora) return { parado: false, texto: 'a qualquer momento' }
  const p = partes(instante)
  const quando = diaDe(p) === diaDe(partes(agora)) ? 'hoje' : diaDe(p) === diaDe(partes(agora + 24 * HORA)) ? 'amanhã' : `${p.weekday.replace('.', '')} ${diaDe(p)}`
  return { parado: false, texto: `${quando} às ${p.hour}:${p.minute}` }
}
