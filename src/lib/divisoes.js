// Regras de subida e descida, sempre lidas da tabela divisoes (nada fixo no código).
// sobe_direto: quantos sobem sem playoff (a Série A não tem subida).
// sobe_playoff: vagas decididas em jogo único. Com 2, o 2º joga contra o 5º e o 3º contra o 4º,
// então o playoff vai da 2ª posição até sobe_playoff + 3.
export const ultimaDoPlayoff = (divisao) => (divisao.sobe_playoff > 0 ? divisao.sobe_playoff + 3 : 0)

export function zonaDa(pos, total, divisao) {
  if (divisao.nivel > 1 && pos <= divisao.sobe_direto) return 'sobe'
  if (pos >= 2 && pos <= ultimaDoPlayoff(divisao)) return 'playoff'
  if (divisao.cai > 0 && pos > total - divisao.cai) return 'cai'
  return null
}

// Mesmo desempate da tabela: pontos, saldo, gols pró e, por último, o id do clube
export const porClassificacao = (a, b) =>
  b.pontos - a.pontos || b.saldo_gols - a.saldo_gols || b.gols_pro - a.gols_pro || a.clube_id - b.clube_id
