import { ChevronDown, Scale } from 'lucide-react'
import { buscarFairPlay, consequencia, situacaoFairPlay } from '../lib/fairPlay.js'
import { data, moeda } from '../lib/formato.js'
import { useConsulta } from '../lib/useConsulta.js'

const cores = {
  ok: { barra: 'bg-emerald-500', texto: 'text-success-400' },
  perto: { barra: 'bg-amber-400', texto: 'text-amber-300' },
  passou: { barra: 'bg-red-500', texto: 'text-red-400' },
}

// Uma linha em Meu Clube: folha sobre a receita. O toque abre a explicação
export function BarraFairPlay() {
  const { dados: fp } = useConsulta(buscarFairPlay, { manter: true })
  const s = situacaoFairPlay(fp)
  if (!s) return null
  const cor = cores[s.nivel]
  return (
    <details className="group mb-3 rounded-xl border border-slate-800 bg-slate-900">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 px-3 py-2 [&::-webkit-details-marker]:hidden">
        <Scale aria-hidden="true" className={`size-4 shrink-0 ${cor.texto}`} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-semibold">Fair play financeiro</span>
            <span>
              Folha: <b className={`tabular-nums ${cor.texto}`}>{s.pct}%</b> da receita
            </span>
          </span>
          <span aria-hidden="true" className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-slate-800">
            <span className={`block h-full rounded-full ${cor.barra}`} style={{ width: `${Math.min((s.pct / s.limite) * 100, 100)}%` }} />
          </span>
        </span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-slate-500 group-open:rotate-180" />
      </summary>
      <div className="space-y-2 border-t border-slate-800 p-3 text-xs text-slate-400">
        <p>
          Salários dos jogadores: <b className="text-slate-200">{moeda(fp.folha)}</b> por mês. Receita: cerca de <b className="text-slate-200">{moeda(fp.receita)}</b> por mês (patrocínio, TV, bilheteria e prêmios). Limite: {s.limite}%.
        </p>
        {Number(fp.modo) === 2 && (
          <p>
            Você pode passar do limite, mas precisa voltar até a próxima conferência, em <b className="text-slate-200">{data(fp.proxima)}</b>, quando a janela abre. Quem não volta paga multa. Quem repete na conferência seguinte também fica a janela inteira sem contratar.
          </p>
        )}
        {s.nivel === 'passou' && <p className="font-medium text-red-400">{consequencia(fp)}</p>}
        {fp.impedido_ate && <p className="font-medium text-red-400">Seu clube não pode contratar até {data(fp.impedido_ate)}.</p>}
        {s.nivel === 'passou' && <p>Para baixar: venda ou empreste quem ganha muito, ou aumente a receita ganhando jogos. O dinheiro em caixa não entra nessa conta.</p>}
      </div>
    </details>
  )
}

// Nos formulários: como a folha fica com o salário novo. aMais: quanto a folha sobe por mês
export function AvisoFairPlay({ fp, aMais }) {
  const antes = situacaoFairPlay(fp)
  const depois = situacaoFairPlay(fp, aMais)
  if (!depois) return null
  return (
    <p className={`rounded-lg px-3 py-2 text-xs ${depois.nivel === 'ok' ? 'bg-slate-900 text-slate-400' : depois.nivel === 'perto' ? 'border border-amber-800 bg-amber-950/50 text-amber-300' : 'border border-red-800 bg-red-950/50 text-red-300'}`}>
      Fair play: a folha vai de {antes.pct}% para <b>{depois.pct}%</b> da receita (limite {depois.limite}%).
      {fp.impedido_ate ? ` Seu clube não pode contratar até ${data(fp.impedido_ate)}.` : depois.nivel === 'passou' && ` ${consequencia(fp, aMais)}`}
    </p>
  )
}
