import { useCallback } from 'react'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const CHANCE = { baixa: 'Chance baixa', media: 'Chance média', alta: 'Chance alta' }

// Jogador que anunciou a aposentadoria (aparece em qualquer ficha) e, para quem quer contratar, o risco de ele parar no fim da temporada.
// RPC risco_aposentadoria. Sem risco, ou se a leitura falhar, não aparece nada
export default function AvisoAposentadoria({ jogadorId, trocando = false, className = '' }) {
  const buscar = useCallback(() => supabase.rpc('risco_aposentadoria', { p_jogador: Number(jogadorId) }), [jogadorId])
  const { dados: r } = useConsulta(buscar)
  if (!r || (!r.anunciou && !(trocando && r.nivel))) return null
  return (
    <div className={`rounded-xl border border-amber-800 bg-amber-950/50 p-3 text-sm text-amber-300 ${className}`}>
      <p className="font-semibold">{r.anunciou ? 'Vai se aposentar no fim da temporada' : `Tem ${r.idade} anos e pode se aposentar no fim da temporada`}</p>
      <p className="mt-0.5 text-xs">{r.anunciou ? 'Joga até lá, mas não troca mais de clube nem renova.' : `${CHANCE[r.nivel]}. Se ele parar, o valor pago não volta.`}</p>
    </div>
  )
}
