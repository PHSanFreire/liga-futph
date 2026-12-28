// Situação do caixa dos clubes, como a imprensa especula (RPC clubes_caixa). O número só vem para o próprio clube.
// Da pior para a melhor; o índice serve para ordenar
const FAIXAS = {
  sufoco: ['No sufoco', 'bg-red-950 text-red-300'],
  apertado: ['Caixa apertado', 'bg-amber-950 text-amber-300'],
  dia: ['Contas em dia', 'bg-slate-800 text-slate-300'],
  folgado: ['Folgado', 'bg-success-950 text-success-300'],
  cheio: ['Cofre cheio', 'bg-success-950 text-success-300'],
}
const ordem = Object.keys(FAIXAS)

export const rotuloDoCaixa = (faixa) => FAIXAS[faixa]?.[0] ?? '—'
export const corDoCaixa = (faixa) => FAIXAS[faixa]?.[1] ?? 'bg-slate-800 text-slate-400'
export const ordemDoCaixa = (faixa) => ordem.indexOf(faixa)

// Junta { faixa, saldo } a cada clube; saldo só no meu
export function comCaixa(clubes, linhas) {
  const porClube = new Map(linhas.map((l) => [l.clube_id, l]))
  return clubes.map((c) => ({ ...c, faixa: porClube.get(c.id)?.faixa ?? null, saldo: porClube.get(c.id)?.saldo ?? null }))
}
