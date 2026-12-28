import { comCaixa } from './caixa.js'
import { supabase } from './supabase.js'

// Lança o erro do Supabase para o useConsulta tratar
export function exigir({ data, error }) {
  if (error) throw error
  return data
}

// saldo só vem no meu clube; nos outros, a faixa (lib/caixa.js).
// Todos os clubes + qual deles é o do usuário logado (ou null)
export async function buscarClubes(usuarioId) {
  const [todos, caixas] = await Promise.all([
    supabase.from('clubes').select('id, nome, liga_real_id, tipo, dono_id, rating, nivel, grupo, superliga_id').order('id').then(exigir),
    supabase.rpc('clubes_caixa').then(exigir),
  ])
  const clubes = comCaixa(todos, caixas)
  return {
    clubes,
    porId: new Map(clubes.map((c) => [c.id, c])),
    meuClube: clubes.find((c) => c.dono_id === usuarioId) ?? null,
  }
}

export async function buscarParametros() {
  const linhas = exigir(
    await supabase
      .from('parametros')
      .select('chave, valor')
      .in('chave', ['taxa_transferencia_pct', 'max_emprestimos', 'elenco_maximo', 'motor_staff', 'motor_deptos']),
  )
  return Object.fromEntries(linhas.map((p) => [p.chave, Number(p.valor)]))
}

export function imposto(valor, pct) {
  return Math.round(Number(valor) * pct) / 100
}
