import { comCache } from './cache.js'
import { exigir } from './dados.js'
import { supabase } from './supabase.js'

// Quantos pontos cada posição perde em cada lugar do campo: Map "LM|LW" (lugar|posição de origem) -> pontos.
// É a mesma tabela que o simulador usa. Se falhar, a tela só não mostra a perda.
const buscarPerdas = () =>
  comCache('pen_tabela', async () => {
    const linhas = exigir(await supabase.from('pen_tabela').select('slot, pos, p'))
    return new Map(linhas.map((l) => [`${l.slot}|${l.pos}`, Number(l.p)]))
  }).catch(() => new Map())

// Escalação titular + elenco do clube. Só leitura das tabelas que o app já usa.
// elenco: elenco_atual (inclui atributos para a ficha). Titular que não esteja no elenco
// (ex.: emprestado) vem da tabela jogadores, só com nome, posição e nota.
export async function buscarEscalacaoDoClube(clubeId) {
  const [escalacao, titulares, elenco, perdas] = await Promise.all([
    supabase.from('escalacoes').select('formacao').eq('clube_id', clubeId).maybeSingle().then(exigir),
    supabase.from('escalacao_jogadores').select('slot, jogador_id, posicao_slot').eq('clube_id', clubeId).order('slot').then(exigir),
    supabase.from('elenco_atual').select('*').eq('clube_id', clubeId).order('nota', { ascending: false }).order('nome').then(exigir),
    buscarPerdas(),
  ])

  const porId = new Map(elenco.map((j) => [j.id, j]))
  const faltando = titulares.map((t) => t.jogador_id).filter((id) => !porId.has(id))
  if (faltando.length) {
    const extras = exigir(await supabase.from('jogadores').select('id, nome, posicao, nota').in('id', faltando))
    extras.forEach((j) => porId.set(j.id, j))
  }

  return {
    formacao: escalacao?.formacao ?? null,
    // perda: pontos a menos por jogar fora da posição de origem
    titulares: titulares.map((t) => {
      const jogador = porId.get(t.jogador_id) ?? null
      return { ...t, jogador, perda: perdas.get(`${t.posicao_slot}|${jogador?.posicao}`) ?? 0 }
    }),
    elenco,
  }
}
