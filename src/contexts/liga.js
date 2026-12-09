import { createContext, useContext } from 'react'

export const LigaContext = createContext({ hoje: null, falhou: false, versao: 0, atualizar: async () => {} })

// hoje: data atual da liga ("aaaa-mm-dd") ou null enquanto não carregou
// versao: sobe 1 a cada novo dia da liga (as consultas se recarregam sozinhas)
// atualizar(): confere a data no banco agora
export function useLiga() {
  return useContext(LigaContext)
}
