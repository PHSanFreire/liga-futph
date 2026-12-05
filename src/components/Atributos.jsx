import { atributosDoJogador } from '../lib/atributos.js'

function corDaBarra(valor) {
  if (valor >= 80) return 'bg-emerald-400'
  if (valor >= 65) return 'bg-lime-400'
  if (valor >= 50) return 'bg-amber-400'
  return 'bg-red-400'
}

export default function Atributos({ jogador }) {
  return (
    <div className="space-y-2">
      {atributosDoJogador(jogador).map(({ campo, rotulo, valor }) => {
        const largura = Math.max(0, Math.min(100, valor ?? 0))
        return (
          <div key={campo} className="flex items-center gap-2 text-xs">
            <span className="w-24 shrink-0 text-slate-400">{rotulo}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
              <div className={`h-full rounded-full ${corDaBarra(largura)}`} style={{ width: `${largura}%` }} />
            </div>
            <span className="w-7 text-right font-semibold tabular-nums">{valor ?? '—'}</span>
          </div>
        )
      })}
    </div>
  )
}
