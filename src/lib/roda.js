// Desenho comum das rodas ovais (Competições e Início): viewBox 340 x 450, tudo calculado em volta do centro
export const CX = 170
export const CY = 225

// Uma cor só por superliga, a do emblema dela
const CORES = { 1: '#c2243d', 2: '#0a7a9e', 4: '#8f1220', 5: '#2b62c9', 6: '#c2470c', 7: '#6d35c9', 8: '#0d7f42', 9: '#155e75' }
export const corDaLiga = (superligaId) => CORES[superligaId] ?? '#0d7f42'
// Misturado com o fundo e o texto do tema: serve no claro e no escuro
export const suave = (cor, quanto = 24) => `color-mix(in oklab, ${cor} ${quanto}%, var(--color-slate-900))`
export const letra = (cor) => `color-mix(in oklab, ${cor} 45%, var(--color-slate-100))`

// Graus a partir do topo, no sentido do relógio
export const xy = ([rx, ry], graus) => {
  const t = (graus * Math.PI) / 180
  return [CX + rx * Math.sin(t), CY - ry * Math.cos(t)]
}
export const ponto = (raios, graus) => xy(raios, graus).map((v) => v.toFixed(2)).join(' ')
export const arco = (raios, de, ate) => `A${raios[0]} ${raios[1]} 0 0 ${ate > de ? 1 : 0} ${ponto(raios, ate)}`
export const fatia = (fora, dentro, a, b) => `M${ponto(fora, a)}${arco(fora, a, b)}L${ponto(dentro, b)}${arco(dentro, b, a)}Z`

// Divide a oval em fatias, a primeira centrada no topo: [[de, ate]].
// pesos: o comprimento de cada uma em relação às outras
export function dividir(raios, pesos) {
  const passos = 720
  const soma = [0]
  for (let i = 1; i <= passos; i += 1) {
    const [a, b] = [xy(raios, ((i - 1) * 360) / passos), xy(raios, (i * 360) / passos)]
    soma.push(soma[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1]))
  }
  const total = soma[passos]
  const grausEm = (d) => {
    const alvo = ((d % total) + total) % total
    const i = soma.findIndex((s) => s >= alvo)
    return ((i * 360) / passos) + (d < 0 ? -360 : 0)
  }
  const unidade = total / pesos.reduce((s, p) => s + p, 0)
  let onde = (-pesos[0] / 2) * unidade
  return pesos.map((p) => {
    const de = onde
    onde += p * unidade
    return [grausEm(de), grausEm(onde)]
  })
}
