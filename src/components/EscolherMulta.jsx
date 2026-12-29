import { moeda } from '../lib/formato.js'
import { NIVEIS_MULTA, comMulta } from '../lib/staff.js'

// Multa do contrato da comissão: quanto maior, mais protegido o clube e mais salário ele pede.
// base: salário pedido com a multa normal; valor: nível escolhido (1 a 4)
export default function EscolherMulta({ base, valor, aoMudar }) {
  return (
    <fieldset>
      <legend className="text-sm text-slate-300">Multa do contrato</legend>
      <div className="mt-1 space-y-1.5">
        {NIVEIS_MULTA.map((n) => {
          const { salario, multa } = comMulta(base, n)
          return (
            <label key={n.nivel} className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-lg border bg-slate-900 px-3 py-1.5 text-sm ${valor === n.nivel ? 'border-emerald-400' : 'border-slate-800'}`}>
              <input type="radio" name="multa" checked={valor === n.nivel} onChange={() => aoMudar(n.nivel)} className="size-5 shrink-0 accent-emerald-500" />
              <span className="min-w-0 flex-1">
                <b>{n.nome}</b>
                <span className="block text-xs text-slate-400">Multa de {moeda(multa)}</span>
              </span>
              <span className="shrink-0 text-right text-xs">{moeda(salario)}/mês</span>
            </label>
          )
        })}
      </div>
      <p className="mt-1.5 text-xs text-slate-500">Depois de 180 dias no clube, outro dono pode tirar esse profissional pagando a multa, e o dinheiro vem para você. Multa maior protege mais, mas ele pede salário maior.</p>
    </fieldset>
  )
}
