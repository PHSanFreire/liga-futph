import { useCallback } from 'react'
import { buscarGols } from '../lib/gols.js'
import { useConsulta } from '../lib/useConsulta.js'
import AtuacoesDaPartida from './AtuacoesDaPartida.jsx'
import { BandeiraJogador } from './Bandeira.jsx'
import { Carregando, Erro } from './Estado.jsx'

const aviso = 'text-center text-xs text-slate-500'

function Coluna({ gols, alinhar = '' }) {
  return (
    <ul className={`min-w-0 space-y-1.5 ${alinhar}`}>
      {gols.map((g) => (
        <li key={g.id} className="break-words">
          <p className="text-xs">
            ⚽ {g.minuto}&#39; <BandeiraJogador id={g.jogador_id} className="mr-0.5" /> {g.jogador}
          </p>
          {g.assistente && (
            <p className="text-[11px] text-slate-500">
              🅰 <BandeiraJogador id={g.assistente_id} className="mr-0.5" /> {g.assistente}
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}

function Lista({ partida }) {
  const buscar = useCallback(async () => ({ data: await buscarGols(partida.id) }), [partida.id])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  // Partidas de antes do registro de gols têm placar, mas nenhuma linha
  if (dados.length === 0) return <p className={aviso}>Detalhes do jogo indisponíveis</p>

  return (
    <div className="grid grid-cols-2 gap-3">
      <Coluna gols={dados.filter((g) => g.clube_id === partida.mandante_id)} />
      <Coluna gols={dados.filter((g) => g.clube_id === partida.visitante_id)} alinhar="text-right" />
    </div>
  )
}

// Gols da partida e, embaixo, as escalações com as trocas
export default function GolsDaPartida({ partida }) {
  const semGols = partida.gols_mandante === 0 && partida.gols_visitante === 0
  return (
    <>
      {semGols ? <p className={aviso}>Sem gols</p> : <Lista partida={partida} />}
      <AtuacoesDaPartida partida={partida} />
    </>
  )
}
