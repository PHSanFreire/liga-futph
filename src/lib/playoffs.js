import { jogada } from './partidas.js'

// Playoff de uma série: ida (perna 1, o 3º manda) e volta (perna 2, o 2º manda).
// Vence o maior agregado, sem gol fora; empate no agregado vai para os pênaltis.
// partidas: todas as da série numa temporada. Devolve null se não houver playoff.
export function montarConfronto(partidas) {
  const pernas = partidas.filter((p) => p.fase === 'playoff').sort((a, b) => a.perna - b.perna || a.id - b.id)
  if (pernas.length === 0) return null
  const ida = pernas.find((p) => p.perna === 1)
  const volta = pernas.find((p) => p.perna === 2)
  // 2º colocado = mandante da volta; 3º = mandante da ida
  const segundoId = volta ? volta.mandante_id : ida?.visitante_id ?? pernas[0].visitante_id
  const terceiroId = volta ? volta.visitante_id : ida?.mandante_id ?? pernas[0].mandante_id

  const golsDe = (clubeId) =>
    pernas.filter(jogada).reduce((total, p) => total + ((p.mandante_id === clubeId ? p.gols_mandante : p.gols_visitante) ?? 0), 0)

  const encerrado = Boolean(ida && volta && jogada(ida) && jogada(volta))
  const agregado = { segundo: golsDe(segundoId), terceiro: golsDe(terceiroId) }
  const empate = encerrado && agregado.segundo === agregado.terceiro
  const penaltisId = empate ? volta.vencedor_penaltis_id ?? null : null
  let vencedorId = null
  if (encerrado) vencedorId = empate ? penaltisId : agregado.segundo > agregado.terceiro ? segundoId : terceiroId

  return { pernas, segundoId, terceiroId, agregado, encerrado, empate, penaltisId, vencedorId }
}

// Para as listas de jogos: rótulo "Playoff · Ida/Volta" e o aviso de pênaltis só quando o
// AGREGADO empatou (nunca pelo placar de uma perna só)
export function comRotuloDePlayoff(partidas) {
  const confronto = montarConfronto(partidas)
  if (!confronto) return partidas
  return partidas.map((p) =>
    p.fase === 'playoff'
      ? { ...p, rotulo: `Playoff · ${p.perna === 1 ? 'Ida' : 'Volta'}`, vencedor_penaltis_id: p.perna === 2 ? confronto.penaltisId : null }
      : p,
  )
}
