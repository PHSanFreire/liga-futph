// Cores das posições por setor (estilo PES antigo): fundo, borda e texto.
// GK dourado, defesa azul, meio verde, ataque vermelho; código desconhecido = cinza neutro.
// Os valores ficam em index.css (--pos-*), um conjunto por tema.

const SETORES = {
  gk: { fundo: 'var(--pos-gk-fundo)', borda: 'var(--pos-gk-borda)', texto: 'var(--pos-gk-texto)' },
  defesa: { fundo: 'var(--pos-defesa-fundo)', borda: 'var(--pos-defesa-borda)', texto: 'var(--pos-defesa-texto)' },
  meio: { fundo: 'var(--pos-meio-fundo)', borda: 'var(--pos-meio-borda)', texto: 'var(--pos-meio-texto)' },
  ataque: { fundo: 'var(--pos-ataque-fundo)', borda: 'var(--pos-ataque-borda)', texto: 'var(--pos-ataque-texto)' },
  neutro: { fundo: 'var(--pos-neutro-fundo)', borda: 'var(--pos-neutro-borda)', texto: 'var(--pos-neutro-texto)' },
}

const SETOR_DA_POSICAO = {
  GK: 'gk',
  CB: 'defesa',
  LB: 'defesa',
  RB: 'defesa',
  LWB: 'defesa',
  RWB: 'defesa',
  SW: 'defesa',
  CDM: 'meio',
  CM: 'meio',
  CAM: 'meio',
  LM: 'meio',
  RM: 'meio',
  DM: 'meio',
  AM: 'meio',
  ST: 'ataque',
  CF: 'ataque',
  SS: 'ataque',
  LW: 'ataque',
  RW: 'ataque',
}

const NOMES = {
  GK: 'Goleiro',
  CB: 'Zagueiro',
  LB: 'Lateral esquerdo',
  RB: 'Lateral direito',
  LWB: 'Ala esquerdo',
  RWB: 'Ala direito',
  SW: 'Líbero',
  CDM: 'Volante',
  CM: 'Meio-campo',
  CAM: 'Meia ofensivo',
  LM: 'Meia esquerda',
  RM: 'Meia direita',
  LW: 'Ponta esquerda',
  RW: 'Ponta direita',
  ST: 'Centroavante',
  CF: 'Atacante',
  SS: 'Segundo atacante',
}

// "LW" -> "Ponta esquerda" (código desconhecido volta como veio)
export const nomeDaPosicao = (pos) => NOMES[String(pos ?? '').trim().toUpperCase()] ?? String(pos ?? '')

// 'gk' | 'defesa' | 'meio' | 'ataque' | 'neutro'
export const setorDaPosicao = (pos) => SETOR_DA_POSICAO[String(pos ?? '').trim().toUpperCase()] ?? 'neutro'

// Todas as posições de um setor: ['CB', 'LB', ...]
export const posicoesDoSetor = (setor) => Object.keys(SETOR_DA_POSICAO).filter((p) => SETOR_DA_POSICAO[p] === setor)

// As 12 posições usadas no jogo, na ordem do campo
export const ORDEM_POSICOES = ['GK', 'RB', 'CB', 'LB', 'CDM', 'CM', 'CAM', 'RM', 'LM', 'RW', 'LW', 'ST']

// Filtro de posições em texto: "RB,CB" = faz todas; "RB|CB" = qualquer uma; nome de setor (links antigos) = qualquer uma do setor
export function lerPosicoes(texto) {
  const doSetor = posicoesDoSetor(texto)
  const pedidas = doSetor.length ? doSetor : String(texto ?? '').split(/[,|]/)
  return { lista: ORDEM_POSICOES.filter((p) => pedidas.includes(p)), todas: !doSetor.length && !String(texto ?? '').includes('|') }
}
export const escreverPosicoes = (lista, todas) => lista.join(todas ? ',' : '|')

// Cores { fundo, borda, texto } da posição; fallback cinza.
export function corPosicao(pos) {
  return SETORES[setorDaPosicao(pos)]
}
