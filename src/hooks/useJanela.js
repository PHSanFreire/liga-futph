import { useConsulta } from '../lib/useConsulta.js'
import { buscarJanela, chaves } from '../lib/telas.js'

// Janela de transferências: { aberta, muda_em, faltam }. Nula enquanto carrega ou se falhar (o banco confere de novo no envio)
export function useJanela() {
  return useConsulta(buscarJanela, { manter: true, guardar: chaves.janela }).dados ?? null
}
