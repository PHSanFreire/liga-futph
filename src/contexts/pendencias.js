import { createContext, useContext } from 'react'

export const PendenciasContext = createContext({ recebidas: 0, atualizar: () => {} })

// recebidas: propostas pendentes (e ainda dentro do prazo) por jogadores do meu clube.
// atualizar(): refaz a contagem (chamar depois de aceitar, recusar ou cancelar).
export function usePendencias() {
  return useContext(PendenciasContext)
}
