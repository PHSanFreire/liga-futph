import { useCallback, useState } from 'react'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { data, moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const NOMES = { 1: 'Baixa', 2: 'Normal', 3: 'Alta', 4: 'Muito alta' }

// Multa rescisória combinada com o jogador: quanto maior, mais protegido e mais salário ele pede (RPC opcoes_multa e negociar_multa).
// propostaId: compra já acertada com o clube. jogadorId: contrato meu, até 28 dias depois de assinar ou renovar (só sobe).
// Fora desses casos o banco devolve nulo e não aparece nada
export default function NegociarMulta({ propostaId = null, jogadorId = null, nome, pedindo = false, aoConcluir }) {
  const buscar = useCallback(() => supabase.rpc('opcoes_multa', { p_proposta: propostaId, p_jogador: jogadorId }), [propostaId, jogadorId])
  const { dados: d, recarregar } = useConsulta(buscar)
  const { ocupado, executar } = useAcao()
  const [escolhido, setEscolhido] = useState(null)
  if (!d?.opcoes?.length) return null
  const opcao = d.opcoes.find((o) => o.nivel === escolhido)

  async function fechar() {
    const fim = pedindo ? ' A compra fecha na hora.' : ''
    if (!(await confirmar(`Combinar multa de ${moeda(opcao.multa)} com ${nome}, pagando ${moeda(opcao.salario)} por mês?${fim}`))) return
    executar('negociar_multa', { p_nivel: opcao.nivel, p_proposta: propostaId, p_jogador: jogadorId }, (r) => (r?.fechou ? `Fechado com ${nome}!` : `${nome} topou a multa de ${moeda(opcao.multa)}.`), () => {
      setEscolhido(null)
      recarregar()
      aoConcluir?.()
    })
  }

  return (
    <fieldset className="mt-3 rounded-lg border border-slate-800 p-3">
      <legend className="px-1 text-sm font-semibold">Negociar a multa com {nome}</legend>
      <div className="space-y-1.5">
        {d.opcoes.map((o) => {
          const atual = propostaId != null && o.nivel === d.atual
          return (
            <label key={o.nivel} className={`flex min-h-12 items-center gap-2.5 rounded-lg border px-3 py-1.5 text-sm ${o.recusa ? 'opacity-60' : 'cursor-pointer'} ${escolhido === o.nivel ? 'border-emerald-400' : 'border-slate-800'}`}>
              <input type="radio" name={`multa-${propostaId ?? jogadorId}`} disabled={ocupado || o.recusa} checked={escolhido === o.nivel} onChange={() => setEscolhido(o.nivel)} className="size-5 shrink-0 accent-emerald-500" />
              <span className="min-w-0 flex-1">
                <b>{NOMES[o.nivel]}</b>
                {atual && <span className="ml-1.5 text-xs text-success-400">combinada</span>}
                <span className="block text-xs text-slate-400">{o.recusa ? 'Ele não aceita: quer a porta aberta para um clube maior' : <>Multa de <span className="whitespace-nowrap">{moeda(o.multa)}</span></>}</span>
              </span>
              {!o.recusa && <span className="shrink-0 text-right text-xs">{moeda(o.salario)}/mês</span>}
            </label>
          )
        })}
      </div>
      <p className="mt-1.5 text-xs text-slate-500">
        {propostaId != null
          ? 'Multa maior protege mais, e ele pede salário maior.'
          : `Hoje: multa de ${moeda(d.multa)} e ${moeda(d.salario)}/mês. Dá para aumentar até ${data(d.ate)}.`}
      </p>
      <button type="button" disabled={ocupado || !opcao} onClick={fechar} className="mt-2 min-h-11 w-full rounded-lg bg-emerald-500 text-sm font-semibold text-slate-950 disabled:opacity-40">
        {ocupado ? 'Aguarde…' : pedindo ? 'Combinar e fechar a compra' : 'Combinar a multa'}
      </button>
    </fieldset>
  )
}
