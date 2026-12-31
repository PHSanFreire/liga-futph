import { CalendarDays, Coins, Flame, Handshake, HeartPulse, Medal, Sprout, Star, Swords, Trophy, Zap } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { useOrigens } from '../contexts/origens.js'
import { textoDaNoticia } from '../lib/disponibilidade.js'
import { data, moeda } from '../lib/formato.js'
import { dataHoraJogo } from '../lib/partidas.js'
import HoraReal from './HoraReal.jsx'
import { nomeDaCompeticao } from '../lib/superligas.js'
import { BandeiraClube, BandeiraJogador } from './Bandeira.jsx'
import FolhaInferior from './FolhaInferior.jsx'
import GolsDaPartida from './GolsDaPartida.jsx'
import Odds from './Odds.jsx'
import PosBadge from './PosBadge.jsx'
import SeloDuelo from './SeloDuelo.jsx'
import Card from './ui/Card.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

// O motivo vem pronto do banco (noticias_destaque); aqui só o ícone. Motivo novo = estrela.
const icones = {
  Duelo: Swords,
  Final: Trophy,
  Semifinal: Trophy,
  'Quartas de final': Trophy,
  'Decisão do acesso': Trophy,
  Goleada: Flame,
  Zebra: Zap,
  'Contratação de peso': Coins,
  'Maior contratação dos últimos dias': Coins,
  'Proposta de impacto': Handshake,
  'Negócio fechado': Handshake,
  'Lesão grave': HeartPulse,
  'Lesão séria': HeartPulse,
  Desfalque: HeartPulse,
  Aposentadoria: Medal,
  'Vai se aposentar': Medal,
  'Olho nele': Sprout,
}

function Motivo({ item }) {
  const vemAi = item.item_tipo === 'proximo'
  const Icone = vemAi && item.motivo !== 'Duelo' ? CalendarDays : (icones[item.motivo] ?? Star)
  return (
    <span className="flex items-center gap-1.5 pr-3 text-xs font-semibold text-ouro">
      <Icone aria-hidden="true" className="size-4 shrink-0" />
      <span className="truncate">{vemAi ? `Vem aí: ${item.motivo.toLowerCase()}` : item.motivo}</span>
    </span>
  )
}

function LinhaDoTime({ id, nome, gols, venceu }) {
  return (
    <span className={`flex items-center gap-2 ${venceu ? 'text-slate-100' : 'text-slate-400'}`}>
      <BandeiraClube id={id} />
      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{nome}</span>
      <span className="font-display text-xl leading-none font-bold tabular-nums">{gols}</span>
    </span>
  )
}

function Partida({ item, nome, aoAbrir }) {
  const saldo = item.gols_a - item.gols_b
  const superliga = useOrigens().superligas.get(item.clube_a_id)
  return (
    <button type="button" onClick={() => aoAbrir(item)} className="block h-full w-full text-left">
      <Card interativo className="flex h-full min-h-32 flex-col gap-2 p-3">
        <Motivo item={item} />
        <SeloDuelo a={item.clube_a_id} b={item.clube_b_id} className="justify-start!" />
        <span className="flex flex-1 flex-col justify-center gap-1.5">
          <LinhaDoTime id={item.clube_a_id} nome={nome(item.clube_a_id)} gols={item.gols_a} venceu={saldo >= 0} />
          <LinhaDoTime id={item.clube_b_id} nome={nome(item.clube_b_id)} gols={item.gols_b} venceu={saldo <= 0} />
        </span>
        <span className="truncate text-[11px] text-slate-500">
          {data(item.dia)} · {nomeDaCompeticao(item.competicao, superliga)} · {item.detalhe}
        </span>
      </Card>
    </button>
  )
}

function Transferencia({ item, nome }) {
  const fechada = item.status === 'aceita'
  return (
    <Link to={`/jogadores?jogador=${item.jogador_id}`} className="block h-full">
      <Card interativo className="flex h-full min-h-32 flex-col gap-2 p-3">
        <Motivo item={item} />
        <span className="flex flex-1 flex-col justify-center gap-1">
          <span className="font-display flex items-center gap-1.5 text-lg leading-tight font-bold">
            <BandeiraJogador id={item.jogador_id} />
            <span className="min-w-0 truncate">{item.jogador_nome}</span>
            <PosBadge pos={item.jogador_posicao} />
          </span>
          <span className="truncate text-sm text-slate-300">
            {nome(item.clube_b_id)} <span aria-label="para">→</span> {nome(item.clube_a_id)}
          </span>
        </span>
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-bold text-emerald-400 tabular-nums">{moeda(item.valor)}</span>
          <span className="shrink-0 text-[11px] text-slate-500">{fechada ? data(item.dia) : (item.detalhe ?? 'em negociação')}</span>
        </span>
      </Card>
    </Link>
  )
}

// Jogo grande dos próximos dias: status é a hora do jogo
function Proximo({ item, nome }) {
  const superliga = useOrigens().superligas.get(item.clube_a_id)
  return (
    <Link to="/jogos" className="block h-full">
      <Card interativo className="flex h-full min-h-32 flex-col gap-2 p-3">
        <Motivo item={item} />
        <SeloDuelo a={item.clube_a_id} b={item.clube_b_id} className="justify-start!" />
        <span className="flex flex-1 flex-col justify-center gap-1.5">
          {[item.clube_a_id, item.clube_b_id].map((id) => (
            <span key={id} className="flex items-center gap-2 text-slate-100">
              <BandeiraClube id={id} />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{nome(id)}</span>
            </span>
          ))}
        </span>
        <span className="flex flex-col text-xs font-semibold text-emerald-400">
          {dataHoraJogo(item.status)}
          <HoraReal dia={item.dia} hora={item.status} />
          <Odds id={item.partida_id} />
        </span>
        <span className="truncate text-[11px] text-slate-500">
          {nomeDaCompeticao(item.competicao, superliga)} · {item.detalhe}
        </span>
      </Card>
    </Link>
  )
}

// Lesão ou mudança de prazo dela: valor em semanas
function Lesao({ item, nome }) {
  const { texto, boa } = textoDaNoticia(item.motivo, item.valor)
  return (
    <Link to={`/jogadores?jogador=${item.jogador_id}`} className="block h-full">
      <Card interativo className="flex h-full min-h-32 flex-col gap-2 p-3">
        <Motivo item={item} />
        <span className="flex flex-1 flex-col justify-center gap-1">
          <span className="font-display flex items-center gap-1.5 text-lg leading-tight font-bold">
            <BandeiraJogador id={item.jogador_id} />
            <span className="min-w-0 truncate">{item.jogador_nome}</span>
            <PosBadge pos={item.jogador_posicao} />
          </span>
          <span className="flex items-center gap-1.5 text-sm text-slate-300">
            <BandeiraClube id={item.clube_a_id} />
            <span className="truncate">{nome(item.clube_a_id)}</span>
          </span>
        </span>
        <span className="flex items-baseline justify-between gap-2">
          <span className={`text-sm font-bold first-letter:uppercase ${boa ? 'text-success-400' : 'text-red-400'}`}>{texto}</span>
          <span className="shrink-0 text-[11px] text-slate-500">{data(item.dia)}</span>
        </span>
      </Card>
    </Link>
  )
}

// Craque que parou ou anunciou que vai parar (motivo): valor é a idade; status, a maior nota da carreira
function Aposentadoria({ item, nome }) {
  return (
    <Link to={`/jogadores?jogador=${item.jogador_id}`} className="block h-full">
      <Card interativo className="flex h-full min-h-32 flex-col gap-2 p-3">
        <Motivo item={item} />
        <span className="flex flex-1 flex-col justify-center gap-1">
          <span className="font-display flex items-center gap-1.5 text-lg leading-tight font-bold">
            <BandeiraJogador id={item.jogador_id} />
            <span className="min-w-0 truncate">{item.jogador_nome}</span>
            <PosBadge pos={item.jogador_posicao} />
          </span>
          {item.clube_a_id && (
            <span className="flex items-center gap-1.5 text-sm text-slate-300">
              <BandeiraClube id={item.clube_a_id} />
              <span className="truncate">{nome(item.clube_a_id)}</span>
            </span>
          )}
        </span>
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-bold text-ouro">{item.motivo === 'Vai se aposentar' ? `Última temporada, aos ${Number(item.valor)} anos` : `Parou aos ${Number(item.valor)} anos`} · auge {item.status}</span>
          <span className="shrink-0 text-[11px] text-slate-500">{data(item.dia)}</span>
        </span>
      </Card>
    </Link>
  )
}

// Jovem fora de série que acabou de surgir na base (RPC joias_da_base)
function Joia({ item, nome }) {
  return (
    <Link to={`/jogadores?jogador=${item.jogador_id}`} className="block h-full">
      <Card interativo className="flex h-full min-h-32 flex-col gap-2 p-3">
        <Motivo item={item} />
        <span className="flex flex-1 flex-col justify-center gap-1">
          <span className="font-display flex items-center gap-1.5 text-lg leading-tight font-bold">
            <BandeiraJogador id={item.jogador_id} />
            <span className="min-w-0 truncate">{item.jogador_nome}</span>
            <PosBadge pos={item.jogador_posicao} />
          </span>
          <span className="flex items-center gap-1.5 text-sm text-slate-300">
            <BandeiraClube id={item.clube_a_id} />
            <span className="truncate">{nome(item.clube_a_id)}</span>
          </span>
        </span>
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-bold text-ouro">{Number(item.valor)} anos, chama a atenção na base</span>
          <span className="shrink-0 text-[11px] text-slate-500">{data(item.dia)}</span>
        </span>
      </Card>
    </Link>
  )
}

// direita: algo no canto do título (a tela inicial põe "Ver todas").
// "Principais": no celular, cartões que passam para o lado; no computador, coluna à direita da lista
export default function DestaquesNoticias({ itens, nomes, direita }) {
  const [aberta, setAberta] = useState(null)
  const { superligas } = useOrigens()
  const fechar = useCallback(() => setAberta(null), [])
  const nome = (id) => nomes.get(id)?.nome ?? 'Agente livre'

  return (
    <aside aria-label="Notícias principais" className="shrink-0 lg:order-2 lg:w-80 lg:overflow-y-auto lg:[scrollbar-width:thin]">
      <SectionTitle className="mb-2" direita={direita}>Principais</SectionTitle>
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2.5 relative overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
        {itens.map((item) => (
          <li key={`${item.item_tipo}-${item.ref_id}`} className={`shrink-0 snap-start lg:w-auto ${itens.length === 1 ? 'w-full' : 'w-[78%] sm:w-72'}`}>
            {item.item_tipo === 'partida' ? <Partida item={item} nome={nome} aoAbrir={setAberta} /> : item.item_tipo === 'proximo' ? <Proximo item={item} nome={nome} /> : item.item_tipo === 'lesao' ? <Lesao item={item} nome={nome} /> : item.item_tipo === 'aposentadoria' ? <Aposentadoria item={item} nome={nome} /> : item.item_tipo === 'joia' ? <Joia item={item} nome={nome} /> : <Transferencia item={item} nome={nome} />}
          </li>
        ))}
      </ul>
      {aberta && (
        <FolhaInferior titulo={`${nome(aberta.clube_a_id)} ${aberta.gols_a} x ${aberta.gols_b} ${nome(aberta.clube_b_id)}`} aoFechar={fechar}>
          <p className="text-center text-xs text-slate-400">
            {data(aberta.dia)} · {nomeDaCompeticao(aberta.competicao, superligas.get(aberta.clube_a_id))} · {aberta.detalhe}
          </p>
          <GolsDaPartida
            partida={{
              id: aberta.partida_id,
              mandante_id: aberta.clube_a_id,
              visitante_id: aberta.clube_b_id,
              gols_mandante: aberta.gols_a,
              gols_visitante: aberta.gols_b,
            }}
          />
        </FolhaInferior>
      )}
    </aside>
  )
}
