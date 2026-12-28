import { ArrowLeftRight, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePendencias } from '../contexts/pendencias.js'
import { montarAlertas } from '../lib/alertas.js'
import FaixaRolante from './FaixaRolante.jsx'

const caixa = 'flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap'

// Barrinha de avisos do Meu Clube: quem não joga a próxima, contrato acabando, cargo vago, posição sem reserva.
// trocas: [{ chave, texto }] da escalação. Some quando não há nada a avisar.
export default function AvisosDoClube({ trocas = [], className = '' }) {
  const { alertas } = usePendencias()
  const itens = [
    ...trocas.map((t) => ({
      chave: t.chave,
      no: (
        <span className={`${caixa} border-slate-700 bg-slate-900 text-slate-200`}>
          <ArrowLeftRight aria-hidden="true" className="size-3.5 shrink-0 text-amber-300" />
          {t.texto}
        </span>
      ),
    })),
    ...(alertas ? montarAlertas(alertas) : []).map((a) => ({
      chave: a.chave,
      no: (
        <Link to={a.para} draggable="false" className={`${caixa} ${a.urgente ? 'border-red-900 bg-red-950/50 text-red-300' : 'border-amber-800 bg-amber-950/50 text-amber-300'}`}>
          <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0" />
          {a.curto}
        </Link>
      ),
    })),
  ]
  if (itens.length === 0) return null
  return <FaixaRolante rotulo="Avisos do clube" itens={itens} className={className} />
}
