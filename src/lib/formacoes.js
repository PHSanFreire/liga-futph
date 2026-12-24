// Mapa formação -> linhas do campo (da defesa para o ataque, sem o goleiro).
// Cada número é a quantidade de jogadores da linha; a soma é sempre 10.
export const FORMACOES = {
  '4-3-3': [4, 3, 3],
  '4-4-2': [4, 4, 2],
  '4-2-3-1': [4, 2, 3, 1],
  '3-5-2': [3, 5, 2],
  '3-4-3': [3, 4, 3],
  '4-1-4-1': [4, 1, 4, 1],
  '5-3-2': [5, 3, 2],
  '5-4-1': [5, 4, 1],
  '4-3-2-1': [4, 3, 2, 1],
  '4-5-1': [4, 5, 1],
}

// Posição horizontal (%) conforme quantos jogadores há na linha
const X_POR_QTD = {
  1: [50],
  2: [34, 66],
  3: [22, 50, 78],
  4: [13, 37, 63, 87],
  5: [9, 29.5, 50, 70.5, 91],
}

// Profundidade da posição: quanto maior, mais perto do gol adversário
const PROFUNDIDADE = {
  GK: -1,
  SW: 1,
  CB: 1,
  LB: 1.1,
  RB: 1.1,
  LWB: 1.6,
  RWB: 1.6,
  CDM: 2,
  DM: 2,
  CM: 3,
  LM: 3.2,
  RM: 3.2,
  CAM: 4,
  AM: 4,
  LW: 5,
  RW: 5,
  SS: 5.2,
  CF: 5.5,
  ST: 6,
}

const chave = (pos) => String(pos ?? '').trim().toUpperCase()
const profundidade = (pos) => PROFUNDIDADE[chave(pos)] ?? 3

// Lado do jogador na linha: 0 esquerda, 1 centro, 2 direita
function lado(pos) {
  const p = chave(pos)
  if (['LB', 'LWB', 'LM', 'LW'].includes(p)) return 0
  if (['RB', 'RWB', 'RM', 'RW'].includes(p)) return 2
  return 1
}

// Sem formação conhecida (ou com soma errada): conta defensores, meias e atacantes pelos próprios jogadores
function linhasPeloElenco(campo) {
  const conta = [0, 0, 0]
  for (const t of campo) {
    const d = profundidade(t.posicao_slot)
    conta[d < 2 ? 0 : d < 4.5 ? 1 : 2] += 1
  }
  return conta.filter((n) => n > 0)
}

export function linhasDaFormacao(formacao, qtdCampo) {
  const mapeada = FORMACOES[String(formacao ?? '').trim()]
  if (mapeada) return mapeada
  const numeros = String(formacao ?? '')
    .split('-')
    .map((n) => Number(n))
  if (numeros.length >= 2 && numeros.every((n) => Number.isInteger(n) && n > 0) && numeros.reduce((a, b) => a + b, 0) === qtdCampo) {
    return numeros
  }
  return null
}

// Três no meio da linha: o que joga mais recuado ou mais adiantado que os outros dois fica no centro
function centralizarDiferente(trio) {
  const [a, b, c] = [...trio].sort((p, q) => profundidade(p.posicao_slot) - profundidade(q.posicao_slot) || p.slot - q.slot)
  const [pa, pb, pc] = [a, b, c].map((t) => profundidade(t.posicao_slot))
  if (pa < pb && pb === pc) return [b, a, c]
  if (pa === pb && pb < pc) return [a, c, b]
  return [a, b, c]
}

// Esquerda, centro e direita da linha
function ordenarLinha(linha) {
  const doLado = (l) => linha.filter((t) => lado(t.posicao_slot) === l).sort((a, b) => a.slot - b.slot)
  const centro = doLado(1)
  return [...doLado(0), ...(centro.length === 3 ? centralizarDiferente(centro) : centro), ...doLado(2)]
}

// % do campo por ponto de profundidade; com quatro linhas ou mais sobra menos espaço entre elas
const recuoPara = (linhas) => (linhas > 3 ? 3 : 7)

// titulares: [{ slot, posicao_slot, ... }] com 11 jogadores. Devolve a mesma lista com { x, y } em %.
// O goleiro fica embaixo; as demais linhas sobem até o ataque. Dentro da linha, volante recua e meia ofensivo adianta.
export function posicionarTitulares(formacao, titulares) {
  const goleiro = titulares.find((t) => chave(t.posicao_slot) === 'GK') ?? null
  const campo = titulares
    .filter((t) => t !== goleiro)
    .sort((a, b) => profundidade(a.posicao_slot) - profundidade(b.posicao_slot) || a.slot - b.slot)

  const linhas = linhasDaFormacao(formacao, campo.length) ?? linhasPeloElenco(campo)
  const total = linhas.reduce((a, b) => a + b, 0)
  // Garantia final: se as linhas não fecham com os jogadores, põe tudo numa linha só por segurança
  const usar = total === campo.length ? linhas : [campo.length]

  const resultado = []
  if (goleiro) resultado.push({ ...goleiro, x: 50, y: 89 })

  const passo = usar.length > 1 ? 56 / (usar.length - 1) : 0
  let inicio = 0
  usar.forEach((qtd, i) => {
    const y = usar.length > 1 ? 70 - i * passo : 50
    const linha = ordenarLinha(campo.slice(inicio, inicio + qtd))
    const media = linha.reduce((soma, t) => soma + profundidade(t.posicao_slot), 0) / qtd
    const xs = X_POR_QTD[qtd] ?? linha.map((_, k) => ((k + 1) * 100) / (qtd + 1))
    linha.forEach((t, k) => resultado.push({ ...t, x: xs[k], y: y - (profundidade(t.posicao_slot) - media) * recuoPara(usar.length) }))
    inicio += qtd
  })
  return resultado
}
