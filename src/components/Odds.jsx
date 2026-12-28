import { useCallback } from 'react'
import { useLiga } from '../contexts/liga.js'
import { numeroOdd, PALPITES } from '../lib/apostas.js'
import { buscarOdds } from '../lib/odds.js'
import { useConsulta } from '../lib/useConsulta.js'

const nomesDoPalpite = ['Vitória do mandante', 'Empate', 'Vitória do visitante']

// Odds de um jogo que ainda vai acontecer, num quadrinho de três partes: mandante, empate no meio e visitante.
// Sem 1, X e 2, por pedido do PH.
// Apostar é na tela Bets. Jogo já feito, sem odd ou com falha na leitura não mostra nada.
export default function Odds({ id, className = '' }) {
  const buscar = useCallback(async () => ({ data: id ? await buscarOdds(id) : null }), [id])
  const { dados: jogo } = useConsulta(buscar, { manter: true })
  const { hoje } = useLiga()
  if (!jogo || (!jogo.aberta && hoje && jogo.data_jogo <= hoje)) return null
  const menor = Math.min(...jogo.odds)
  return (
    <span className={className}>
      <span className="inline-grid grid-cols-3 divide-x divide-slate-700 overflow-hidden rounded-md border border-slate-700 text-center align-middle text-[11px] leading-4 font-normal text-slate-400 tabular-nums">
        {jogo.odds.map((odd, i) => (
          <span key={PALPITES[i]} className={`px-1.5 ${i === 1 ? 'bg-slate-800' : ''} ${odd === menor ? 'font-bold text-emerald-400' : ''}`}>
            <span className="sr-only">{nomesDoPalpite[i]} </span>
            {numeroOdd(odd)}
          </span>
        ))}
      </span>
    </span>
  )
}
