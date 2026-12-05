import { createContext, useContext } from 'react'

export const LigaContext = createContext({ hoje: null, falhou: false })

// hoje: data atual da liga ("aaaa-mm-dd") ou null enquanto não carregou
export function useLiga() {
  return useContext(LigaContext)
}
