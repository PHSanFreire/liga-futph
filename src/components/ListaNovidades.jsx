import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { data } from '../lib/formato.js'
import { marcarVistas, naoVistas, NOVIDADES } from '../lib/novidades.js'

// Notícias > Novidades: o que mudou no jogo. Abrir a lista já conta como visto
export default function ListaNovidades() {
  const [novas] = useState(() => new Set(naoVistas().map((n) => n.id)))
  useEffect(marcarVistas, [])
  return (
    <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain">
      {NOVIDADES.map((n) => (
        <li key={n.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
          <p className="flex items-center gap-2 text-xs text-slate-500">
            {data(n.dia)}
            {novas.has(n.id) && <span className="rounded-full bg-sky-950 px-2 py-0.5 font-semibold text-sky-300">Nova</span>}
          </p>
          <h3 className="mt-1 font-semibold">{n.titulo}</h3>
          <p className="mt-1 text-sm text-slate-300">{n.texto}</p>
          <Link to={n.para} className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-emerald-400">{n.botao}</Link>
        </li>
      ))}
    </ul>
  )
}
