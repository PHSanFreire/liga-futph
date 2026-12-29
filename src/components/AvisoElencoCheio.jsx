import { ChevronRight, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePendencias } from '../contexts/pendencias.js'
import { montarAlertas } from '../lib/alertas.js'

// Mercado: elenco no limite com proposta ainda aberta. Sem vaga, ela cai (alertas_do_clube().cheio)
export default function AvisoElencoCheio() {
  const { alertas } = usePendencias()
  const aviso = alertas && montarAlertas(alertas).find((a) => a.chave === 'cheio')
  if (!aviso) return null
  return (
    <Link to={aviso.para} className="mb-3 flex min-h-12 items-center gap-3 rounded-xl border border-red-900 bg-red-950/50 px-3 py-2 text-red-300">
      <TriangleAlert aria-hidden="true" className="size-5 shrink-0" />
      <span className="min-w-0 flex-1">
        <b className="block text-sm">{aviso.titulo}</b>
        <span className="block text-xs">{aviso.texto}</span>
      </span>
      <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
    </Link>
  )
}
