// Cor da energia (0 a 100), mudando aos poucos: verde, amarelo, laranja, vermelho e preto.
// Os pontos seguem o simulador: até 92 não perde nada; perto de 50 o rendimento já caiu tudo o que pode.
const PONTOS = [
  [92, [34, 197, 94]],
  [84, [234, 179, 8]],
  [74, [249, 115, 22]],
  [62, [239, 68, 68]],
  [47, [12, 12, 14]],
]

export function corDaEnergia(valor) {
  const acima = PONTOS.findLast(([v]) => v >= valor)
  const abaixo = PONTOS.find(([v]) => v < valor)
  if (!acima) return `rgb(${PONTOS[0][1].join(' ')})`
  if (!abaixo) return `rgb(${PONTOS.at(-1)[1].join(' ')})`
  const parte = (acima[0] - valor) / (acima[0] - abaixo[0])
  return `rgb(${acima[1].map((c, i) => Math.round(c + (abaixo[1][i] - c) * parte)).join(' ')})`
}
