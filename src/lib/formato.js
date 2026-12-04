const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

// Moeda fictícia da liga (sufixo provisório)
export function moeda(valor) {
  if (valor === null || valor === undefined) return '—'
  return `${numero.format(Number(valor))} ₵`
}

// "2026-12-31" -> "31/12/2026" (sem passar por Date, para não mudar o dia pelo fuso)
export function data(iso) {
  if (!iso) return '—'
  const [ano, mes, dia] = iso.slice(0, 10).split('-')
  return `${dia}/${mes}/${ano}`
}
