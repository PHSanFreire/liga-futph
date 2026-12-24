import { dataCurta, moeda } from '../lib/formato.js'

// Frase de cada passo, por tipo
const FRASES = {
  oferta: (v) => `ofereceu ${v}`,
  multa: (v) => `pagou a multa de ${v}`,
  pedido: (v) => `pediu ${v}`,
  aceitou: (v) => `aceitou por ${v}`,
  manteve: (v) => `não aceitou e manteve ${v}`,
  nao_paga: (v) => `não quis pagar e manteve ${v}`,
  desistiu: () => 'achou caro e desistiu',
  recusou: () => 'recusou a proposta',
  salario: (v) => `pediu ${v} por mês`,
  foi: (v) => `aceitou e foi, ganhando ${v} por mês`,
}

// O passo a passo da negociação, do primeiro ao último lance. conversa: coluna transferencias.conversa
export default function HistoricoNegociacao({ conversa, souVendedor, outraParte, jogador }) {
  if (!conversa?.length || (conversa.length === 1 && conversa[0].t !== 'multa')) return null
  const meuPapel = souVendedor ? 'vendedor' : 'comprador'
  return (
    <div className="mt-3 border-t border-slate-800 pt-3">
      <p className="mb-2 text-xs font-semibold text-slate-400">Como foi a negociação</p>
      <ol className="space-y-1.5">
        {conversa.map((p, i) => {
          const eu = p.q === meuPapel
          const quem = eu ? 'Você' : p.q === 'jogador' ? jogador : outraParte
          return (
            <li key={i} className={`flex items-start justify-between gap-3 border-l-2 pl-2 text-sm ${eu ? 'border-emerald-400' : p.q === 'jogador' ? 'border-amber-400' : 'border-slate-700'}`}>
              <span className="min-w-0">
                {p.q === 'liga' ? p.x : (
                  <>
                    <b className="font-semibold">{quem}</b> {FRASES[p.t]?.(moeda(p.v)) ?? p.t}
                  </>
                )}
              </span>
              {p.d && <span className="shrink-0 text-xs leading-5 text-slate-500">{dataCurta(p.d)}</span>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
