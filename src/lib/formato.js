const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

// Moeda fictícia da liga (sufixo provisório)
export function moeda(valor) {
  if (valor === null || valor === undefined || valor === '') return '—'
  return `${numero.format(Number(valor))} ₵`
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

// O banco compara datas com current_date, que é em UTC
export function estaProtegido(protegidoAte) {
  return Boolean(protegidoAte) && new Date().toISOString().slice(0, 10) < protegidoAte
}

export function tempoRestante(expiraEm, agora) {
  const minutos = Math.floor((new Date(expiraEm).getTime() - agora) / 60000)
  const dias = Math.floor(minutos / 1440)
  const horas = Math.floor((minutos % 1440) / 60)
  if (dias > 0) return `${dias}d ${horas}h`
  if (horas > 0) return `${horas}h ${minutos % 60}min`
  return `${Math.max(minutos, 0)}min`
}
