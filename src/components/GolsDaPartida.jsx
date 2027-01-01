import { Users } from 'lucide-react'
import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { buscarGols } from '../lib/gols.js'
import { supabase } from '../lib/supabase.js'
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

// Público presente e quanto do estádio encheu. Jogo de antes dos estádios (ou falha na leitura): não mostra nada
function Publico({ partida }) {
  const buscar = useCallback(async () => {
    const [jogo, estadio] = await Promise.all([
      supabase.from('partidas').select('publico').eq('id', partida.id).maybeSingle(),
      supabase.from('estadios').select('capacidade').eq('clube_id', partida.mandante_id).maybeSingle(),
    ])
    return { data: { publico: jogo.data?.publico, capacidade: estadio.data?.capacidade } }
  }, [partida.id, partida.mandante_id])
  const { dados } = useConsulta(buscar)
  if (dados?.publico == null) return null
  const ocupacao = dados.capacidade ? Math.min(Math.round((dados.publico / dados.capacidade) * 100), 100) : null
  return (
    <p className="mb-3 flex items-center justify-center gap-1.5 text-xs text-slate-400">
      <Users aria-hidden="true" className="size-4 shrink-0" />
      <span>
        Público: <b className="text-slate-200 tabular-nums">{Number(dados.publico).toLocaleString('pt-BR')}</b>
        {ocupacao != null && ` (${ocupacao === 100 ? 'estádio lotado' : `${ocupacao}% do estádio`})`}
      </span>
    </p>
  )
}

// Público, gols da partida e, embaixo, as escalações com as trocas
export default function GolsDaPartida({ partida }) {
  const semGols = partida.gols_mandante === 0 && partida.gols_visitante === 0
  return (
    <>
      <Publico partida={partida} />
      {semGols ? <p className={aviso}>Sem gols</p> : <Lista partida={partida} />}
      <AtuacoesDaPartida partida={partida} />
      <Link to={`/jogo/${partida.id}`} className="flex min-h-11 items-center justify-center rounded-lg border border-emerald-500 text-sm font-semibold text-emerald-400">Ver o jogo completo</Link>
    </>
  )
}
