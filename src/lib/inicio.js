import { comRotuloDeCopa } from './copas.js'
import { buscarClubes, exigir } from './dados.js'
import { montarTabela } from './divisoes.js'
import { buscarArtilhariaGeral } from './gols.js'
import { buscarResultados, colunasDoCartao, ultimosResultados } from './partidas.js'
import { supabase } from './supabase.js'

// Cada bloco da tela inicial falha sozinho: sem ele, o resto continua aparecendo
const semQuebrar = (promessa, reserva) => promessa.catch(() => reserva)

async function buscarProximo(clubeId, hoje) {
  const jogos = exigir(
    await supabase
      .from('partidas')
      .select(colunasDoCartao)
      .eq('status', 'agendada')
      .gte('data_jogo', hoje)
      .or(`mandante_id.eq.${clubeId},visitante_id.eq.${clubeId}`)
      .order('agendada_para')
      .order('id')
      .limit(1),
  )
  return (await comRotuloDeCopa(jogos))[0] ?? null
}

async function buscarTabela(temporadaId, clube, nomes) {
  const daSerie = (tabela, colunas) =>
    supabase.from(tabela).select(colunas).eq('temporada_id', temporadaId).eq('superliga_id', clube.superliga_id).eq('nivel', clube.nivel).then(exigir)
  const [inscritos, linhas] = await Promise.all([daSerie('temporada_clubes', 'clube_id, pos, resultado'), daSerie('classificacao', '*')])
  return montarTabela(inscritos, linhas, nomes).map((l, i) => ({ ...l, posicao: i + 1 }))
}

// Tudo o que a tela inicial mostra. hoje: data da liga (nula enquanto não carregou)
export async function buscarInicio(usuarioId, hoje) {
  const [{ meuClube, porId }, temporada, destaques] = await Promise.all([
    buscarClubes(usuarioId),
    semQuebrar(supabase.from('temporadas').select('id').eq('ativa', true).order('id', { ascending: false }).limit(1).maybeSingle().then(exigir), null),
    semQuebrar(supabase.rpc('noticias_destaque', { p_limite: 10, p_tudo: true }).then(exigir), []),
  ])
  const [proximo, resultados, tabela, artilheiros] = await Promise.all([
    meuClube && hoje ? semQuebrar(buscarProximo(meuClube.id, hoje), null) : null,
    meuClube ? semQuebrar(buscarResultados(meuClube.id), []) : [],
    meuClube?.nivel && temporada ? semQuebrar(buscarTabela(temporada.id, meuClube, porId), []) : [],
    temporada ? semQuebrar(buscarArtilhariaGeral(temporada.id, 'gols'), []) : [],
  ])
  return {
    temporadaId: temporada?.id,
    meuClube,
    porId,
    destaques,
    proximo,
    resultados: meuClube ? ultimosResultados(resultados, meuClube.id) : [],
    tabela,
    artilheiros: artilheiros.slice(0, 5),
  }
}

// Cinco linhas da tabela com o meu clube no meio, sem passar das pontas
export function recorteDaTabela(tabela, clubeId, quantas = 5) {
  const meu = tabela.findIndex((l) => l.clube_id === clubeId)
  const inicio = Math.min(Math.max(meu - Math.floor(quantas / 2), 0), Math.max(tabela.length - quantas, 0))
  return tabela.slice(inicio, inicio + quantas)
}
