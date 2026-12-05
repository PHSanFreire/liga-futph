import { moeda } from '../lib/formato.js'
import { contagemRegressiva } from '../lib/valores.js'

// Líder, lance atual, número de lances e contagem regressiva de um leilão aberto
export default function ResumoLeilao({ leilao, usuarioId, agora }) {
  const total = leilao.lances_clube?.length ?? 0
  const encerrando = new Date(leilao.expira_em).getTime() <= agora

  return (
    <span className="block text-xs">
      Líder: <span className="font-semibold">{leilao.lider_id === usuarioId ? 'você' : (leilao.perfis?.apelido ?? '—')}</span>
      {' · '}lance {moeda(leilao.valor_atual)}
      {' · '}
      {total} {total === 1 ? 'lance' : 'lances'}
      <span className="block text-amber-300 tabular-nums">
        {encerrando ? 'Encerrando (pode levar até 5 minutos)' : `Termina em ${contagemRegressiva(leilao.expira_em, agora)}`}
      </span>
    </span>
  )
}
