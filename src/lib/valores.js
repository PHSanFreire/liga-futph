const multiplicadores = { k: 1e3, mil: 1e3, m: 1e6, mi: 1e6, b: 1e9, bi: 1e9 }

// Aceita "500M", "1B", "1,5 bi", "250000000" e "250.000.000". Devolve null se não entender.
export function lerValor(texto) {
  const limpo = String(texto ?? '').toLowerCase().replace(/[\s₵]/g, '')
  const partes = limpo.match(/^([\d.,]+)(mil|mi|bi|k|m|b)?$/)
  if (!partes) return null

  let [, numero, sufixo] = partes
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(numero)) numero = numero.replaceAll('.', '') // ponto de milhar
  numero = numero.replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(numero)) return null

  return Math.round(Number(numero) * (multiplicadores[sufixo] ?? 1) * 100) / 100
}

// "há 5 min"
export function tempoRelativo(instante, agora) {
  const minutos = Math.floor((agora - new Date(instante).getTime()) / 60000)
  if (minutos < 1) return 'agora'
  if (minutos < 60) return `há ${minutos} min`
  if (minutos < 1440) return `há ${Math.floor(minutos / 60)} h`
  return `há ${Math.floor(minutos / 1440)} d`
}

// "23h 04min 09s"
export function contagemRegressiva(expiraEm, agora) {
  const total = Math.max(Math.floor((new Date(expiraEm).getTime() - agora) / 1000), 0)
  const horas = Math.floor(total / 3600)
  const minutos = String(Math.floor((total % 3600) / 60)).padStart(2, '0')
  const segundos = String(total % 60).padStart(2, '0')
  return `${horas}h ${minutos}min ${segundos}s`
}
