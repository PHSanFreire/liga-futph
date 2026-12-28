import { comCache } from './cache.js'
import { comCaixa } from './caixa.js'
import { buscarCopasDecididas } from './copas.js'
import { exigir } from './dados.js'
import { buscarSuperligas, textoSuperligaSerie } from './superligas.js'
import { supabase } from './supabase.js'
import { buscarEmBlocos } from './partidas.js'
import { buscarTitulos } from './titulos.js'

async function buscar() {
  const [clubes, ranking, titulos, copas, superligas, caixas] = await Promise.all([
    supabase
      .from('clubes')
      .select('id, nome, rating, superliga_id, ligas_reais(nome), perfis!dono_id(apelido)')
      .order('rating', { ascending: false })
      .order('nome')
      .then(exigir),
    // A posição vem pronta do banco (empate de rating divide a mesma posição)
    supabase.from('clubes_ranking').select('clube_id, pos_rating, nivel').then(exigir),
    buscarTitulos(),
    buscarCopasDecididas(),
    buscarSuperligas(),
    supabase.rpc('clubes_caixa').then(exigir),
  ])
  const superligaPorId = new Map(superligas.map((s) => [s.id, s]))
  const porClube = new Map(ranking.map((r) => [r.clube_id, r]))
  const totalTitulos = new Map()
  // Títulos de liga e de copa (vice não conta)
  for (const id of [...titulos.map((t) => t.clube_id), ...copas.map((c) => c.campeao_id)]) {
    totalTitulos.set(id, (totalTitulos.get(id) ?? 0) + 1)
  }

  return comCaixa(clubes, caixas).map((c) => ({
    ...c,
    pos: porClube.get(c.id)?.pos_rating,
    nivel: porClube.get(c.id)?.nivel,
    titulos: totalTitulos.get(c.id) ?? 0,
    liga: textoSuperligaSerie(superligaPorId.get(c.superliga_id), porClube.get(c.id)?.nivel),
  }))
}

export async function buscarListaClubes() {
  return { data: await comCache('clubes', buscar) }
}

// Valor do elenco por clube (soma do valor dos jogadores com contrato ativo): Map clube_id -> total.
// Uma leitura em blocos de elenco_atual, somada no aparelho; não é uma consulta por clube.
export function buscarValoresDeElenco() {
  return comCache('valores-elenco', async () => {
    const linhas = await buscarEmBlocos(() => supabase.from('elenco_atual').select('id, clube_id, valor').order('id'))
    const totais = new Map()
    for (const j of linhas) totais.set(j.clube_id, (totais.get(j.clube_id) ?? 0) + Number(j.valor ?? 0))
    return totais
  })
}
