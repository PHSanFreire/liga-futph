import { ChevronRight, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePendencias } from '../contexts/pendencias.js'
import { montarAlertas } from '../lib/alertas.js'

const A_VISTA = 4

// Início (no Meu Clube é a barrinha AvisosDoClube): contrato acabando, cargo vago e posição sem reserva
export default function AlertasDoClube({ className = '' }) {
  const { alertas } = usePendencias()
  const [todos, setTodos] = useState(false)
  if (!alertas) return null
  const lista = montarAlertas(alertas)
  if (lista.length === 0) return null
  return (
    <section aria-label="Alertas do clube" className={className}>
      <ul className="space-y-2">
        {(todos ? lista : lista.slice(0, A_VISTA)).map((i) => (
          <li key={i.chave}>
            <Link to={i.para} className={`flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2 ${i.urgente ? 'border-red-900 bg-red-950/50 text-red-300' : 'border-amber-800 bg-amber-950/50 text-amber-300'}`}>
              <TriangleAlert aria-hidden="true" className="size-5 shrink-0" />
              <span className="min-w-0 flex-1">
                <b className="block text-sm">{i.titulo}</b>
                <span className="block text-xs">{i.texto}</span>
              </span>
              <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
      {lista.length > A_VISTA && (
        <button type="button" onClick={() => setTodos((t) => !t)} aria-expanded={todos} className="mt-1 min-h-11 w-full text-sm font-semibold text-emerald-400">
          {todos ? 'Ver menos' : `Ver mais ${lista.length - A_VISTA}`}
        </button>
      )}
    </section>
  )
}
