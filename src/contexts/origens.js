import { createContext, useContext } from 'react'

// clubes / jogadores: Map id -> { codigo, pais }. Vazios até carregar (ou se a carga falhar).
export const OrigensContext = createContext({ clubes: new Map(), jogadores: new Map() })

export function useOrigens() {
  return useContext(OrigensContext)
}
