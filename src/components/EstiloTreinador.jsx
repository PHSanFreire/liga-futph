import { mentalidades, preferencias } from '../lib/staff.js'

const etiqueta = 'rounded bg-slate-800 px-1.5 py-0.5 font-medium text-slate-300'

// Força no ataque e na defesa, mentalidade, formação e tipo de jogador preferidos
export default function EstiloTreinador({ t, className = '' }) {
  if (t.ataque == null) return null
  return (
    <p className={`flex flex-wrap items-center gap-1.5 text-[11px] ${className}`}>
      <span className={etiqueta}>Ataque <b className="text-slate-100">{t.ataque}</b></span>
      <span className={etiqueta}>Defesa <b className="text-slate-100">{t.defesa}</b></span>
      <span className={etiqueta}>{mentalidades[t.mentalidade]}</span>
      <span className={etiqueta}>{t.formacao}</span>
      <span className={etiqueta}>{preferencias[t.preferencia]}</span>
    </p>
  )
}
