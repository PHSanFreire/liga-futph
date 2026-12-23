import { useOrigens } from '../contexts/origens.js'
import Escudo from './Escudo.jsx'

// Bandeira SVG (flag-icons). Sem código, não mostra nada.
export default function Bandeira({ codigo, pais, className = '' }) {
  if (!codigo) return null
  return (
    <span
      role="img"
      aria-label={pais ?? codigo}
      title={pais ?? undefined}
      className={`fi fi-${String(codigo).toLowerCase()} inline-block shrink-0 rounded-[2px] align-[-0.1em] text-[0.9em] ${className}`}
    />
  )
}

// Escudo + país do clube pelo id do clube. Sem escudo cadastrado, mostra só a bandeira.
export function BandeiraClube({ id, className = '' }) {
  const origem = useOrigens().clubes.get(Number(id))
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 align-middle empty:hidden ${className}`}>
      <Escudo id={id} />
      {origem && <Bandeira codigo={origem.codigo} pais={origem.pais} />}
    </span>
  )
}

// Nacionalidade do jogador pelo id do jogador
export function BandeiraJogador({ id, className }) {
  const origem = useOrigens().jogadores.get(Number(id))
  return origem ? <Bandeira codigo={origem.codigo} pais={origem.pais} className={className} /> : null
}
