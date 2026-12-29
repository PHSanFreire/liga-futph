import { Clock3 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLiga } from '../contexts/liga.js'
import { quandoDeVerdade } from '../lib/horaReal.js'

// Quando o jogo acontece na vida real, em letra discreta. dia: data do jogo na liga (aaaa-mm-dd), só para jogo marcado; hora: agendada_para dele.
// curta: versão da faixa de notícias; com o relógio parado, some
export default function HoraReal({ dia, hora, curta = false, className = '' }) {
  const { tempo } = useLiga()
  // "hoje", "amanhã" e "a qualquer momento" mudam com a tela aberta
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setAgora(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])
  const r = quandoDeVerdade(tempo, dia, hora, agora)
  if (!r || (curta && r.parado)) return null
  return (
    <span className={`text-[11px] font-normal text-slate-500 ${className}`}>
      <Clock3 aria-hidden="true" className="mr-1 inline size-3 align-[-1.5px]" />
      {r.parado ? `Relógio parado · ${r.texto} reais até o jogo` : `${curta ? '' : 'Hora real: '}${r.texto}`}
      {curta && <span className="sr-only"> (hora real)</span>}
    </span>
  )
}
