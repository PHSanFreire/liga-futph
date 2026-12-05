const VALIDADE = 60 * 1000

// Cache em memória: vale enquanto o app estiver aberto, entre uma tela e outra
const guardados = new Map() // chave -> { em, promessa }

// Chamar depois de qualquer ação que mude os dados.
// Com prefixo, apaga só as chaves que começam com ele.
export function limparCache(prefixo = '') {
  for (const chave of guardados.keys()) {
    if (chave.startsWith(prefixo)) guardados.delete(chave)
  }
}

export function comCache(chave, buscar) {
  const atual = guardados.get(chave)
  if (atual && Date.now() - atual.em <= VALIDADE) return atual.promessa

  const novo = { em: Date.now(), promessa: buscar() }
  // Erro não fica guardado: a próxima tentativa busca de novo
  novo.promessa.catch(() => {
    if (guardados.get(chave) === novo) guardados.delete(chave)
  })
  guardados.set(chave, novo)
  return novo.promessa
}
