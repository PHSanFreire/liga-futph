import { useCallback } from 'react'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const textos = {
  cresce: (d) => <>Pode chegar a <b className="text-success-400">{d.min} a {d.max}</b> de nota.</>,
  auge: () => <>Está no auge: deve manter a nota por enquanto.</>,
  cai: () => <>Já passou do auge: a nota tende a cair.</>,
}

// Estimativa do scout do meu clube (RPC scout_jogador). Sem clube ou com os departamentos desligados, não mostra nada.
// naLista: sem caixa própria, para entrar na lista da OpiniaoComissao
export default function ScoutJogador({ jogadorId, naLista = false, className = '' }) {
  const buscar = useCallback(() => supabase.rpc('scout_jogador', { p_jogador: jogadorId }), [jogadorId])
  const { dados } = useConsulta(buscar)
  if (!dados?.ativo) return null
  const texto = dados.sem ? 'Seu clube está sem scout. Contrate um para estimar a evolução.' : textos[dados.fase]?.(dados)
  if (naLista) {
    return (
      <div className="text-sm">
        <p className="text-xs">
          <b className="text-emerald-400">Scout</b>
          {dados.scout && <span className="text-slate-500"> · {dados.scout}</span>}
        </p>
        <p>{texto}</p>
      </div>
    )
  }
  return (
    <p className={`rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-300 ${className}`}>
      <span className="mr-1.5 font-semibold text-emerald-400">Scout</span>
      {texto}
      {dados.scout && <span className="block text-[11px] text-slate-500">Opinião de {dados.scout}</span>}
    </p>
  )
}
