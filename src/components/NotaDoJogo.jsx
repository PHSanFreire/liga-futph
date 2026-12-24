import { corDaNota, textoDaNota } from '../lib/premios.js'

// Nota do jogador numa partida (0 a 10). Sem nota, não mostra nada.
export default function NotaDoJogo({ nota, className = '' }) {
  if (nota == null) return null
  return (
    <span aria-label={`Nota ${textoDaNota(nota)}`} className={`font-display shrink-0 font-bold tabular-nums ${corDaNota(nota)} ${className}`}>
      {textoDaNota(nota)}
    </span>
  )
}
