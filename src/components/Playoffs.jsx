import { montarTabela, posicoesDoPlayoff } from '../lib/divisoes.js'
import { comRotuloDePlayoff, montarConfronto } from '../lib/playoffs.js'
import { BandeiraClube } from './Bandeira.jsx'
import CartaoPartida from './CartaoPartida.jsx'
import { Vazio } from './Estado.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

function LinhaAgregado({ clubeId, posicao, gols, confronto, nomes, meuClubeId }) {
  const venceu = confronto.vencedorId === clubeId
  return (
    <li className="flex items-center gap-2">
      <span className="w-6 shrink-0 text-xs text-slate-500">{posicao}º</span>
      <span className={`min-w-0 flex-1 truncate ${clubeId === meuClubeId ? 'font-semibold text-sky-300' : ''}`}>
        <BandeiraClube id={clubeId} className="mr-1.5" />
        {nomes.get(clubeId)?.nome ?? '—'}
      </span>
      {venceu && <span className="shrink-0 rounded bg-success-500/20 px-1.5 text-[10px] font-bold text-success-400 uppercase">Subiu</span>}
      {/* Entre as pernas não há número: o agregado só aparece com o confronto terminado */}
      {confronto.encerrado && <span className="w-6 shrink-0 text-right text-lg font-bold tabular-nums">{gols}</span>}
    </li>
  )
}

// Jogos de playoff da série escolhida, com o agregado. Sem jogos, não mostra nada.
export function ConfrontoDoPlayoff({ partidas, nomes, meuClubeId, className = '' }) {
  const confronto = montarConfronto(partidas)
  if (!confronto) return null
  const jogos = comRotuloDePlayoff(partidas).filter((p) => p.fase === 'playoff').sort((a, b) => a.perna - b.perna)
  const comum = { confronto, nomes, meuClubeId }

  return (
    <section className={className}>
      <SectionTitle className="mb-2">Playoff de acesso</SectionTitle>
      <div className="mb-2 rounded-xl border border-amber-800/60 bg-slate-900 p-3 text-sm">
        <p className="mb-1.5 text-xs font-semibold text-slate-400">{confronto.encerrado ? 'Agregado' : 'Confronto em andamento'}</p>
        <ul className="space-y-1">
          <LinhaAgregado clubeId={confronto.segundoId} posicao={2} gols={confronto.agregado.segundo} {...comum} />
          <LinhaAgregado clubeId={confronto.terceiroId} posicao={3} gols={confronto.agregado.terceiro} {...comum} />
        </ul>
        {confronto.empate && (
          <p className="mt-1.5 text-xs text-amber-300">
            {confronto.penaltisId
              ? `Empate no agregado. ${nomes.get(confronto.penaltisId)?.nome ?? '—'} venceu nos pênaltis.`
              : 'Empate no agregado. Resultado dos pênaltis não registrado.'}
          </p>
        )}
      </div>
      <ul className="space-y-2">
        {jogos.map((p) => (
          <CartaoPartida key={p.id} partida={p} nomes={nomes} meuClubeId={meuClubeId} />
        ))}
      </ul>
    </section>
  )
}

// Aba "Playoffs": o confronto quando existe; antes disso, quem o jogaria hoje
export default function Playoffs({ encerrada, divisao, inscritos, linhas, partidas, nomes, meuClubeId }) {
  const posicoes = posicoesDoPlayoff(divisao)
  if (!posicoes) return <Vazio>A {divisao.nome} não tem playoff.</Vazio>
  if (partidas.some((p) => p.fase === 'playoff')) {
    return <ConfrontoDoPlayoff partidas={partidas} nomes={nomes} meuClubeId={meuClubeId} />
  }
  if (encerrada) return <Vazio>Esta temporada não teve playoff nesta série.</Vazio>

  // Só faz sentido apontar o 2º e o 3º depois que alguém jogou
  const naZona = linhas.length > 0 ? montarTabela(inscritos, linhas, nomes).slice(posicoes.primeira - 1, posicoes.ultima) : []

  return (
    <>
      <p className="mb-3 rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-300">
        O playoff começa quando a liga terminar: 2º x 3º, ida e volta. O vencedor sobe junto com o campeão.
      </p>
      {naZona.length > 0 && (
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-3">
          <h4 className="mb-1.5 text-xs font-semibold text-amber-300">Na zona de playoff hoje</h4>
          <ol className="space-y-1 text-sm">
            {naZona.map((c, i) => (
              <li key={c.clube_id} className={c.clube_id === meuClubeId ? 'font-semibold text-sky-300' : ''}>
                <span className="mr-2 inline-block w-5 text-right text-slate-500">{posicoes.primeira + i}º</span>
                {c.nome}
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  )
}
