import { createContext, useContext } from 'react'

export const LigaContext = createContext({ hoje: null, falhou: false, versao: 0, tempo: null, atualizar: async () => {}, recarregarTudo: async () => {} })

// hoje: data atual da liga ("aaaa-mm-dd") ou null enquanto não carregou
// versao: sobe 1 a cada novo dia da liga ou recarregarTudo() (as consultas se recarregam sozinhas)
// tempo: resposta de liga_tempo() (ritmo e próximo dia), para saber a hora real dos jogos (components/HoraReal.jsx)
// atualizar(): confere a data no banco agora
// recarregarTudo(): limpa o cache e recarrega todas as consultas abertas
export function useLiga() {
  return useContext(LigaContext)
}
