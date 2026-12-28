import { exigir } from './dados.js'
import { buscarCalendario } from './partidas.js'
import { comRotuloDePlayoff } from './playoffs.js'
import { supabase } from './supabase.js'

// Inscritos, classificação e jogos de uma série na temporada.
// Sempre filtrado por temporada + superliga + série, para não bater no limite de 1000 linhas
export async function buscarSerie(temporadaId, superligaId, nivel) {
  const daSerie = (tabela, colunas) =>
    supabase.from(tabela).select(colunas).eq('temporada_id', temporadaId).eq('superliga_id', superligaId).eq('nivel', nivel)
  const [inscritos, linhas, partidas] = await Promise.all([
    daSerie('temporada_clubes', 'clube_id, pos, resultado').then(exigir),
    daSerie('classificacao', '*')
      .order('pontos', { ascending: false })
      .order('vitorias', { ascending: false })
      .order('saldo_gols', { ascending: false })
      .order('gols_pro', { ascending: false })
      .then(exigir),
    buscarCalendario(temporadaId, superligaId, nivel),
  ])
  return { inscritos, linhas, partidas: comRotuloDePlayoff(partidas) }
}
