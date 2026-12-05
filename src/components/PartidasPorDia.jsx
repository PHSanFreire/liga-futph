import { agruparPorDia } from '../lib/partidas.js'
import CartaoPartida from './CartaoPartida.jsx'

// partidas já em ordem de data e hora
export default function PartidasPorDia({ partidas, nomes, meuClubeId }) {
  return (
    <div className="space-y-4">
      {agruparPorDia(partidas).map(([dia, jogos]) => (
        <section key={dia}>
          <h4 className="mb-1.5 text-xs font-semibold text-slate-400">{dia}</h4>
          <ul className="space-y-2">
            {jogos.map((p) => (
              <CartaoPartida key={p.id} partida={p} nomes={nomes} meuClubeId={meuClubeId} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
