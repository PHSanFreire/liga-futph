import { Angry, Frown } from 'lucide-react'

export const HUMOR_BAIXO = 45 // abaixo disso o jogador está chateado

// Carinha ao lado do nome: vermelha para quem pediu para sair, amarela para quem está chateado.
// humor: linha de humor_elenco. Quem está bem não mostra nada
export default function CaraZangada({ humor, className = 'size-4' }) {
  if (!humor || (!humor.pediu && humor.humor >= HUMOR_BAIXO)) return null
  const [Icone, cor, texto] = humor.pediu ? [Angry, 'text-red-400', 'Pediu para sair'] : [Frown, 'text-amber-300', 'Chateado']
  return (
    <span title={texto} className={`inline-flex shrink-0 ${cor}`}>
      <Icone aria-hidden="true" className={className} />
      <span className="sr-only">{texto}</span>
    </span>
  )
}
