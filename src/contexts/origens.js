import { createContext, useContext } from 'react'

// clubes / jogadores: Map id -> { codigo, pais }. superligas: Map clube_id -> { nome, sigla }.
// escudos: Map clube_id -> endereço da imagem. donos: Map clube_id -> apelido, só clubes com dono. atualizarEscudos: recarrega depois de trocar um.
// Vazios até carregar (ou se a carga falhar).
export const OrigensContext = createContext({ clubes: new Map(), jogadores: new Map(), superligas: new Map(), escudos: new Map(), donos: new Map(), atualizarEscudos: () => {} })

export function useOrigens() {
  return useContext(OrigensContext)
}
