import { useSyncExternalStore } from 'react'

const CONSULTA = '(min-width: 1024px)' // o mesmo ponto (lg) em que a sidebar aparece

function assinar(aoMudar) {
  const m = window.matchMedia(CONSULTA)
  m.addEventListener('change', aoMudar)
  return () => m.removeEventListener('change', aoMudar)
}

// true no desktop (a partir de lg); acompanha o redimensionamento da janela
export function useTelaLarga() {
  return useSyncExternalStore(assinar, () => window.matchMedia(CONSULTA).matches, () => false)
}
