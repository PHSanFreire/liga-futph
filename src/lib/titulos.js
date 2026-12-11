import { comCache } from './cache.js'
import { buscarEmBlocos } from './partidas.js'
import { supabase } from './supabase.js'

// Todos os títulos de todas as temporadas (usado na lista de clubes e em Campeões).
// Em blocos porque cresce 18 linhas por temporada e um dia passa de 1000.
// São 6 campeões por série em cada temporada: a linha é identificada pelo clube.
export function buscarTitulos() {
  return comCache('titulos', () =>
    buscarEmBlocos(
      () =>
        supabase
          .from('titulos_clubes')
          .select('clube_id, temporada_id, temporada, nivel')
          .order('temporada_id', { ascending: false })
          .order('nivel')
          .order('clube_id'),
      (t) => `${t.temporada_id}-${t.clube_id}`,
    ),
  )
}

// Vice-campeões da Série A: um por superliga em cada temporada encerrada
export function buscarVices() {
  return comCache('vices', () =>
    buscarEmBlocos(
      () =>
        supabase
          .from('temporada_clubes')
          .select('temporada_id, clube_id, superliga_id')
          .eq('nivel', 1)
          .eq('pos', 2)
          .order('temporada_id', { ascending: false })
          .order('clube_id'),
      (v) => `${v.temporada_id}-${v.clube_id}`,
    ),
  )
}
