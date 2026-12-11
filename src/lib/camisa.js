// Preferência de número por posição do jogador (ordem de tentativa).
const PREFERIDOS = {
  GK: [1],
  RB: [2],
  RWB: [2],
  LB: [3],
  LWB: [3],
  CB: [4, 5, 15, 6],
  SW: [4, 5, 15, 6],
  CDM: [6, 8],
  DM: [6, 8],
  CM: [8, 6, 14, 16],
  CAM: [10],
  AM: [10],
  RM: [7],
  LM: [11],
  RW: [7],
  LW: [11],
  CF: [9, 19, 21],
  ST: [9, 19, 21],
  SS: [10],
}

// Número gerado por convenção, não é o número oficial do FC27.
// Recebe o elenco ativo do clube (todos, não só os titulares, para o número não mudar
// quando a escalação muda) e devolve Map jogador_id -> número da camisa.
// Quem tem a maior nota escolhe primeiro; empate de nota decide pelo id. Sem repetir número.
// Para trocar por um campo real do banco, basta substituir esta função.
export function numeroCamisa(elenco) {
  const ordem = [...(elenco ?? [])].sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0) || String(a.id).localeCompare(String(b.id), 'pt', { numeric: true }))
  const usados = new Set()
  const mapa = new Map()

  for (const jogador of ordem) {
    const lista = PREFERIDOS[String(jogador.posicao ?? '').trim().toUpperCase()] ?? []
    let numero = lista.find((n) => !usados.has(n))
    if (numero == null) {
      numero = 12
      while (usados.has(numero)) numero += 1 // 12 a 99 e, em último caso, acima
    }
    usados.add(numero)
    mapa.set(jogador.id, numero)
  }
  return mapa
}
