// Desenho comum das rodas ovais (Início, Meu Clube, Competições e Mercado): viewBox 340 x 450, tudo calculado em volta do centro
export const CX = 170
export const CY = 225
// Faixa das fatias [raio na largura, raio na altura]: a mesma em todas as rodas, para uma tela alinhar com a outra
export const FORA = [156, 211]
export const DENTRO = [102, 156]
export const MEIO = [129, 183.5]
// Largura da roda: sai da altura da tela, para ela caber inteira sem rolar. 7,5rem = cabeçalho e margens; 0,7556 = proporção
export const LARGURA = 'relative mx-auto w-full max-w-[clamp(18rem,calc((100dvh-7.5rem-env(safe-area-inset-bottom))*0.7556),24rem)]'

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
