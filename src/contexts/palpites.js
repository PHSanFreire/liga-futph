import { createContext, useContext } from 'react'

export const PalpitesContext = createContext({ meuClubeId: null, escolhas: [], cupom: {}, feitas: 0, escolher: () => {}, apostou: () => {} })

// cupom: { [partida]: { jogo, palpite, odd } }; escolhas: a lista ainda aberta, com a odd mais nova
// escolher(jogo, palpite, odd): marca, troca ou desmarca; feitas: sobe 1 a cada aposta confirmada (apostou())
export function usePalpites() {
  return useContext(PalpitesContext)
}
