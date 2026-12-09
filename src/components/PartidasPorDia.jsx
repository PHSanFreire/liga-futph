import { agruparPorDia } from '../lib/partidas.js'
import AvisoPausa from './AvisoPausa.jsx'
import CartaoPartida from './CartaoPartida.jsx'

// Pausas que cabem entre duas datas (YYYY-MM-DD): começam depois da anterior e terminam antes da seguinte
const entre = (pausas, antes, depois) => pausas.filter((x) => (!antes || x.inicio > antes) && depois && x.fim < depois)

// partidas já em ordem de data e hora.
// pausas: períodos sem jogos (calendario_pausas_temporada); desde: data do jogo anterior à lista
// (para mostrar uma pausa que fica entre ele e o primeiro dia daqui).
export default function PartidasPorDia({ partidas, nomes, meuClubeId, pausas = [], desde = null }) {
  const dias = agruparPorDia(partidas)
  return (
    <div className="space-y-4">
      {dias.map(([dia, jogos], i) => {
        const faixas = entre(pausas, i === 0 ? desde : dias[i - 1][1][0].data_jogo, jogos[0].data_jogo)
        return (
          <section key={dia}>
            {faixas.map((x) => (
              <ul key={x.inicio} className="mb-3">
                <AvisoPausa pausa={x} />
              </ul>
            ))}
            <h4 className="mb-1.5 text-xs font-semibold text-slate-400">{dia}</h4>
            <ul className="space-y-2">
              {jogos.map((p) => (
                <CartaoPartida key={p.id} partida={p} nomes={nomes} meuClubeId={meuClubeId} />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
