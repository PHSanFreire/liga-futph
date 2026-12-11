import { createContext, useContext } from 'react'

// clubes / jogadores: Map id -> { codigo, pais }. superligas: Map clube_id -> { nome, sigla }.
// Vazios até carregar (ou se a carga falhar).
export const OrigensContext = createContext({ clubes: new Map(), jogadores: new Map(), superligas: new Map() })

export function useOrigens() {
  return useContext(OrigensContext)
}
