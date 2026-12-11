import { createContext, useContext } from 'react'

export const LigaContext = createContext({ hoje: null, falhou: false, versao: 0, atualizar: async () => {}, recarregarTudo: async () => {} })

// hoje: data atual da liga ("aaaa-mm-dd") ou null enquanto não carregou
// versao: sobe 1 a cada novo dia da liga ou recarregarTudo() (as consultas se recarregam sozinhas)
// atualizar(): confere a data no banco agora
// recarregarTudo(): limpa o cache e recarrega todas as consultas abertas
export function useLiga() {
  return useContext(LigaContext)
}
