import { comCache } from './cache.js'
import { exigir } from './dados.js'
import { supabase } from './supabase.js'

// Ordem dos lugares em jogadores.perdas (a mesma de pen_tabela.slot_i no banco)
export const LUGARES = ['GK', 'LB', 'CB', 'RB', 'CDM', 'CM', 'LM', 'RM', 'CAM', 'LW', 'RW', 'ST']

// Ordem das listas de reservas: do gol ao ataque e, na mesma posição, a maior nota primeiro
const DO_GOL_AO_ATAQUE = ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST']
export const porPosicao = (a, b) => DO_GOL_AO_ATAQUE.indexOf(a.posicao) - DO_GOL_AO_ATAQUE.indexOf(b.posicao) || b.nota - a.nota

// Média de pontos que cada posição perde em cada lugar: Map "LM|LW" (lugar|posição de origem) -> pontos.
// Só vale para quem não tem a tabela própria (jogador.perdas). Se falhar, a tela só não mostra a perda.
export const buscarPerdas = () =>
  comCache('pen_tabela', async () => {
    const linhas = exigir(await supabase.from('pen_tabela').select('slot, pos, p'))
    return new Map(linhas.map((l) => [`${l.slot}|${l.pos}`, Number(l.p)]))
  }).catch(() => new Map())

// Pontos a menos do jogador naquele lugar, a mesma conta do simulador: a tabela dele (FC 27) ou, sem ela, a média da posição
export const perdaNoLugar = (medias, jogador, lugar) => jogador?.perdas?.[LUGARES.indexOf(lugar)] ?? medias?.get(`${lugar}|${jogador?.posicao}`) ?? 0

// Escalação titular + elenco do clube. Só leitura das tabelas que o app já usa.
// elenco: elenco_atual (inclui atributos para a ficha). Titular que não esteja no elenco
// (ex.: emprestado) vem da tabela jogadores, só com nome, posição e nota.
// paraEditar: traz também o que o editor do dono precisa, em "edicao".
export async function buscarEscalacaoDoClube(clubeId, paraEditar = false) {
  const [escalacao, titulares, elenco, perdas, edicao] = await Promise.all([
    supabase.from('escalacoes').select('formacao, auto, campo').eq('clube_id', clubeId).maybeSingle().then(exigir),
    supabase.from('escalacao_jogadores').select('slot, jogador_id, posicao_slot').eq('clube_id', clubeId).order('slot').then(exigir),
    supabase.from('elenco_atual').select('*').eq('clube_id', clubeId).order('nota', { ascending: false }).order('nome').then(exigir),
    buscarPerdas(),
    paraEditar ? buscarParaEditar(clubeId) : null,
  ])

  const porId = new Map(elenco.map((j) => [j.id, j]))
  const faltando = titulares.map((t) => t.jogador_id).filter((id) => !porId.has(id))
  if (faltando.length) {
    const extras = exigir(await supabase.from('jogadores').select('id, nome, posicao, nota, idade, posicoes, perdas').in('id', faltando))
    extras.forEach((j) => porId.set(j.id, j))
  }

  return {
    formacao: escalacao?.formacao ?? null,
    // campo: [[x, y] por slot] quando o dono arrastou jogadores; nulo = desenho da formação
    campo: escalacao && !escalacao.auto ? escalacao.campo : null,
    edicao,
    // perda: pontos a menos por jogar naquele lugar
    titulares: titulares.map((t) => {
      const jogador = porId.get(t.jogador_id) ?? null
      return { ...t, jogador, perda: perdaNoLugar(perdas, jogador, t.posicao_slot) }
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
    supabase.from('escalacoes').select('auto, poupar, anterior, campo').eq('clube_id', clubeId).maybeSingle().then(exigir),
  ])
  return { modelos, perdas, plano, auto: escalacao?.auto ?? true, campo: escalacao?.campo ?? null, poupar: escalacao?.poupar ?? false, temAnterior: Boolean(escalacao?.anterior) }
}

// Distribui jogadores nos lugares da formação com a maior soma possível (método húngaro, o mesmo do banco).
// valor(jogador, lugar) -> número. Recebe 11 (só muda de lugar) ou o elenco todo (escolhe os melhores).
// Devolve os ids na ordem dos lugares.
export function distribuir(jogadores, lugares, valor) {
  const n = lugares.length
  const m = jogadores.length
  const u = Array(n + 1).fill(0)
  const v = Array(m + 1).fill(0)
  const dono = Array(m + 1).fill(0) // dono[j]: lugar que ficou com o jogador j
  const caminho = Array(m + 1).fill(0)
  for (let i = 1; i <= n; i += 1) {
    dono[0] = i
    let j0 = 0
    const minimo = Array(m + 1).fill(Infinity)
    const usado = Array(m + 1).fill(false)
    do {
      usado[j0] = true
      const i0 = dono[j0]
      let delta = Infinity
      let j1 = 0
      for (let j = 1; j <= m; j += 1) {
        if (usado[j]) continue
        const custo = -valor(jogadores[j - 1], lugares[i0 - 1]) - u[i0] - v[j]
        if (custo < minimo[j]) {
          minimo[j] = custo
          caminho[j] = j0
        }
        if (minimo[j] < delta) {
          delta = minimo[j]
          j1 = j
        }
      }
      for (let j = 0; j <= m; j += 1) {
        if (usado[j]) {
          u[dono[j]] += delta
          v[j] -= delta
        } else {
          minimo[j] -= delta
        }
      }
      j0 = j1
    } while (dono[j0] !== 0)
    do {
      const j1 = caminho[j0]
      dono[j0] = dono[j1]
      j0 = j1
    } while (j0)
  }
  const time = Array(n).fill(null)
  for (let j = 1; j <= m; j += 1) if (dono[j]) time[dono[j] - 1] = jogadores[j - 1].id
  return time
}

// Modelo com exatamente os mesmos lugares da escalação atual (a ordem não importa)
export function modeloDe(modelos, posicoes) {
  const chave = (l) => [...l].sort().join()
  return modelos.find((m) => chave(m.slots) === chave(posicoes)) ?? modelos[0]
}
