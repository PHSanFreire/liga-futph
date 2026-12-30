import { CircleAlert, CircleCheck, CircleMinus, CircleX } from 'lucide-react'
import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { data, moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const VOTOS = {
  sim: [CircleCheck, 'text-success-400', 'A favor'],
  cautela: [CircleAlert, 'text-amber-300', 'Com cuidado'],
  nao: [CircleX, 'text-red-400', 'Contra'],
}
const CONSELHO = {
  sim: ['A comissão renovaria', 'border-success-800 bg-success-950 text-success-300'],
  dividida: ['A comissão está dividida', 'border-amber-800 bg-amber-950/50 text-amber-300'],
  nao: ['A comissão não renovaria', 'border-red-800 bg-red-950/50 text-red-300'],
}

// O que cada um da comissão acha de renovar com o jogador (RPC parecer_renovacao). É conselho: quem decide é o dono.
// aoUsar(salario): põe no formulário o valor que o diretor pagaria. Se a leitura falhar, a parte some
export default function ParecerRenovacao({ jogadorId, aoUsar }) {
  const buscar = useCallback(() => supabase.rpc('parecer_renovacao', { p_jogador: jogadorId }), [jogadorId])
  const { dados } = useConsulta(buscar)
  if (!dados?.votos) return null
  const [titulo, cor] = CONSELHO[dados.conselho]
  const vagos = dados.votos.filter((v) => v.vago)
  return (
    <section aria-label="Opinião da comissão sobre a renovação" className="overflow-hidden rounded-xl border border-slate-800">
      <div className={`border-b p-3 ${cor}`}>
        <p className="font-semibold">{titulo}</p>
        <p className="text-xs">{dados.sim} a favor · {dados.cautela} com cuidado · {dados.nao} contra</p>
      </div>
      <ul className="divide-y divide-slate-800 bg-slate-900">
        {dados.votos.filter((v) => !v.vago).map((v) => {
          const [Icone, corDoVoto, nomeDoVoto] = VOTOS[v.voto] ?? [CircleMinus, 'text-slate-500', 'Não opina']
          return (
            <li key={v.cargo} className="flex gap-2.5 px-3 py-2 text-sm">
              <Icone aria-label={nomeDoVoto} className={`mt-0.5 size-5 shrink-0 ${corDoVoto}`} />
              <div className="min-w-0">
                <p className="text-xs"><b className="text-emerald-400">{v.cargo}</b><span className="text-slate-500"> · {v.nome}</span></p>
                <p>{v.texto}</p>
              </div>
            </li>
          )
        })}
      </ul>
      {(dados.teto || dados.ate) && (
        <div className="space-y-2 border-t border-slate-800 bg-slate-900 p-3 text-sm">
          {dados.teto && <p>Salário sugerido: <b className="whitespace-nowrap">até {moeda(dados.teto)}/mês</b></p>}
          {dados.ate && (
            <p>
              Prazo sugerido: <b>até {data(dados.ate)}</b>
              {dados.longo && <span className="block text-xs text-amber-300">É o menor prazo possível, mas é longo para a idade dele.</span>}
            </p>
          )}
          {dados.teto && aoUsar && (
            <button type="button" onClick={() => aoUsar(dados)} className="min-h-11 w-full rounded-lg border border-emerald-400/60 text-sm font-semibold text-emerald-400">
              Usar a sugestão
            </button>
          )}
        </div>
      )}
      {vagos.length > 0 && (
        <p className="border-t border-slate-800 bg-slate-900 p-3 text-xs text-slate-400">
          Sem opinião de: {vagos.map((v) => v.cargo.toLowerCase()).join(', ')}. O cargo está vago. <Link to="/mercado?aba=treinadores" className="text-emerald-400 underline">Contratar</Link>
        </p>
      )}
    </section>
  )
}
