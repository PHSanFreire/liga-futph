import { useState } from 'react'
import { useLiga } from '../contexts/liga.js'
import { Vazio } from './Estado.jsx'
import PartidasPorDia from './PartidasPorDia.jsx'
import Tabs from './ui/Tabs.jsx'

const PLAYOFF = 'playoff'

// O playoff vira uma "rodada" própria, depois de todas as outras; cada etapa de copa também
// (a fase de liga das continentais tem uma chave por rodada)
const chaveDa = (p) => (p.copa_id ? `copa-${p.copa_id}-${p.etapa}${p.etapa === 'grupos' ? `-${p.rodada}` : ''}` : p.fase === PLAYOFF ? PLAYOFF : String(p.rodada))
const rotuloDaRodada = (chave, partidas) => {
  if (chave === PLAYOFF) return 'Playoff'
  if (!chave.startsWith('copa-')) return `Rodada ${chave}`
  // "Copa Nacional · Oitavas" (sem Ida/Volta: a etapa reúne as duas)
  return partidas.find((p) => chaveDa(p) === chave)?.rotulo?.replace(/ · (Ida|Volta)$/, '') ?? 'Copa'
}
const ehCopa = (p) => Boolean(p.copa_id)

const doClube = (p, clubeId) => p.mandante_id === clubeId || p.visitante_id === clubeId

export default function JogosRodadas({ partidas: daLiga, partidasDeCopa = [], pausas = [], nomes, meuClubeId, escolhida, aoEscolher }) {
  const { hoje } = useLiga()
  const [soMeus, setSoMeus] = useState(false)
  // "Meus jogos" filtra pelo CLUBE (mandante ou visitante), nunca pelo grupo: na Série C o clube
  // joga contra o outro grupo
  const temMeus = Boolean(meuClubeId) && (daLiga.some((p) => doClube(p, meuClubeId)) || partidasDeCopa.length > 0)
  // Os jogos de copa do clube só entram em "Meus jogos"
  const todas = daLiga
  const partidas = soMeus && temMeus ? [...daLiga.filter((p) => doClube(p, meuClubeId)), ...partidasDeCopa] : todas
  if (todas.length === 0) return <Vazio>Nenhuma partida nesta competição.</Vazio>

  // A lista chega em ordem de data; a ordenação por rodada mantém isso dentro de cada uma
  const ordenadas = [...partidas].sort(
    (a, b) => ehCopa(a) - ehCopa(b) || (a.fase === PLAYOFF) - (b.fase === PLAYOFF) || a.rodada - b.rodada,
  )
  const rodadas = [...new Set(ordenadas.map(chaveDa))]
  // Abre na rodada do próximo jogo a partir da data da liga
  const agendadas = ordenadas.filter((p) => p.status === 'agendada')
  const inicial = agendadas.find((p) => !hoje || p.data_jogo >= hoje) ?? agendadas[0] ?? ordenadas.at(-1)
  const rodada = rodadas.includes(escolhida) ? escolhida : chaveDa(inicial)
  const indice = rodadas.indexOf(rodada)
  const daRodada = ordenadas.filter((p) => chaveDa(p) === rodada)
  // Último jogo antes desta rodada: a pausa entre os dois aparece no topo da lista
  const primeira = daRodada.reduce((m, p) => (p.data_jogo && (!m || p.data_jogo < m) ? p.data_jogo : m), null)
  const desde = ordenadas.reduce((m, p) => (primeira && p.data_jogo && p.data_jogo < primeira && (!m || p.data_jogo > m) ? p.data_jogo : m), null)
  const seta = 'rounded-lg border border-slate-700 px-4 py-2 disabled:opacity-30'

  return (
    <>
      {temMeus && (
        <Tabs
          opcoes={[
            ['todos', 'Todos os jogos'],
            ['meus', 'Meus jogos'],
          ]}
          ativa={soMeus ? 'meus' : 'todos'}
          aoMudar={(v) => setSoMeus(v === 'meus')}
          className="mb-2"
        />
      )}
      <div className="mb-3 flex items-center gap-2">
        <button type="button" aria-label="Rodada anterior" disabled={indice <= 0} onClick={() => aoEscolher(rodadas[indice - 1])} className={seta}>‹</button>
        <select
          value={rodada}
          onChange={(e) => aoEscolher(e.target.value)}
          aria-label="Rodada"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-center text-base"
        >
          {rodadas.map((r) => (
            <option key={r} value={r}>{rotuloDaRodada(r, ordenadas)}</option>
          ))}
        </select>
        <button type="button" aria-label="Próxima rodada" disabled={indice >= rodadas.length - 1} onClick={() => aoEscolher(rodadas[indice + 1])} className={seta}>›</button>
      </div>

      <PartidasPorDia partidas={daRodada} nomes={nomes} meuClubeId={meuClubeId} pausas={pausas} desde={desde} />
      <p className="mt-3 text-xs text-slate-500">Datas da liga. Todos os jogos de um dia da liga acontecem juntos, na hora real que aparece com o reloginho (horário da Bahia).</p>
    </>
  )
}
