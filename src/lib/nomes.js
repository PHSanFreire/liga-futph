import { comCache } from './cache.js'
import { exigir } from './dados.js'
import { supabase } from './supabase.js'

// Nome de cada liga (nivel + grupo). A hierarquia não aparece na tela.
export function buscarNomesLigas() {
  return comCache('grupos-nomes', async () =>
    exigir(await supabase.from('grupos_nomes').select('nivel, grupo, nome').order('nivel').order('grupo')),
  )
}

export function mapaDeLigas(ligas) {
  const nomes = new Map(ligas.map((l) => [`${l.nivel}-${l.grupo}`, l.nome]))
  // Nas superligas o clube não tem grupo: o nome é só o da série
  return (nivel, grupo) => nomes.get(`${nivel}-${grupo}`) ?? (nivel && !grupo ? `Série ${'ABC'[nivel - 1] ?? nivel}` : '')
}
