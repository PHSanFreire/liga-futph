import { ChevronRight, Megaphone } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { naoVistas } from '../lib/novidades.js'

// Início: o que mudou no jogo desde a última vez que a pessoa abriu as novidades
export default function AvisoNovidades() {
  const [novas] = useState(naoVistas)
  if (novas.length === 0) return null
  return (
    <Link to="/noticias?ver=novidades" className="flex min-h-11 items-center gap-3 rounded-xl border border-sky-700 bg-sky-950/60 p-3 text-sm">
      <Megaphone aria-hidden="true" className="size-5 shrink-0 text-sky-300" />
      <span className="min-w-0 flex-1">
        <b className="block">{novas.length === 1 ? 'Novidade no jogo' : `${novas.length} novidades no jogo`}</b>
        <span className="block text-xs text-slate-300">{novas[0].titulo}{novas.length > 1 && ' e mais'}</span>
      </span>
      <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-slate-400" />
    </Link>
  )
}
