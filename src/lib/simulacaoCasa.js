// Simulação do caixa da casa: muitos apostadores, muitas apostas, com as odds de verdade da rodada.
// A chance real de cada resultado é 1 / (odd × (1 + margem)).
export const PESSOAS = 1000

// pernas: 1 = simples; 3 = múltipla de 3 jogos. Cada um aposta sempre 1 rake, em palpites sorteados.
export function simular(jogos, margemPct, apostas, pernas) {
  const desconto = 1 + Number(margemPct) / 100
  let noLucro = 0
  let pago = 0
  let melhor = -Infinity
  for (let p = 0; p < PESSOAS; p++) {
    let recebido = 0
    for (let a = 0; a < apostas; a++) {
      let odd = 1
      let ganhou = true
      for (let k = 0; k < pernas; k++) {
        const odds = jogos[Math.floor(Math.random() * jogos.length)].odds
        const o = Number(odds[Math.floor(Math.random() * 3)])
        odd *= o
        if (Math.random() >= 1 / (o * desconto)) {
          ganhou = false
          break
        }
      }
      if (ganhou) recebido += odd
    }
    pago += recebido
    if (recebido > apostas) noLucro += 1
    melhor = Math.max(melhor, recebido - apostas)
  }
  const apostado = PESSOAS * apostas
  return { apostas, noLucro: (noLucro / PESSOAS) * 100, casa: ((apostado - pago) / apostado) * 100, melhor }
}
