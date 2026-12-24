import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { destinoDaLista } from '../lib/competicoes.js'
import Emblema from './Emblema.jsx'

// Topo da página de uma competição: voltar à lista, nome e as competições irmãs
// emblema: propriedades de Emblema, opcional.
// (séries e copa da mesma superliga, ou as duas continentais).
export default function SeletorCompeticao({ titulo, emblema, irmas, temp }) {
  return (
    <div className="mb-3">
      <Link to={destinoDaLista(temp)} className="inline-flex min-h-9 items-center gap-1 text-sm text-emerald-400">
        <ChevronLeft aria-hidden="true" className="size-4" />
        Todas as competições
      </Link>
      <h3 className="font-display mb-2 flex items-center gap-3 text-xl font-bold tracking-wide">
        {emblema && <Emblema {...emblema} />}
        {titulo}
      </h3>
      {irmas.length > 1 && (
        <nav aria-label="Competições relacionadas" className="flex gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1">
          {irmas.map((i) => (
            <Link
              key={i.chave}
              to={i.para}
              // Trocar de irmã não empilha: o "voltar" do celular leva à lista
              replace
              aria-current={i.ativa ? 'page' : undefined}
              className={`font-display flex min-h-9 flex-1 items-center justify-center rounded-lg text-sm font-semibold tracking-wide uppercase ${
                i.ativa ? 'bg-slate-700 text-emerald-300' : 'text-slate-400'
              }`}
            >
              {i.rotulo}
            </Link>
          ))}
        </nav>
      )}
    </div>
  )
}
