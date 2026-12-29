import { useCallback } from 'react'
import { useLiga } from '../contexts/liga.js'
import { buscarDisponibilidade, textoFora, textoGravidade } from '../lib/disponibilidade.js'
import { data } from '../lib/formato.js'
import { useConsulta } from '../lib/useConsulta.js'

// Jogador machucado ou suspenso: aviso na ficha dele, em qualquer clube. A lesão é do jogador e vai junto na troca de clube.
// Sem lesão, ou se a leitura falhar, não aparece nada. trocando: ficha de quem quer contratar
export default function AvisoFora({ jogadorId, trocando = false, className = '' }) {
  const { hoje } = useLiga()
  const buscar = useCallback(async () => ({ data: (await buscarDisponibilidade([Number(jogadorId)])).fora.get(Number(jogadorId)) ?? null }), [jogadorId])
  const { dados: i } = useConsulta(buscar)
  if (!i) return null
  return (
    <div className={`rounded-xl border border-red-800 bg-red-950 p-3 text-sm text-red-300 ${className}`}>
      <p className="font-semibold">
        {textoGravidade(i)}
        {i.motivo === 'lesao' && ` · ${textoFora(i, hoje)}`}
      </p>
      <p className="mt-0.5 text-xs">
        {i.volta_em ? `Volta por volta de ${data(i.volta_em)}.` : `${textoFora(i, hoje)}.`}
        {trocando && (i.motivo === 'lesao' ? ' Se você contratar, ele chega machucado.' : ' Se você contratar, a suspensão vai junto.')}
      </p>
    </div>
  )
}
