import { Swords } from 'lucide-react'
import { useOrigens } from '../contexts/origens.js'

// Jogo entre dois clubes com dono: "Duelo: PH x João Neto". Não aparece nos outros jogos
export default function SeloDuelo({ a, b, className = '' }) {
  const { donos } = useOrigens()
  const [da, db] = [donos.get(a), donos.get(b)]
  if (!da || !db || da === db) return null
  return (
    <span className={`flex justify-center ${className}`}>
      <span className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border border-ouro/60 bg-ouro/10 px-2.5 py-0.5 text-[11px] font-bold text-ouro">
        <Swords aria-hidden="true" className="size-3.5 shrink-0" />
        <span className="truncate">Duelo: {da} x {db}</span>
      </span>
    </span>
  )
}
