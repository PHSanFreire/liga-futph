import { useLiga } from '../contexts/liga.js'
import { data, opcoesTemporada } from '../lib/formato.js'

// Seletor de duração do contrato, em temporadas (o contrato vai até 31/12 do ano escolhido).
// contaDe: quando o contrato só começa depois (jogador emprestado), a data de onde as temporadas são contadas.
// apos: data de fim do contrato atual (renovação); opções com fim <= apos ficam desabilitadas.
export default function SeletorTemporadas({ valor, aoMudar, apos, contaDe, rotulo = 'Duração do contrato' }) {
  const { hoje } = useLiga()
  const opcoes = hoje ? opcoesTemporada(contaDe ?? hoje) : []
  return (
    <label className="block text-sm text-slate-300">
      {rotulo}
      <select
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        disabled={!hoje}
        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400 disabled:opacity-50"
      >
        {!hoje && <option value="">Aguardando a data da liga…</option>}
        {opcoes.map((o) => (
          <option key={o.n} value={o.n} disabled={Boolean(apos) && o.fim <= apos}>
            {contaDe ? `${o.n} ${o.n === 1 ? 'temporada' : 'temporadas'} (até ${data(o.fim)})` : o.rotulo}
          </option>
        ))}
      </select>
    </label>
  )
}
