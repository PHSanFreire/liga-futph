import { Fragment, useCallback } from 'react'
import { useLiga } from '../contexts/liga.js'
import { numeroOdd, PALPITES } from '../lib/apostas.js'
import { buscarOdds } from '../lib/odds.js'
import { useConsulta } from '../lib/useConsulta.js'

const nomesDoPalpite = ['Vitória do mandante', 'Empate', 'Vitória do visitante']

// Odds de um jogo que ainda vai acontecer, numa linha pequena, do tamanho da data: só para ter ideia do favorito.
// Apostar é na tela Bets. Jogo já feito, sem odd ou com falha na leitura não mostra nada.
export default function Odds({ id, className = '' }) {
  const buscar = useCallback(async () => ({ data: id ? await buscarOdds(id) : null }), [id])
  const { dados: jogo } = useConsulta(buscar, { manter: true })
  const { hoje } = useLiga()
  if (!jogo || (!jogo.aberta && hoje && jogo.data_jogo <= hoje)) return null
  const menor = Math.min(...jogo.odds)
  return (
    <span className={`text-[11px] font-normal whitespace-nowrap text-slate-500 tabular-nums ${className}`}>
      {jogo.odds.map((odd, i) => (
        <Fragment key={PALPITES[i]}>
          {i > 0 && <span aria-hidden="true"> · </span>}
          <span aria-hidden="true">{PALPITES[i]}</span>
          <span className="sr-only">{nomesDoPalpite[i]}</span> <span className={odd === menor ? 'font-semibold text-emerald-400' : ''}>{numeroOdd(odd)}</span>
        </Fragment>
      ))}
    </span>
  )
}
