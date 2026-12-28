// Regras de acesso e queda, lidas da tabela divisoes (nada fixo no código).
// sobe_direto: quantos sobem sem playoff (a Série A não tem subida).
// sobe_playoff: quantos clubes disputam o playoff, logo abaixo de quem sobe direto
// (com 1 e 2: o 2º joga contra o 3º). cai: quantos últimos são rebaixados.
export function posicoesDoPlayoff(divisao) {
  if (!(divisao.sobe_playoff > 0)) return null
  const primeira = divisao.sobe_direto + 1
  return { primeira, ultima: divisao.sobe_direto + divisao.sobe_playoff }
}

// vagas: { champions, previa, continental } da Série A (lidas de superliga_vagas); nulo nas outras séries
export function zonaDa(pos, total, divisao, vagas) {
  if (pos <= divisao.sobe_direto) return 'sobe'
  const playoff = posicoesDoPlayoff(divisao)
  if (playoff && pos >= playoff.primeira && pos <= playoff.ultima) return 'playoff'
  if (divisao.cai > 0 && pos > total - divisao.cai) return 'cai'
  if (vagas && pos <= vagas.champions) return 'champions'
  if (vagas && pos <= vagas.champions + vagas.previa) return 'previa'
  if (vagas && pos <= vagas.champions + vagas.previa + vagas.continental) return 'continental'
  return null
}

// Mesmo desempate do banco (ranking_serie): pontos, vitórias, saldo, gols pró e,
// no lugar do sorteio, o id do clube
export const porClassificacao = (a, b) =>
  b.pontos - a.pontos || b.vitorias - a.vitorias || b.saldo_gols - a.saldo_gols || b.gols_pro - a.gols_pro || a.clube_id - b.clube_id

const zerado = { jogos: 0, vitorias: 0, empates: 0, derrotas: 0, gols_pro: 0, gols_contra: 0, saldo_gols: 0, pontos: 0 }

// Todos os clubes da série, mesmo sem jogo (a view classificacao só tem quem já jogou).
// Em temporada encerrada, a posição oficial (pos) manda na ordem.
export function montarTabela(inscritos, linhas, nomes) {
  const porClube = new Map(linhas.map((l) => [l.clube_id, l]))
  return inscritos
    .map(({ clube_id, pos, resultado }) => ({
      ...zerado,
      ...porClube.get(clube_id),
      clube_id,
      pos,
      resultado,
      nome: nomes.get(clube_id)?.nome ?? '—',
    }))
    .sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0) || porClassificacao(a, b))
}
