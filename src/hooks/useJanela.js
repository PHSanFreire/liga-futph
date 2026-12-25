import { useConsulta } from '../lib/useConsulta.js'
import { supabase } from '../lib/supabase.js'

const buscar = () => supabase.rpc('mercado_janela')

// Janela de transferências: { aberta, muda_em, faltam }. Nula enquanto carrega ou se falhar (o banco confere de novo no envio)
export function useJanela() {
  return useConsulta(buscar, { manter: true }).dados ?? null
}
