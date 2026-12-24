import { comCache } from './cache.js'
import { exigir } from './dados.js'
import { supabase } from './supabase.js'

// Quantos pontos cada posição perde em cada lugar do campo: Map "LM|LW" (lugar|posição de origem) -> pontos.
// É a mesma tabela que o simulador usa. Se falhar, a tela só não mostra a perda.
export const buscarPerdas = () =>
  comCache('pen_tabela', async () => {
    const linhas = exigir(await supabase.from('pen_tabela').select('slot, pos, p'))
    return new Map(linhas.map((l) => [`${l.slot}|${l.pos}`, Number(l.p)]))
  }).catch(() => new Map())

// Escalação titular + elenco do clube. Só leitura das tabelas que o app já usa.
// elenco: elenco_atual (inclui atributos para a ficha). Titular que não esteja no elenco
// (ex.: emprestado) vem da tabela jogadores, só com nome, posição e nota.
// paraEditar: traz também o que o editor do dono precisa, em "edicao".
export async function buscarEscalacaoDoClube(clubeId, paraEditar = false) {
  const [escalacao, titulares, elenco, perdas, edicao] = await Promise.all([
    supabase.from('escalacoes').select('formacao').eq('clube_id', clubeId).maybeSingle().then(exigir),
    supabase.from('escalacao_jogadores').select('slot, jogador_id, posicao_slot').eq('clube_id', clubeId).order('slot').then(exigir),
    supabase.from('elenco_atual').select('*').eq('clube_id', clubeId).order('nota', { ascending: false }).order('nome').then(exigir),
    buscarPerdas(),
    paraEditar ? buscarParaEditar(clubeId) : null,
  ])

  const porId = new Map(elenco.map((j) => [j.id, j]))
  const faltando = titulares.map((t) => t.jogador_id).filter((id) => !porId.has(id))
  if (faltando.length) {
    const extras = exigir(await supabase.from('jogadores').select('id, nome, posicao, nota').in('id', faltando))
    extras.forEach((j) => porId.set(j.id, j))
  }

  return {
    formacao: escalacao?.formacao ?? null,
    edicao,
    // perda: pontos a menos por jogar fora da posição de origem
    titulares: titulares.map((t) => {
      const jogador = porId.get(t.jogador_id) ?? null
      return { ...t, jogador, perda: perdas.get(`${t.posicao_slot}|${jogador?.posicao}`) ?? 0 }
    }),
    elenco,
  }
}

// O que o editor precisa além da escalação atual: formações possíveis, perdas e a escolha já salva do dono.
// plano: [{ slot, jogador_id, posicao_slot }] (vazio na automática)
async function buscarParaEditar(clubeId) {
  const [modelos, perdas, plano, escalacao] = await Promise.all([
    comCache('formacoes_modelo', async () => exigir(await supabase.from('formacoes_modelo').select('id, formacao, rotulo, slots').order('id'))),
    buscarPerdas(),
    supabase.from('escalacao_manual').select('slot, jogador_id, posicao_slot').eq('clube_id', clubeId).order('slot').then(exigir),
    supabase.from('escalacoes').select('auto, poupar, anterior').eq('clube_id', clubeId).maybeSingle().then(exigir),
  ])
  return { modelos, perdas, plano, auto: escalacao?.auto ?? true, poupar: escalacao?.poupar ?? false, temAnterior: Boolean(escalacao?.anterior) }
}

// Distribui jogadores nos lugares da formação procurando a maior soma. valor(jogador, lugar) -> número.
// Recebe 11 (só muda de lugar) ou o elenco todo (escolhe os melhores). Devolve 11 ids, na ordem dos lugares.
export function distribuir(jogadores, lugares, valor) {
  const pares = []
  for (const j of jogadores) lugares.forEach((lugar, i) => pares.push({ j, i, v: valor(j, lugar) }))
  pares.sort((a, b) => b.v - a.v)
  const time = Array(lugares.length).fill(null)
  const usados = new Set()
  for (const { j, i } of pares) {
    if (time[i] || usados.has(j.id)) continue
    time[i] = j
    usados.add(j.id)
  }
  // Ajuste fino: troca dois titulares de lugar, ou titular por reserva, enquanto melhorar
  for (let volta = 0, mudou = true; mudou && volta < 10; volta += 1) {
    mudou = false
    for (let a = 0; a < time.length; a += 1) {
      for (let b = a + 1; b < time.length; b += 1) {
        if (valor(time[b], lugares[a]) + valor(time[a], lugares[b]) > valor(time[a], lugares[a]) + valor(time[b], lugares[b])) {
          ;[time[a], time[b]] = [time[b], time[a]]
          mudou = true
        }
      }
      for (const j of jogadores) {
        if (!time.includes(j) && valor(j, lugares[a]) > valor(time[a], lugares[a])) {
          time[a] = j
          mudou = true
        }
      }
    }
  }
  return time.map((j) => j.id)
}

// Modelo com exatamente os mesmos lugares da escalação atual (a ordem não importa)
export function modeloDe(modelos, posicoes) {
  const chave = (l) => [...l].sort().join()
  return modelos.find((m) => chave(m.slots) === chave(posicoes)) ?? modelos[0]
}
