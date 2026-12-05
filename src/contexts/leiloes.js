import { createContext, useContext } from 'react'

export const LeiloesContext = createContext(null)

// { leiloes, erro, carregando, atualizando, recarregar } dos leilões abertos
export function useLeiloes() {
  return useContext(LeiloesContext)
}
