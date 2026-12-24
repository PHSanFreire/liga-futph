import { corDaEnergia } from '../lib/energia.js'

// Só a barrinha, sem número. O fundo e o contorno claros deixam o preto de quem está esgotado visível no campo e nos dois temas.
export function BarraEnergia({ valor, className = '' }) {
  if (valor == null) return null
  return (
    <span aria-hidden="true" title={`Energia ${valor} de 100`} className={`block overflow-hidden rounded-full bg-[#e2e8f0] ring-1 ring-[#94a3b8]/80 ${className}`}>
      <span className="block h-full rounded-full" style={{ width: `${valor}%`, backgroundColor: corDaEnergia(valor) }} />
    </span>
  )
}

// Barrinha com o número, para o cartão e a ficha
export default function Energia({ valor, className = '' }) {
  if (valor == null) return null
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span className="sr-only">Energia</span>
      <BarraEnergia valor={valor} className="h-1.5 w-8" />
      <span className="tabular-nums">{valor}%</span>
    </span>
  )
}
