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

// Imposto de percentual fixo: taxa de empréstimo
export function imposto(valor, pct) {
  return Math.round(Number(valor) * pct) / 100
}

// Imposto de compra por faixa, igual a _imposto no banco: 5% até 10 mi, 10% de 10 a 30 mi, 15% acima.
// faixa === false: combinado antes da regra (02/01/2027), 5% fixos
export function impostoCompra(valor, faixa = true) {
  const v = Number(valor)
  const total = v * 0.05 + (faixa === false ? 0 : Math.max(v - 10e6, 0) * 0.05 + Math.max(v - 30e6, 0) * 0.05)
  return Math.round(total * 100) / 100
}
