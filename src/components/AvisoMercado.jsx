import { Lock, LockOpen } from 'lucide-react'
import { useJanela } from '../hooks/useJanela.js'
import { data } from '../lib/formato.js'

const dias = (n) => (n === 1 ? 'falta 1 dia' : `faltam ${n} dias`)

// "Mercado aberto até 31/08/2027 (faltam 16 dias)" ou "Mercado fechado. Abre em 01/12/2027 (faltam 92 dias)"
export default function AvisoMercado({ className = '' }) {
  const janela = useJanela()
  if (!janela?.muda_em) return null
  const Icone = janela.aberta ? LockOpen : Lock
  const quando = janela.faltam > 0 ? dias(janela.faltam) : 'último dia'
  return (
    <p className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${janela.aberta ? 'border-success-400/40 text-success-400' : 'border-amber-800 text-amber-300'} ${className}`}>
      <Icone aria-hidden="true" className="size-4 shrink-0" />
      <span>
        <b>{janela.aberta ? 'Mercado aberto' : 'Mercado fechado.'}</b> {janela.aberta ? 'até' : 'Abre em'} {data(janela.muda_em)} ({quando}){janela.aberta ? '' : '. Já dá para deixar negócio acertado.'}
      </span>
    </p>
  )
}
