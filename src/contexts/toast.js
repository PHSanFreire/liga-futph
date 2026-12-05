import { createContext, useContext } from 'react'

export const ToastContext = createContext(null)

// avisar(mensagem, 'sucesso' | 'erro')
export function useToast() {
  return useContext(ToastContext)
}
