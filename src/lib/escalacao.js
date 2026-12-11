import { exigir } from './dados.js'
import { supabase } from './supabase.js'

// Escalação titular + elenco do clube. Só leitura das tabelas que o app já usa.
// elenco: elenco_atual (inclui atributos para a ficha). Titular que não esteja no elenco
// (ex.: emprestado) vem da tabela jogadores, só com nome, posição e nota.
export async function buscarEscalacaoDoClube(clubeId) {
  const [escalacao, titulares, elenco] = await Promise.all([
    supabase.from('escalacoes').select('formacao').eq('clube_id', clubeId).maybeSingle().then(exigir),
    supabase.from('escalacao_jogadores').select('slot, jogador_id, posicao_slot').eq('clube_id', clubeId).order('slot').then(exigir),
    supabase.from('elenco_atual').select('*').eq('clube_id', clubeId).order('nota', { ascending: false }).order('nome').then(exigir),
  ])

  const porId = new Map(elenco.map((j) => [j.id, j]))
  const faltando = titulares.map((t) => t.jogador_id).filter((id) => !porId.has(id))
  if (faltando.length) {
    const extras = exigir(await supabase.from('jogadores').select('id, nome, posicao, nota').in('id', faltando))
    extras.forEach((j) => porId.set(j.id, j))
  }

  return {
    formacao: escalacao?.formacao ?? null,
    titulares: titulares.map((t) => ({ ...t, jogador: porId.get(t.jogador_id) ?? null })),
    elenco,
  }
}
