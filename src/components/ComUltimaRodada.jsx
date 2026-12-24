import { jogada } from '../lib/partidas.js'
import PartidasPorDia from './PartidasPorDia.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

// A última rodada com jogo disputado; antes do primeiro jogo, a primeira rodada
function rodadaEmDestaque(partidas) {
  const jogadas = partidas.filter(jogada)
  if (jogadas.length > 0) return { titulo: 'Última rodada', rodada: Math.max(...jogadas.map((p) => p.rodada)) }
  if (partidas.length > 0) return { titulo: 'Próxima rodada', rodada: Math.min(...partidas.map((p) => p.rodada)) }
  return null
}

// No computador, põe os jogos da última rodada ao lado da tabela (children). No celular, só a tabela:
// os jogos têm aba própria. partidas: só as da fase de pontos corridos.
export default function ComUltimaRodada({ partidas, nomes, meuClubeId, children }) {
  const destaque = rodadaEmDestaque(partidas)
  if (!destaque) return children
  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_23rem] xl:items-start xl:gap-5">
      <div className="min-w-0">{children}</div>
      <aside aria-label={destaque.titulo} className="hidden xl:block">
        <SectionTitle className="mb-2">
          {destaque.titulo} · {destaque.rodada}
        </SectionTitle>
        <PartidasPorDia partidas={partidas.filter((p) => p.rodada === destaque.rodada)} nomes={nomes} meuClubeId={meuClubeId} />
      </aside>
    </div>
  )
}
