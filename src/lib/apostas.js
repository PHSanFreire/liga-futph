// Apostas fictícias em rake (RPCs apostar, minhas_apostas e ranking_apostas)
export const PALPITES = ['1', 'X', '2']

export const numeroOdd = (n) => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// "Vitória do Chelsea" / "Empate"
export function textoPalpite(jogo, palpite, nomes) {
  if (palpite === 'X') return 'Empate'
  return `Vitória: ${nomes.get(palpite === '1' ? jogo.mandante_id : jogo.visitante_id)?.nome ?? '—'}`
}
