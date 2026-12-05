import CartaoPartida from './CartaoPartida.jsx'
import { Vazio } from './Estado.jsx'

const PLAYOFF = 'playoff'

// O playoff vira uma "rodada" própria, depois de todas as outras
const chaveDa = (p) => (p.fase === PLAYOFF ? PLAYOFF : String(p.rodada))

export default function JogosRodadas({ partidas, nomes, meuClubeId, escolhida, aoEscolher }) {
  if (partidas.length === 0) return <Vazio>Nenhuma partida nesta competição.</Vazio>

  const ordenadas = [...partidas].sort(
    (a, b) => (a.fase === PLAYOFF) - (b.fase === PLAYOFF) || a.rodada - b.rodada,
  )
  const rodadas = [...new Set(ordenadas.map(chaveDa))]
  const inicial = ordenadas.find((p) => p.status === 'agendada') ?? ordenadas.at(-1)
  const rodada = rodadas.includes(escolhida) ? escolhida : chaveDa(inicial)
  const indice = rodadas.indexOf(rodada)
  const seta = 'rounded-lg border border-slate-700 px-4 py-2 disabled:opacity-30'

  return (
    <>
      <div className="mb-3 flex items-center gap-2">
        <button type="button" aria-label="Rodada anterior" disabled={indice <= 0} onClick={() => aoEscolher(rodadas[indice - 1])} className={seta}>‹</button>
        <select
          value={rodada}
          onChange={(e) => aoEscolher(e.target.value)}
          aria-label="Rodada"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-center text-base"
        >
          {rodadas.map((r) => (
            <option key={r} value={r}>{r === PLAYOFF ? 'Playoff' : `Rodada ${r}`}</option>
          ))}
        </select>
        <button type="button" aria-label="Próxima rodada" disabled={indice >= rodadas.length - 1} onClick={() => aoEscolher(rodadas[indice + 1])} className={seta}>›</button>
      </div>

      <ul className="space-y-2">
        {ordenadas
          .filter((p) => chaveDa(p) === rodada)
          .map((p) => (
            <CartaoPartida key={p.id} partida={p} nomes={nomes} meuClubeId={meuClubeId} />
          ))}
      </ul>
      <p className="mt-3 text-xs text-slate-500">Horários da Bahia. O resultado pode demorar até 5 minutos.</p>
    </>
  )
}
