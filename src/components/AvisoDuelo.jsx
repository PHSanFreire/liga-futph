import { ChevronRight, Swords } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePendencias } from '../contexts/pendencias.js'
import { dataHoraJogo } from '../lib/partidas.js'
import Escudo from './Escudo.jsx'
import HoraReal from './HoraReal.jsx'

// Início: meu próximo jogo contra outro dono, nos 15 dias da liga antes dele (alertas_do_clube). Só o mais perto
export default function AvisoDuelo() {
  const { alertas } = usePendencias()
  const d = alertas?.duelos?.[0]
  if (!d) return null
  return (
    <Link to="/meu-clube#escalacao" className="flex items-center gap-3 rounded-xl border-2 border-ouro/70 bg-ouro/10 px-3 py-2.5">
      <Swords aria-hidden="true" className="size-6 shrink-0 text-ouro" />
      <span className="min-w-0 flex-1">
        <b className="font-display block truncate text-base leading-tight text-ouro">Duelo contra {d.apelido}</b>
        <span className="flex items-center gap-1.5 text-sm font-medium">
          <span className="shrink-0 text-xs font-normal text-slate-400">{d.em_casa ? 'em casa contra' : 'fora contra'}</span>
          <Escudo id={d.adversario_id} className="size-4" />
          <span className="truncate">{d.adversario}</span>
        </span>
        <span className="block text-xs text-slate-400">
          {d.competicao} · {dataHoraJogo(d.hora)}
        </span>
        <HoraReal dia={d.dia} hora={d.hora} className="block" />
      </span>
      <span className="flex shrink-0 items-center text-xs font-semibold text-ouro">
        Escalar
        <ChevronRight aria-hidden="true" className="size-4" />
      </span>
    </Link>
  )
}
