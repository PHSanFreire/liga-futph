import { ChevronRight, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePendencias } from '../contexts/pendencias.js'
import { textoParado } from '../lib/alertas.js'

// Início: dono que só entra para olhar e não mexe no clube (alertas_do_clube().parado)
export default function AvisoParado() {
  const { alertas } = usePendencias()
  const parado = alertas?.parado
  if (!parado) return null
  return (
    <Link to="/meu-clube#escalacao" className="flex min-h-12 items-center gap-3 rounded-xl border border-red-900 bg-red-950/50 px-3 py-2 text-red-300">
      <TriangleAlert aria-hidden="true" className="size-5 shrink-0" />
      <span className="min-w-0 flex-1">
        <b className="block text-sm">Seu clube está parado há {parado.dias} dias</b>
        <span className="block text-xs">{textoParado(parado)}</span>
      </span>
      <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
    </Link>
  )
}
