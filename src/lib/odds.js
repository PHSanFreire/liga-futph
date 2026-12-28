import { comCache } from './cache.js'
import { exigir } from './dados.js'
import { supabase } from './supabase.js'

const ESPERA = 40 // ms: junta os pedidos de todos os cartões da tela numa consulta só
const POR_VEZ = 80 // o banco aceita até 100 por chamada

let fila = new Map() // id -> [{ resolve, reject }]
let relogio = null

async function buscarLote(lote) {
  try {
    const linhas = exigir(await supabase.rpc('odds_partidas', { p_ids: lote.map(([id]) => id) }))
    const porId = new Map(linhas.map((l) => [l.id, l]))
    for (const [id, espera] of lote) espera.forEach((e) => e.resolve(porId.get(id) ?? null))
  } catch (erro) {
    for (const [, espera] of lote) espera.forEach((e) => e.reject(erro))
  }
}

function enviar() {
  const pedidos = [...fila]
  fila = new Map()
  relogio = null
  for (let i = 0; i < pedidos.length; i += POR_VEZ) buscarLote(pedidos.slice(i, i + POR_VEZ))
}

// { id, mandante_id, visitante_id, data_jogo, aberta, odds: [casa, empate, fora] } ou null.
// Jogo marcado: odds de hoje. Jogo já feito: as do dia em que foi jogado.
export const buscarOdds = (id) =>
  comCache(
    `odds:${id}`,
    () =>
      new Promise((resolve, reject) => {
        fila.set(id, [...(fila.get(id) ?? []), { resolve, reject }])
        relogio ??= setTimeout(enviar, ESPERA)
      }),
  )
