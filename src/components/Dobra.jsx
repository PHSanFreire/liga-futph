import { ChevronDown } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

// Parte da tela fechada numa linha, que abre no toque.
// ancora: id da parte; um link para #ancora já abre e desce até ela
export default function Dobra({ titulo, ancora, className = 'mt-3', children }) {
  const caixa = useRef(null)
  const { hash, key: visita } = useLocation()
  useEffect(() => {
    if (!ancora || hash !== `#${ancora}`) return
    caixa.current.open = true
    caixa.current.scrollIntoView()
  }, [ancora, hash, visita])

  return (
    <details ref={caixa} id={ancora} className={`group scroll-mt-24 rounded-xl border border-slate-800 bg-slate-900 ${className}`}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-semibold text-slate-300 [&::-webkit-details-marker]:hidden">
        {titulo}
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-slate-800">{children}</div>
    </details>
  )
}
