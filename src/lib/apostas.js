// Apostas fictícias em rake (RPCs apostar, minhas_apostas e ranking_apostas)
export const PALPITES = ['1', 'X', '2']

export const numeroOdd = (n) => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Os outros mercados de um jogo (RPC odds_mercados). 1X, 12 e X2: dupla chance; A1 e A2: empate anula; +2.5 e -2.5: mais e menos de 2,5 gols; AS e AN: os dois marcam, sim e não
export const MERCADOS = [
  { titulo: 'Dupla chance', dica: 'Acerta com qualquer um dos dois', linhas: [['1X'], ['X2'], ['12']], coluna: true },
  { titulo: 'Empate anula', dica: 'Se empatar, seu rake volta', linhas: [['A1', 'A2']] },
  { titulo: 'Gols no jogo', dica: 'Somando os dois times', linhas: [['+1.5', '-1.5'], ['+2.5', '-2.5'], ['+3.5', '-3.5']] },
  { titulo: 'Os dois times marcam', linhas: [['AS', 'AN']] },
]

// No jogo do próprio clube, só a vitória dele (com ou sem empate anula)
export const daVitoria = (palpite, emCasa) => (emCasa ? ['1', 'A1'] : ['2', 'A2']).includes(palpite)

const gols = (palpite) => `${palpite[0] === '+' ? 'Mais' : 'Menos'} de ${palpite.slice(1).replace('.', ',')}`

// Texto curto, para o botão
export function rotuloDoMercado(jogo, palpite, nomes) {
  const casa = nomes.get(jogo.mandante_id)?.nome ?? '—'
  const fora = nomes.get(jogo.visitante_id)?.nome ?? '—'
  if (palpite === '1X') return `${casa} ou empate`
  if (palpite === 'X2') return `${fora} ou empate`
  if (palpite === '12') return `${casa} ou ${fora}`
  if (palpite === 'AS') return 'Sim'
  if (palpite === 'AN') return 'Não'
  if (/^[+-]/.test(palpite)) return gols(palpite)
  return nomes.get(palpite === 'A1' ? jogo.mandante_id : jogo.visitante_id)?.nome ?? '—'
}

// "Vitória do Chelsea" / "Empate"
export function textoPalpite(jogo, palpite, nomes) {
  if (palpite === 'X') return 'Empate'
  if (['1X', 'X2', '12'].includes(palpite)) return rotuloDoMercado(jogo, palpite, nomes)
  if (palpite === 'AS') return 'Os dois times marcam'
  if (palpite === 'AN') return 'Pelo menos um time não marca'
  if (/^[+-]/.test(palpite)) return `${gols(palpite)} gols`
  if (palpite[0] === 'A') return `${rotuloDoMercado(jogo, palpite, nomes)} (empate anula)`
  return `Vitória: ${nomes.get(palpite === '1' ? jogo.mandante_id : jogo.visitante_id)?.nome ?? '—'}`
}
