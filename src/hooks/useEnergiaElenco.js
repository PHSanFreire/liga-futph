import { useCallback, useMemo } from 'react'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

// Energia e participação na temporada de cada jogador do clube (RPC energia_elenco): Map jogador_id -> linha.
// Vazio enquanto carrega ou se falhar: o elenco continua aparecendo sem esses números.
export function useEnergiaElenco(clubeId) {
  const buscar = useCallback(async () => (clubeId ? supabase.rpc('energia_elenco', { p_clube: clubeId }) : { data: [] }), [clubeId])
  const { dados } = useConsulta(buscar, { manter: true })
  return useMemo(() => new Map((dados ?? []).map((l) => [l.jogador_id, l])), [dados])
}

// Linha "Jogos: 11 (6 titular)" para o cartão do jogador
export const textoDeJogos = (uso) => (uso ? [['Jogos', uso.jogos ? `${uso.jogos} (${uso.titular} titular)` : '0']] : [])
