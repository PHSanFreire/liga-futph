import { ArrowLeftRight, Swords, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePendencias } from '../contexts/pendencias.js'
import { montarAlertas } from '../lib/alertas.js'
import FaixaRolante from './FaixaRolante.jsx'

const caixa = 'flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap'

// Barrinha de avisos do Meu Clube: jogo contra outro dono, quem não joga a próxima, contrato acabando, cargo vago, posição sem reserva.
// trocas: [{ chave, texto }] da escalação. urgentes: [{ chave, urgente, curto, para }], entram na frente de tudo. Some quando não há nada a avisar.
export default function AvisosDoClube({ trocas = [], urgentes = [], className = '' }) {
  const { alertas } = usePendencias()
  const aviso = (a) => ({
    chave: a.chave,
    no: (
      <Link to={a.para} draggable="false" className={`${caixa} ${a.duelo ? 'border-ouro/60 bg-ouro/10 text-ouro' : a.urgente ? 'border-red-900 bg-red-950/50 text-red-300' : 'border-amber-800 bg-amber-950/50 text-amber-300'}`}>
        {a.duelo ? <Swords aria-hidden="true" className="size-3.5 shrink-0" /> : <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0" />}
        {a.curto}
      </Link>
    ),
  })
  const meus = alertas ? montarAlertas(alertas) : []
  const itens = [
    ...meus.filter((a) => a.duelo).map(aviso),
    ...urgentes.map(aviso),
    ...trocas.map((t) => ({
      chave: t.chave,
      no: (
        <span className={`${caixa} border-slate-700 bg-slate-900 text-slate-200`}>
          <ArrowLeftRight aria-hidden="true" className="size-3.5 shrink-0 text-amber-300" />
          {t.texto}
        </span>
      ),
    })),
    ...meus.filter((a) => !a.duelo).map(aviso),
  ]
  if (itens.length === 0) return null
  return <FaixaRolante rotulo="Avisos do clube" itens={itens} className={className} />
}
