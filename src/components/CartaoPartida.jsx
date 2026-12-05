import { horarioBahia, jogada } from '../lib/partidas.js'

export default function CartaoPartida({ partida: p, nomes, meuClubeId }) {
  const meu = p.mandante_id === meuClubeId || p.visitante_id === meuClubeId
  const nome = (id) => nomes.get(id)?.nome ?? '—'

  return (
    <li className={`rounded-xl border p-3 ${meu ? 'border-sky-700 bg-sky-950/60' : 'border-slate-800 bg-slate-900'}`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 text-sm">
        <span className="truncate text-right font-medium">{nome(p.mandante_id)}</span>
        <span className="min-w-12 text-center font-bold tabular-nums">
          {jogada(p) ? `${p.gols_mandante ?? '–'} x ${p.gols_visitante ?? '–'}` : 'x'}
        </span>
        <span className="truncate font-medium">{nome(p.visitante_id)}</span>
      </div>
      {jogada(p) && p.vencedor_penaltis_id !== null && (
        <p className="mt-1 text-center text-xs font-medium break-words text-emerald-400">(pen. {nome(p.vencedor_penaltis_id)})</p>
      )}
      <p className="mt-1 text-center text-xs text-slate-500">
        {p.status === 'agendada' && horarioBahia(p.agendada_para)}
        {p.status === 'simulada' && 'Encerrado'}
        {p.status === 'wo' && <span className="font-semibold text-amber-300">W.O.</span>}
        {p.status === 'cancelada' && 'Cancelado'}
      </p>
    </li>
  )
}
