import { setorDaPosicao } from './posicao.js'

// Campo livre: o dono arrasta o jogador e a função dele sai do lugar onde parou.
// x e y em % do campo (y = 0 é o gol adversário). Só devolve posições que o simulador conhece.
export const LIMITES = { x: [8, 92], y: [8, 78] }
const LADO = 27 // até aqui é lateral; o resto é centro
const Y_SEGUNDO_ATACANTE = 27 // o mesmo valor está em salvar_escalacao_livre

export function posicaoNoLugar(x, y) {
  const esquerda = x <= LADO
  const direita = x >= 100 - LADO
  if (esquerda || direita) {
    const l = esquerda ? 'L' : 'R'
    return `${l}${y >= 55 ? 'B' : y >= 30 ? 'M' : 'W'}`
  }
  if (y >= 60) return 'CB'
  if (y >= 47) return 'CDM'
  if (y >= 36) return 'CM'
  return y >= 18 ? 'CAM' : 'ST'
}

// O FC 27 não tem segundo atacante: meia ofensivo bem adiantado ganha esse nome na tela (no jogo conta como CAM)
export const funcaoNoCampo = (pos, y) => (pos === 'CAM' && y < Y_SEGUNDO_ATACANTE ? 'SS' : pos)

const contar = (posicoes, setor) => posicoes.filter((p) => setorDaPosicao(p) === setor).length

// Mensagem do que está fora do limite, ou null. As mesmas regras de salvar_escalacao_livre
export function erroDoDesenho(slots) {
  const [d, m, a] = ['defesa', 'meio', 'ataque'].map((s) => contar(slots, s))
  if (d < 3 || d > 5) return 'Use de 3 a 5 defensores.'
  if (m < 2 || m > 6) return 'Use de 2 a 6 jogadores no meio.'
  if (a < 1 || a > 4) return 'Use de 1 a 4 atacantes.'
  return null
}

// "4-3-3" contado pelo setor de cada um; segundo atacante entra como atacante
export function nomeDoDesenho(slots, campo) {
  const funcoes = slots.map((p, i) => funcaoNoCampo(p, campo[i][1]))
  return ['defesa', 'meio', 'ataque'].map((s) => contar(funcoes, s)).filter(Boolean).join('-')
}

// Põe cada titular no ponto guardado para o slot dele
export const posicionarLivre = (campo, titulares) => titulares.map((t) => ({ ...t, x: campo[t.slot - 1][0], y: campo[t.slot - 1][1] }))
