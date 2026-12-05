import { comCache } from './cache.js'
import { exigir } from './dados.js'
import { supabase } from './supabase.js'
import { buscarTitulos } from './titulos.js'

async function buscar() {
  const [clubes, ranking, titulos, divisoes] = await Promise.all([
    supabase
      .from('clubes')
      .select('id, nome, saldo, rating, ligas_reais(nome), perfis!dono_id(apelido)')
      .order('rating', { ascending: false })
      .order('nome')
      .then(exigir),
    // A posição vem pronta do banco (empate de rating divide a mesma posição)
    supabase.from('clubes_ranking').select('clube_id, pos_rating, nivel').then(exigir),
    buscarTitulos(),
    // Só para a busca achar pelo nome da divisão ("elite")
    supabase.from('divisoes').select('nivel, nome').then(exigir),
  ])
  const nomeDivisao = new Map(divisoes.map((d) => [d.nivel, d.nome]))
  const porClube = new Map(ranking.map((r) => [r.clube_id, r]))
  const totalTitulos = new Map()
  for (const t of titulos) totalTitulos.set(t.clube_id, (totalTitulos.get(t.clube_id) ?? 0) + 1)

  return clubes.map((c) => ({
    ...c,
    pos: porClube.get(c.id)?.pos_rating,
    nivel: porClube.get(c.id)?.nivel,
    titulos: totalTitulos.get(c.id) ?? 0,
    divisao: nomeDivisao.get(porClube.get(c.id)?.nivel),
  }))
}

export async function buscarListaClubes() {
  return { data: await comCache('clubes', buscar) }
}
