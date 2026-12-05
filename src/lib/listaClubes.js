import { comCache } from './cache.js'
import { buscarCopasDecididas } from './copas.js'
import { exigir } from './dados.js'
import { buscarNomesLigas, mapaDeLigas } from './nomes.js'
import { supabase } from './supabase.js'
import { buscarTitulos } from './titulos.js'

async function buscar() {
  const [clubes, ranking, titulos, copas, ligas] = await Promise.all([
    supabase
      .from('clubes')
      .select('id, nome, saldo, rating, grupo, ligas_reais(nome), perfis!dono_id(apelido)')
      .order('rating', { ascending: false })
      .order('nome')
      .then(exigir),
    // A posição vem pronta do banco (empate de rating divide a mesma posição)
    supabase.from('clubes_ranking').select('clube_id, pos_rating, nivel').then(exigir),
    buscarTitulos(),
    buscarCopasDecididas(),
    buscarNomesLigas(),
  ])
  const nomeLiga = mapaDeLigas(ligas)
  const porClube = new Map(ranking.map((r) => [r.clube_id, r]))
  const totalTitulos = new Map()
  // Títulos de liga e de copa (vice não conta)
  for (const id of [...titulos.map((t) => t.clube_id), ...copas.map((c) => c.campeao_id)]) {
    totalTitulos.set(id, (totalTitulos.get(id) ?? 0) + 1)
  }

  return clubes.map((c) => ({
    ...c,
    pos: porClube.get(c.id)?.pos_rating,
    nivel: porClube.get(c.id)?.nivel,
    titulos: totalTitulos.get(c.id) ?? 0,
    liga: nomeLiga(porClube.get(c.id)?.nivel, c.grupo),
  }))
}

export async function buscarListaClubes() {
  return { data: await comCache('clubes', buscar) }
}
