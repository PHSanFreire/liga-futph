const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

// Moeda fictícia da liga (sufixo provisório)
export function moeda(valor) {
  if (valor === null || valor === undefined || valor === '') return '—'
  return `${numero.format(Number(valor))} ₵`
}

// Valor abreviado: "430M ₵", "1,43B ₵", "9,5M ₵", "850K ₵". Corta em vez de arredondar, para nunca mostrar mais do que tem
export function moedaCurta(valor) {
  if (valor === null || valor === undefined || valor === '') return '—'
  const v = Number(valor)
  const [divisor, letra, casas] = Math.abs(v) >= 1e9 ? [1e9, 'B', 2] : Math.abs(v) >= 1e7 ? [1e6, 'M', 0] : Math.abs(v) >= 1e6 ? [1e6, 'M', 1] : Math.abs(v) >= 1e3 ? [1e3, 'K', 0] : [1, '', 0]
  return `${numero.format(Math.trunc((v / divisor) * 10 ** casas) / 10 ** casas)}${letra} ₵`
}

const rotulosLancamento = {
  compra_jogador: 'Compra',
  venda_jogador: 'Venda',
  imposto_transferencia: 'Imposto',
  taxa_emprestimo: 'Empréstimo',
  obra_estadio: 'Obra no estádio',
  salario: 'Salários',
  saldo_inicial: 'Caixa inicial',
  ajuste_admin: 'Ajuste do admin',
  bilheteria: 'Bilheteria',
  direitos_tv: 'Direitos de TV',
  patrocinio: 'Patrocínio',
  premio: 'Prêmio de partida',
  premio_final: 'Prêmio de competição',
  taxa_inscricao: 'Inscrição',
  manutencao: 'Manutenção',
  staff: 'Comissão técnica',
  staff_multa: 'Multa e rescisão da comissão',
  rescisao_jogador: 'Rescisão de jogador',
  leilao_clube: 'Leilão de clube',
  luvas: 'Luvas',
  imposto_luxo: 'Imposto de luxo',
  imposto_caixa: 'Imposto sobre dinheiro parado',
  fundo_solidariedade: 'Fundo de solidariedade',
  emprestimo_emergencia: 'Empréstimo de emergência',
  pagamento_emprestimo: 'Pagamento do empréstimo de emergência',
  multa_fair_play: 'Multa do fair play',
  rake_entrada: 'Entrada de rake',
  rake_correcao: 'Correção de rake',
}

// Campo "tipo" de lancamentos; tipo desconhecido aparece como veio do banco
export function rotuloLancamento(tipo) {
  return rotulosLancamento[tipo] ?? tipo
}

// "2026-12-31" -> "31/12/2026" (sem passar por Date, para não mudar o dia pelo fuso)
export function data(iso) {
  if (!iso) return '—'
  const [ano, mes, dia] = iso.slice(0, 10).split('-')
  return `${dia}/${mes}/${ano}`
}

// "2026-12-31" -> "31/12/26"
export const dataCurta = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}` : '—')

// Texto de situação de uma proposta em disputa (agente livre ou jogador de clube-máquina), sem prazo em tempo real
export function textoAgenteLivre(status, dataLiga, hoje) {
  if (status === 'pendente') {
    // Dias da liga desde o envio; sem as datas, trata como enviada hoje
    const dias = dataLiga && hoje ? Math.max(0, diasEntre(dataLiga.slice(0, 10), hoje.slice(0, 10))) : 0
    // O dia da decisão é sorteado e fica escondido: só o limite fixo é informado
    if (dias === 0) return 'Em disputa · enviada hoje · resposta em até 30 dias da liga'
    return `Em disputa · há ${dias} ${dias === 1 ? 'dia' : 'dias'} · resposta em até 30 dias da liga`
  }
  if (status === 'aceita') return 'Contratado'
  return 'Outro clube foi escolhido ou o jogador recusou'
}

// "2027-02-06T18:00:00+00:00" -> "06/02/27 15:00" (dd/mm/aa, horário da Bahia)
export function dataHoraCurta(instante) {
  if (!instante) return '—'
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Bahia',
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
      .formatToParts(new Date(instante))
      .map((x) => [x.type, x.value]),
  )
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`
}

// Data e hora completas do banco -> "dd/mm/aaaa" no fuso do aparelho
export function dataLocal(instante) {
  if (!instante) return '—'
  return new Date(instante).toLocaleDateString('pt-BR')
}

// protegidoAte e hojeLiga são datas da liga. Sem saber a data de hoje, considera protegido.
export function estaProtegido(protegidoAte, hojeLiga) {
  return Boolean(protegidoAte) && (!hojeLiga || hojeLiga < protegidoAte)
}

// 1 mês de contrato = 28 dias da liga; 1 ano = 12 meses
export const DIAS_POR_MES = 28

export const AVISO_SALARIO = 'Salário por mês, cobrado na virada do mês da liga'

export function mesesDeDias(dias) {
  return Math.round(Number(dias) / DIAS_POR_MES)
}

// 756 -> "2 anos e 3 meses"
export function formatarPrazo(dias) {
  const d = Number(dias)
  if (d <= 0) return 'vencido'
  if (d < DIAS_POR_MES) return 'menos de 1 mês'
  const total = mesesDeDias(d)
  const anos = Math.floor(total / 12)
  const meses = total % 12
  const partes = []
  if (anos) partes.push(`${anos} ${anos === 1 ? 'ano' : 'anos'}`)
  if (meses) partes.push(`${meses} ${meses === 1 ? 'mês' : 'meses'}`)
  return partes.join(' e ')
}

// Contrato vai até o fim da temporada (31/12): "termina em 31/12/2028 (Temporada 2028)". hoje é a data da liga (pode ser null)
export function textoContrato(fim, hoje) {
  if (!fim) return '—'
  if (hoje && diasEntre(hoje, fim) <= 0) return `terminou em ${data(fim)} (vencido)`
  const fimDeTemporada = String(fim).slice(5, 10) === '12-31'
  return `termina em ${data(fim)}${fimDeTemporada ? ` (Temporada ${String(fim).slice(0, 4)})` : ''}`
}

// "contrato até 31/12/2028 (Temporada 2028)"; vazio se não houver data
export function textoFimContrato(fim) {
  if (!fim) return ''
  const ano = String(fim).slice(0, 4)
  return `contrato até ${data(fim)}${String(fim).slice(5, 10) === '12-31' ? ` (Temporada ${ano})` : ''}`
}

// Opções de contrato por temporada: 1 = até o fim da temporada atual (31/12 do ano da liga).
// n de 1 a 5; hoje = data da liga "aaaa-mm-dd".
export const MAX_TEMPORADAS = 5
export const TEMPORADAS_PADRAO = '3' // esta temporada e mais duas

// Primeira opção liberada (fim depois de "apos"); a padrão se estiver liberada
export function temporadaInicial(hoje, apos) {
  const livres = opcoesTemporada(hoje).filter((o) => !apos || o.fim > apos)
  if (livres.length === 0) return null
  return String(livres.find((o) => String(o.n) === TEMPORADAS_PADRAO)?.n ?? livres[0].n)
}
export function opcoesTemporada(hoje) {
  const ano0 = Number(String(hoje).slice(0, 4))
  return Array.from({ length: MAX_TEMPORADAS }, (_, i) => {
    const ano = ano0 + i
    const fim = `${ano}-12-31`
    return { n: i + 1, ano, fim, rotulo: `${i === 0 ? 'Só esta temporada' : `${i + 1} temporadas, contando esta`} (até ${data(fim)})` }
  })
}

// Fim de empréstimo, com o prazo que falta
export function textoRetorno(fim, hoje) {
  if (!fim) return '—'
  if (!hoje) return `em ${data(fim)}`
  return `em ${data(fim)} (prazo: ${formatarPrazo(diasEntre(hoje, fim))})`
}

export function textoProtecao(protegidoAte, hoje) {
  if (!hoje) return `Protegido até ${data(protegidoAte)}`
  const dias = diasEntre(hoje, protegidoAte)
  return `Protegido por ${dias < DIAS_POR_MES ? '' : 'mais '}${formatarPrazo(dias)}`
}

// Dias entre duas datas "aaaa-mm-dd" (Date.parse trata as duas como UTC)
export function diasEntre(de, ate) {
  return Math.round((Date.parse(ate) - Date.parse(de)) / 86400000)
}

const formatoMes = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })

// "2026-08" -> "Agosto de 2026"
export function nomeMes(mes) {
  const texto = formatoMes.format(new Date(`${mes}-01T00:00:00Z`))
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export function somarDias(iso, dias) {
  return new Date(Date.parse(iso) + dias * 86400000).toISOString().slice(0, 10)
}

// Mesmo dia no mês seguinte; se não existir (31/01), o último dia do mês, como no banco
export function somarMes(iso) {
  const [ano, mes, dia] = iso.slice(0, 10).split('-').map(Number)
  const ultimo = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate()
  return new Date(Date.UTC(ano, mes, Math.min(dia, ultimo))).toISOString().slice(0, 10)
}

export function tempoRestante(expiraEm, agora) {
  const minutos = Math.floor((new Date(expiraEm).getTime() - agora) / 60000)
  const dias = Math.floor(minutos / 1440)
  const horas = Math.floor((minutos % 1440) / 60)
  if (dias > 0) return `${dias}d ${horas}h`
  if (horas > 0) return `${horas}h ${minutos % 60}min`
  return `${Math.max(minutos, 0)}min`
}

const formatoRake = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 4 })

// Quantidade de rake: "123,4"
export function qtdRake(valor) {
  if (valor === null || valor === undefined || valor === '') return '—'
  return formatoRake.format(Number(valor))
}

// Variação em %: "+1,25%" / "-0,8%"
export function variacaoPct(valor) {
  const n = Number(valor ?? 0)
  return `${n > 0 ? '+' : ''}${numero.format(n)}%`
}

// Data e hora do banco -> "06/12/2026 14:30" no fuso do aparelho
export function dataHoraLocal(instante) {
  if (!instante) return '—'
  return new Date(instante).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}
