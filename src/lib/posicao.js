// Cores das posições por setor (estilo PES antigo): fundo, borda e texto.
// GK dourado, defesa azul, meio verde, ataque vermelho; código desconhecido = cinza neutro.

const SETORES = {
  gk: { fundo: '#3a2e05', borda: '#f5c518', texto: '#ffd84a' },
  defesa: { fundo: '#0b2447', borda: '#3b82f6', texto: '#7db3ff' },
  meio: { fundo: '#0a3320', borda: '#22c55e', texto: '#6ee7a0' },
  ataque: { fundo: '#3d0f1a', borda: '#c0283f', texto: '#ff6b81' },
  neutro: { fundo: '#1e293b', borda: '#475569', texto: '#cbd5e1' },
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

// Cores { fundo, borda, texto } da posição; fallback cinza.
export function corPosicao(pos) {
  const chave = String(pos ?? '').trim().toUpperCase()
  return SETORES[SETOR_DA_POSICAO[chave] ?? 'neutro']
}
