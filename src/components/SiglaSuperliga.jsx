import { useOrigens } from '../contexts/origens.js'

// Sigla da superliga do clube ("BRI"), ao lado do nome nas copas. Sem dado, não mostra nada.
export default function SiglaSuperliga({ id, className = '' }) {
  const superliga = useOrigens().superligas.get(id)
  if (!superliga) return null
  return (
    <abbr title={superliga.nome} className={`shrink-0 rounded bg-slate-800 px-1 text-[9px] font-bold tracking-wide text-slate-400 no-underline ${className}`}>
      {superliga.sigla}
    </abbr>
  )
}
