import { Fragment, useCallback } from 'react'
import { useLiga } from '../contexts/liga.js'
import { usePalpites } from '../contexts/palpites.js'
import { useToast } from '../contexts/toast.js'
import { numeroOdd, PALPITES } from '../lib/apostas.js'
import { buscarOdds } from '../lib/odds.js'
import { useConsulta } from '../lib/useConsulta.js'

const nomesDoPalpite = ['Vitória do mandante', 'Empate', 'Vitória do visitante']

// Sem odd (jogo antigo, cancelado ou falha na leitura) devolve null, e a tela segue sem elas
function useOdds(id) {
  const buscar = useCallback(async () => ({ data: id ? await buscarOdds(id) : null }), [id])
  return useConsulta(buscar, { manter: true }).dados
}

const Rotulo = ({ i }) => (
  <span className="text-xs font-normal text-slate-500">
    <span aria-hidden="true">{PALPITES[i]}</span>
    <span className="sr-only">{nomesDoPalpite[i]}</span>
  </span>
)

// Três quadros 1, X e 2, com o favorito em verde. Com a aposta aberta, o toque escolhe o palpite.
// Não pode ficar dentro de outro botão ou link: aí use OddsTexto.
export default function Odds({ id, className = '' }) {
  const jogo = useOdds(id)
  const { hoje } = useLiga()
  const { cupom, meuClubeId, escolher } = usePalpites()
  const avisar = useToast()
  if (!jogo) return null

  const menor = Math.min(...jogo.odds)
  const jaFoi = !jogo.aberta && (!hoje || jogo.data_jogo <= hoje)
  const escolhido = cupom[jogo.id]?.palpite
  const meuPalpite = jogo.mandante_id === meuClubeId ? '1' : jogo.visitante_id === meuClubeId ? '2' : null
  function tocar(palpite, odd) {
    if (!jogo.aberta) avisar('As apostas deste jogo abrem 7 dias antes.')
    else if (meuPalpite && palpite !== meuPalpite) avisar('No jogo do seu clube, só dá para apostar na vitória dele.')
    else escolher(jogo, palpite, odd)
  }

  return (
    <div role="group" aria-label={jaFoi ? 'Odds antes do jogo' : 'Odds'} className={`grid grid-cols-3 gap-1.5 ${className}`}>
      {jogo.odds.map((odd, i) => {
        const palpite = PALPITES[i]
        const marcado = escolhido === palpite
        const cor = marcado ? 'border-emerald-500 bg-emerald-500 text-slate-950 [&_*]:text-slate-950' : odd === menor ? 'border-emerald-400/60 bg-emerald-950 text-emerald-400' : 'border-slate-700 text-slate-300'
        const conteudo = (
          <>
            <Rotulo i={i} />
            <span className="text-sm font-bold tabular-nums">{numeroOdd(odd)}</span>
          </>
        )
        const classe = `flex items-center justify-between rounded-lg border px-2.5 ${cor}`
        return jaFoi ? (
          <span key={palpite} className={`min-h-7 ${classe}`}>{conteudo}</span>
        ) : (
          <button key={palpite} type="button" onClick={() => tocar(palpite, odd)} aria-pressed={marcado} className={`min-h-11 ${classe}`}>{conteudo}</button>
        )
      })}
    </div>
  )
}

// Uma linha só, sem toque: para dentro de cartões que já são botão ou link
export function OddsTexto({ id, className = '' }) {
  const jogo = useOdds(id)
  if (!jogo) return null
  const menor = Math.min(...jogo.odds)
  return (
    <span className={`text-xs whitespace-nowrap tabular-nums ${className}`}>
      {jogo.odds.map((odd, i) => (
        <Fragment key={PALPITES[i]}>
          {i > 0 && <span aria-hidden="true" className="text-slate-600"> · </span>}
          <Rotulo i={i} /> <span className={odd === menor ? 'font-bold text-emerald-400' : 'text-slate-300'}>{numeroOdd(odd)}</span>
        </Fragment>
      ))}
    </span>
  )
}
