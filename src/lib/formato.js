// 1 -> "Grupo A", 2 -> "Grupo B"...
export function nomeGrupo(grupo) {
  return `Grupo ${String.fromCharCode(64 + grupo)}`
}

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

// Moeda fictícia da liga (sufixo provisório)
export function moeda(valor) {
  if (valor === null || valor === undefined || valor === '') return '—'
  return `${numero.format(Number(valor))} ₵`
}

const rotulosLancamento = {
  compra_jogador: 'Compra',
  venda_jogador: 'Venda',
  imposto_transferencia: 'Imposto',
  taxa_emprestimo: 'Empréstimo',
  salario: 'Salários',
  saldo_inicial: 'Caixa inicial',
  ajuste_admin: 'Ajuste do admin',
  bilheteria: 'Bilheteria',
  direitos_tv: 'Direitos de TV',
  patrocinio: 'Patrocínio',
  premio: 'Prêmio de partida',
  premio_final: 'Prêmio final da temporada',
  taxa_inscricao: 'Inscrição',
  manutencao: 'Manutenção',
  leilao_clube: 'Leilão de clube',
}

// Campo "tipo" de lancamentos; tipo desconhecido aparece como veio do banco
export function rotuloLancamento(tipo) {
  return rotulosLancamento[tipo] ?? tipo
}

// Data e hora completas do banco -> "dd/mm/aaaa hh:mm" no fuso do aparelho
export function dataHora(instante) {
  if (!instante) return '—'
  return new Date(instante).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).replace(',', '')
}

// "2026-12-31" -> "31/12/2026" (sem passar por Date, para não mudar o dia pelo fuso)
export function data(iso) {
  if (!iso) return '—'
  const [ano, mes, dia] = iso.slice(0, 10).split('-')
  return `${dia}/${mes}/${ano}`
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

// Relógio da liga: 1 dia real = 14 dias da liga
export const DIAS_LIGA_POR_DIA_REAL = 14

// 1 mês da liga = 28 dias da liga (2 dias reais); 1 ano = 12 meses
export const DIAS_POR_MES = 28

export const AVISO_SALARIO = 'Salário por mês da liga (a cada 2 dias reais)'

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

// 672 -> "2 anos (≈ 48 dias reais)"
export function formatarPrazoComReal(dias) {
  if (Number(dias) <= 0) return formatarPrazo(dias)
  const reais = Math.max(mesesDeDias(dias) * 2, 1)
  return `${formatarPrazo(dias)} (≈ ${reais} ${reais === 1 ? 'dia real' : 'dias reais'})`
}

// "termina em 05/12/2027 (faltam 1 ano)". hoje é a data da liga (pode ser null)
export function textoContrato(fim, hoje) {
  if (!fim) return '—'
  if (!hoje) return `termina em ${data(fim)}`
  const dias = diasEntre(hoje, fim)
  if (dias <= 0) return `terminou em ${data(fim)} (vencido)`
  const prazo = formatarPrazo(dias)
  return `termina em ${data(fim)} (${['1 mês', '1 ano', 'menos de 1 mês'].includes(prazo) ? 'falta' : 'faltam'} ${prazo})`
}

// Fim de empréstimo, com o equivalente em dias reais
export function textoRetorno(fim, hoje) {
  if (!fim) return '—'
  if (!hoje) return `em ${data(fim)}`
  return `em ${data(fim)} (prazo: ${formatarPrazoComReal(diasEntre(hoje, fim))})`
}

export function textoProtecao(protegidoAte, hoje) {
  if (!hoje) return `Protegido até ${data(protegidoAte)}`
  const dias = diasEntre(hoje, protegidoAte)
  return `Protegido por ${dias < DIAS_POR_MES ? '' : 'mais '}${formatarPrazoComReal(dias)}`
}

// Dias entre duas datas "aaaa-mm-dd" (Date.parse trata as duas como UTC)
export function diasEntre(de, ate) {
  return Math.round((Date.parse(ate) - Date.parse(de)) / 86400000)
}

export function somarDias(iso, dias) {
  return new Date(Date.parse(iso) + dias * 86400000).toISOString().slice(0, 10)
}

export function tempoRestante(expiraEm, agora) {
  const minutos = Math.floor((new Date(expiraEm).getTime() - agora) / 60000)
  const dias = Math.floor(minutos / 1440)
  const horas = Math.floor((minutos % 1440) / 60)
  if (dias > 0) return `${dias}d ${horas}h`
  if (horas > 0) return `${horas}h ${minutos % 60}min`
  return `${Math.max(minutos, 0)}min`
}
