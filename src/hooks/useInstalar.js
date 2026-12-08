import { useEffect, useSyncExternalStore } from 'react'
import { assinarInstalacao, ehIos, eventoGuardado, instalarApp, jaInstalado } from '../lib/instalar.js'

const CHAVE_DICA_IOS = 'futph-dica-ios'
export const DICA_IOS = 'Toque em Compartilhar e depois em Adicionar à Tela de Início'

// Só há o que instalar quando o navegador entregou o evento e o app ainda roda numa aba comum
export function useInstalar() {
  const evento = useSyncExternalStore(assinarInstalacao, eventoGuardado)
  return { podeInstalar: Boolean(evento) && !jaInstalado(), instalar: instalarApp }
}

// iOS: mostra a dica de instalação uma única vez
export function useDicaIos(avisar) {
  useEffect(() => {
    if (!ehIos() || jaInstalado()) return
    try {
      if (localStorage.getItem(CHAVE_DICA_IOS)) return
      localStorage.setItem(CHAVE_DICA_IOS, '1')
    } catch {
      return // sem armazenamento não dá para lembrar que já mostrou: melhor não insistir
    }
    avisar(DICA_IOS)
  }, [avisar])
}
