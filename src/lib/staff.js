// Comissão técnica (RPCs staff_clube, staff_mercado, contratar_staff, demitir_staff, renovar_staff)

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, signDisplay: 'exceptZero' })

export const momentos = {
  alta: ['▲ Em alta', 'text-success-400'],
  normal: ['Momento normal', 'text-slate-400'],
  baixa: ['▼ Em baixa', 'text-red-400'],
}

// bonus: pontos na nota de cada titular (0 = treinador médio, qualidade 50)
export function textoDoBonus(bonus) {
  const n = Number(bonus)
  if (Math.abs(n) < 0.05) return 'O time rende o normal'
  return `O time rende ${numero.format(n)} ponto por jogador`
}

// erro: quanto ele se engana ao avaliar o elenco (0 = não erra)
export function textoDoErro(erro) {
  const n = Number(erro)
  if (n <= 0) return 'Escala o melhor time'
  if (n < 1.5) return 'Erra pouco na escalação'
  if (n < 3) return 'Às vezes deixa gente melhor no banco'
  return 'Erra bastante na escalação'
}

export const mentalidades = { '-2': 'Muito defensivo', '-1': 'Defensivo', 0: 'Equilibrado', 1: 'Ofensivo', 2: 'Muito ofensivo' }

// Tipo de jogador que ele escolhe entre dois parecidos
export const preferencias = {
  marcacao: 'Prefere quem marca',
  tecnica: 'Prefere os técnicos',
  velocidade: 'Prefere os velozes',
  fisico: 'Prefere os fortes',
  meio: 'Prefere meio-campo cheio',
  jovens: 'Aposta nos jovens',
  experiencia: 'Confia nos experientes',
}
