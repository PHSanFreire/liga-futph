import { exigir } from './dados.js'
import { supabase } from './supabase.js'

const VALIDADE = 60 * 1000

// Cache em memória: vale enquanto o app estiver aberto, entre uma tela e outra
let cache = null // { em, promessa }

// Chamar depois de qualquer ação que mude saldo, dono ou rating
export function limparCacheClubes() {
  cache = null
}

async function buscar() {
  const [clubes, ranking] = await Promise.all([
    supabase
      .from('clubes')
      .select('id, nome, saldo, rating, ligas_reais(nome), perfis!dono_id(apelido)')
      .order('rating', { ascending: false })
      .order('nome')
      .then(exigir),
    // A posição vem pronta do banco (empate de rating divide a mesma posição)
    supabase.from('clubes_ranking').select('clube_id, pos_rating, nivel').then(exigir),
  ])
  const porClube = new Map(ranking.map((r) => [r.clube_id, r]))
  return clubes.map((c) => ({ ...c, pos: porClube.get(c.id)?.pos_rating, nivel: porClube.get(c.id)?.nivel }))
}

export async function buscarListaClubes() {
  if (!cache || Date.now() - cache.em > VALIDADE) {
    const nova = { em: Date.now(), promessa: buscar() }
    // Erro não fica guardado: a próxima tentativa busca de novo
    nova.promessa.catch(() => {
      if (cache === nova) cache = null
    })
    cache = nova
  }
  return { data: await cache.promessa }
}
