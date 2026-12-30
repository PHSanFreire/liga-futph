import { Link } from 'react-router-dom'
import { data } from '../lib/formato.js'

// Quantas propostas o clube ainda pode abrir. vagas: RPC minhas_vagas_proposta (nula = sem limite)
export default function VagasDeProposta({ vagas }) {
  if (!vagas) return null
  const usadas = vagas.abertas + vagas.presas
  const cheio = usadas >= vagas.limite
  return (
    <div className="mb-4 rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm">
      <p className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">Propostas abertas</span>
        <b className={cheio ? 'text-amber-300' : ''}>{vagas.abertas} de {vagas.limite}</b>
      </p>
      <p className="mt-1 text-xs text-slate-400">
        {vagas.presas > 0 && `${vagas.presas === 1 ? 'Uma vaga presa' : `${vagas.presas} vagas presas`} por cancelamento; a primeira volta em ${data(vagas.solta_em)}. `}
        {cheio ? 'Para fazer outra, espere uma resposta.' : `Você ainda pode fazer ${vagas.limite - usadas}. Compra, empréstimo e pré-contrato contam juntos.`}
      </p>
      {vagas.desistencias.length > 0 && (
        <p className="mt-1 text-xs text-slate-400">
          Você desistiu de{' '}
          {vagas.desistencias.map((d, i) => (
            <span key={d.id}>
              {i > 0 && ', '}
              <Link to={`/jogadores?jogador=${d.id}`} className="text-slate-300 underline">{d.nome}</Link> (de novo em {data(d.ate)})
            </span>
          ))}
          .
        </p>
      )}
    </div>
  )
}
