import { nomeCurto, nomeDaSerie } from './superligas.js'

export const nomesDosPremios = {
  bola_ouro: 'Bola de Ouro',
  chuteira_ouro: 'Chuteira de Ouro',
  goleiro: 'Melhor goleiro',
  jovem: 'Melhor jovem',
  selecao: 'Seleção do Ano',
}

// "Bola de Ouro", "3º na Bola de Ouro", "Melhor da Ibérica Série A", "Melhor da Liga dos Campeões"
export function textoDoPremio(p, superligas = []) {
  if (p.tipo === 'liga') return `Melhor da ${nomeCurto(superligas.find((s) => s.id === p.superliga_id))} ${nomeDaSerie(p.nivel)}`
  if (p.tipo === 'copa') return `Melhor da ${p.copa ?? 'copa'}`
  const nome = nomesDosPremios[p.tipo] ?? p.tipo
  return p.tipo === 'selecao' || p.pos === 1 ? nome : `${p.pos}º lugar: ${nome}`
}

export const textoDaNota = (nota) => (nota == null ? '–' : Number(nota).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 }))

// Cor da nota de um jogo ou da média: ótimo, bom, normal, ruim
export function corDaNota(nota) {
  const n = Number(nota)
  if (n >= 8) return 'text-success-400'
  if (n >= 7) return 'text-emerald-400'
  if (n >= 6) return 'text-slate-300'
  return 'text-red-400'
}
