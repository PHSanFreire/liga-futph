// [campo no banco, rótulo de jogador de linha, rótulo de goleiro]
const atributos = [
  ['ritmo', 'Ritmo', 'Mergulho'],
  ['finalizacao', 'Finalização', 'Manejo'],
  ['passe', 'Passe', 'Chute'],
  ['drible', 'Drible', 'Reflexos'],
  ['defesa', 'Defesa', 'Velocidade'],
  ['fisico', 'Físico', 'Posicionamento'],
]

// Recebe o jogador e devolve os seis atributos com o rótulo certo para a posição dele
export function atributosDoJogador(jogador) {
  const goleiro = jogador.posicao === 'GK'
  return atributos.map(([campo, linha, goleiroRotulo]) => ({
    campo,
    rotulo: goleiro ? goleiroRotulo : linha,
    valor: jogador[campo],
  }))
}
