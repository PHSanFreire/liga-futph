import { textoDaNoticia } from '../lib/disponibilidade.js'
import { HeartPulse, Medal, Pause, Play } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BandeiraClube, BandeiraJogador } from '../components/Bandeira.jsx'
import CalendarioJogos from '../components/CalendarioJogos.jsx'
import DestaquesNoticias from '../components/DestaquesNoticias.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import ListaNovidades from '../components/ListaNovidades.jsx'
import GolsDaPartida from '../components/GolsDaPartida.jsx'
import PosBadge from '../components/PosBadge.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import Tabs from '../components/ui/Tabs.jsx'
import { useAuth } from '../contexts/auth.js'
import { useOrigens } from '../contexts/origens.js'
import { useAutoRolagem } from '../hooks/useAutoRolagem.js'
import { buscarClubes, exigir } from '../lib/dados.js'
import { data, moeda } from '../lib/formato.js'
import { nomeDaCompeticao } from '../lib/superligas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const LIMITE = 200
const CHAVE_ROLAGEM = 'noticias-rolagem-automatica'

// Escolha do usuário ('ligada' | 'desligada'); sem escolha, vale o padrão (desligada se o
// sistema pede menos movimento). localStorage pode estar bloqueado.
function lerRolagem() {
  try {
    const guardada = localStorage.getItem(CHAVE_ROLAGEM)
    if (guardada === 'ligada') return true
    if (guardada === 'desligada') return false
  } catch {
    // sem localStorage: segue o padrão
  }
  try {
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return true
  }
}

// Selos de status das propostas (transferência e empréstimo)
const selos = {
  pendente: ['Pendente', 'bg-slate-800 text-slate-300'],
  acertada: ['Negócio fechado', 'bg-success-950 text-success-300'], // esperando a janela ou o fim do empréstimo
  aceita: ['Contratação concluída', 'bg-success-950 text-success-300'],
  recusada: ['Recusada', 'bg-red-950 text-red-300'],
  cancelada: ['Cancelada', 'bg-slate-800 text-slate-500'],
}
const seloDe = (status, emprestimo) => {
  const [texto, cor] = selos[status] ?? [status ? status[0].toUpperCase() + status.slice(1) : '—', 'bg-slate-800 text-slate-500']
  return [status === 'aceita' && emprestimo ? 'Empréstimo concluído' : texto, cor]
}

// Etiqueta por competição (sem verde, vermelho nem cinza, que são dos selos de status)
const competicoes = {
  'Série A': 'bg-yellow-400/15 text-yellow-300',
  'Série B': 'bg-cyan-400/15 text-cyan-300',
  'Série C': 'bg-violet-400/15 text-violet-300',
  'Liga dos Campeões': 'bg-blue-400/15 text-blue-300',
  'Liga Continental': 'bg-pink-400/15 text-pink-300',
}
// As Copas Nacionais têm o nome da superliga ("Copa Britânica")
const corDaCompeticao = (nome) =>
  competicoes[nome] ?? (nome.startsWith('Copa ') ? 'bg-orange-400/15 text-orange-300' : 'bg-slate-700/40 text-slate-300')

const origens = { maquina: 'Clube-máquina', humano: 'Dono humano' }

function Clube({ id, nomes }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5 font-medium">
      <BandeiraClube id={id} />
      <Link to={`/clubes/${id}`} className="min-w-0 hover:underline">{nomes.get(id)?.nome ?? '—'}</Link>
    </span>
  )
}

function Jogador({ item }) {
  return item.jogador_id ? (
    <span className="flex min-w-0 items-center gap-1.5 font-medium text-slate-100">
      <BandeiraJogador id={item.jogador_id} />
      <Link to={`/jogadores?jogador=${item.jogador_id}`} className="min-w-0 hover:underline">{item.jogador_nome ?? '—'}</Link>
      <PosBadge pos={item.jogador_posicao} />
    </span>
  ) : (
    <span className="font-medium text-slate-100">{item.jogador_nome ?? '—'}</span>
  )
}

const caixa = (meu) => `rounded-xl border ${meu ? 'border-sky-700 bg-sky-950/60' : 'border-slate-800 bg-slate-900'}`

// Partida: toque abre os gols e assistências (mesmo componente do calendário)
function CartaoPartidaNoticia({ item, nomes, meuClubeId }) {
  const [aberto, setAberto] = useState(false)
  // Nos jogos das séries, os dois clubes são da mesma superliga
  const superliga = useOrigens().superligas.get(item.clube_a_id)
  const meu = Boolean(meuClubeId) && (item.clube_a_id === meuClubeId || item.clube_b_id === meuClubeId)
  const nome = (id) => nomes.get(id)?.nome ?? '—'
  const partida = {
    id: item.partida_id,
    mandante_id: item.clube_a_id,
    visitante_id: item.clube_b_id,
    gols_mandante: item.gols_a,
    gols_visitante: item.gols_b,
  }
  return (
    <li className={caixa(meu)}>
      <button type="button" onClick={() => setAberto((a) => !a)} aria-expanded={aberto} className="block w-full p-3">
        {(item.competicao || item.detalhe) && (
          <span className="mb-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[11px]">
            {item.competicao && (
              <span className={`rounded-full px-2 py-0.5 font-semibold ${corDaCompeticao(item.competicao)}`}>{nomeDaCompeticao(item.competicao, superliga)}</span>
            )}
            {item.detalhe && <span className="text-slate-400">{item.detalhe}</span>}
          </span>
        )}
        <span className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 text-sm">
          <span className="flex items-center justify-end gap-1 truncate font-medium">
            <span className="truncate">{nome(item.clube_a_id)}</span>
            <BandeiraClube id={item.clube_a_id} />
          </span>
          <span className="min-w-12 text-center font-bold tabular-nums">{item.gols_a ?? '–'} x {item.gols_b ?? '–'}</span>
          <span className="flex items-center gap-1 truncate font-medium">
            <BandeiraClube id={item.clube_b_id} />
            <span className="truncate">{nome(item.clube_b_id)}</span>
          </span>
        </span>
        <span aria-hidden="true" className="mt-1 block text-center text-xs text-slate-500">{aberto ? '▲' : '▼'}</span>
      </button>
      {aberto && (
        <div className="border-t border-slate-800 p-3">
          <GolsDaPartida partida={partida} />
        </div>
      )}
    </li>
  )
}

// Transferência e empréstimo: clube_a compra/toma emprestado, clube_b vende/empresta
function CartaoProposta({ item, nomes, meuClubeId }) {
  const emprestimo = item.item_tipo === 'emprestimo'
  const meu = Boolean(meuClubeId) && (item.clube_a_id === meuClubeId || item.clube_b_id === meuClubeId)
  // O banco manda o detalhe só quando todos aceitaram e falta o dia da mudança
  const acertada = !emprestimo && item.status === 'pendente' && Boolean(item.detalhe)
  const [textoSelo, corSelo] = seloDe(acertada ? 'acertada' : item.status, emprestimo)
  return (
    <li className={`${caixa(meu)} p-3`}>
      {/* Cada pedaço da frase é centralizado na linha: o escudo não empurra o texto */}
      <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm break-words text-slate-300">
        <Clube id={item.clube_a_id} nomes={nomes} />
        <span>{acertada ? 'fechou com' : !emprestimo ? 'fez proposta por' : item.status === 'aceita' ? 'pegou emprestado' : 'pediu emprestado'}</span>
        <Jogador item={item} />
        {item.clube_b_id ? (
          <span className="flex min-w-0 items-center">
            (<Clube id={item.clube_b_id} nomes={nomes} />)
          </span>
        ) : (
          <span>(agente livre)</span>
        )}
        {item.valor !== null && item.valor !== undefined && (
          <span>
            — <span className="font-semibold text-slate-100 tabular-nums">{emprestimo ? `taxa ${moeda(item.valor)}` : moeda(item.valor)}</span>
          </span>
        )}
      </p>
      {item.detalhe && <p className="mt-1 text-xs break-words text-slate-500">{item.detalhe}</p>}
      <p className="mt-2 flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${corSelo}`}>{textoSelo}</span>
        {origens[item.origem] && <span className="text-[11px] text-slate-500">{origens[item.origem]}</span>}
      </p>
    </li>
  )
}

// Lesão que virou notícia: valor é o número de jogos fora; status, a gravidade
function CartaoLesao({ item, nomes, meuClubeId }) {
  const { texto, boa } = textoDaNoticia(item.status, item.valor)
  return (
    <li className={`${caixa(Boolean(meuClubeId) && item.clube_a_id === meuClubeId)} flex items-start gap-3 p-3`}>
      <HeartPulse aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-red-400" />
      <div className="min-w-0 text-sm">
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-slate-300">
          <Jogador item={item} />
          <span className="flex min-w-0 items-center">
            (<Clube id={item.clube_a_id} nomes={nomes} />)
          </span>
        </p>
        <p className="mt-1 text-xs text-slate-400">
          <b className={boa ? 'text-success-400' : 'text-red-400'}>{item.status}</b>: {texto}
        </p>
      </div>
    </li>
  )
}

// Jogador que parou: valor é a idade; status, a maior nota da carreira
function CartaoAposentadoria({ item, nomes, meuClubeId }) {
  return (
    <li className={`${caixa(Boolean(meuClubeId) && item.clube_a_id === meuClubeId)} flex items-start gap-3 p-3`}>
      <Medal aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-ouro" />
      <div className="min-w-0 text-sm">
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-slate-300">
          <Jogador item={item} />
          {item.clube_a_id && (
            <span className="flex min-w-0 items-center">
              (<Clube id={item.clube_a_id} nomes={nomes} />)
            </span>
          )}
        </p>
        <p className="mt-1 text-xs text-slate-400">
          <b className="text-ouro">Se aposentou</b> aos {Number(item.valor)} anos. Maior nota da carreira: {item.status}
        </p>
      </div>
    </li>
  )
}

function CartaoTexto({ item, meuClubeId }) {
  return (
    <li className={`${caixa(Boolean(meuClubeId) && item.clube_a_id === meuClubeId)} flex items-center gap-3 p-3`}>
      {item.clube_a_id ? <BandeiraClube id={item.clube_a_id} /> : <span aria-hidden="true" className="text-xl">📰</span>}
      <p className="min-w-0 text-sm break-words">{item.detalhe ?? item.origem}</p>
    </li>
  )
}

function Cartao({ item, nomes, meuClubeId }) {
  if (item.item_tipo === 'partida') return <CartaoPartidaNoticia item={item} nomes={nomes} meuClubeId={meuClubeId} />
  if (item.item_tipo === 'transferencia' || item.item_tipo === 'emprestimo') return <CartaoProposta item={item} nomes={nomes} meuClubeId={meuClubeId} />
  if (item.item_tipo === 'lesao') return <CartaoLesao item={item} nomes={nomes} meuClubeId={meuClubeId} />
  if (item.item_tipo === 'aposentadoria') return <CartaoAposentadoria item={item} nomes={nomes} meuClubeId={meuClubeId} />
  return <CartaoTexto item={item} meuClubeId={meuClubeId} />
}

// Já vem em ordem (dia desc, quando desc): só agrupa dias vizinhos
function porDia(itens) {
  const dias = []
  for (const item of itens) {
    const ultimo = dias.at(-1)
    if (ultimo && ultimo.dia === item.dia) ultimo.itens.push(item)
    else dias.push({ dia: item.dia, itens: [item] })
  }
  return dias
}

const doClube = (item, id) => item.clube_a_id === id || item.clube_b_id === id

// Manchetes escritas no banco (_imprensa_do_dia, _imprensa_caixa e pedido para sair)
const daImprensa = (i) => ['imprensa', 'caixa', 'jogador_insatisfeito'].includes(i.origem)

const daBase = (i) => i.origem === 'base' // jovem recrutado (_base_anuncia)

// Filtros da lista; "Meu clube" só para quem tem clube
const filtros = [
  ['tudo', 'Tudo', () => true],
  ['novidades', 'Novidades', () => false], // o que mudou no jogo (lib/novidades.js), não vem do banco
  ['jogos', 'Jogos', (i) => i.item_tipo === 'partida'],
  ['imprensa', 'Imprensa', daImprensa],
  ['mercado', 'Mercado', (i) => !['partida', 'lesao', 'aposentadoria'].includes(i.item_tipo) && !daImprensa(i) && !daBase(i)],
  ['base', 'Base', daBase], // só enquanto há notícia
  ['lesoes', 'Lesões', null], // lista própria (noticias_lesoes): vai mais longe no tempo que as 200 notícias
  ['aposentados', 'Aposentados', (i) => i.item_tipo === 'aposentadoria'], // só depois da virada, enquanto há notícia
  ['meu', 'Meu clube', doClube],
]

// Lista que ocupa a altura que sobra e rola sozinha, devagar, do mais recente para o mais antigo
function ListaRolante({ feed, nomes, meuClubeId }) {
  const [ligada, setLigada] = useState(lerRolagem)
  const ref = useAutoRolagem({ ativa: ligada, recarga: feed })

  function alternar() {
    const nova = !ligada
    setLigada(nova)
    try {
      localStorage.setItem(CHAVE_ROLAGEM, nova ? 'ligada' : 'desligada')
    } catch {
      // sem localStorage: vale só nesta visita
    }
  }

  return (
    <>
      <div
        ref={ref}
        tabIndex={0}
        aria-label="Lista de notícias"
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {porDia(feed).map(({ dia, itens }) => (
          <div key={dia}>
            <SectionTitle className="mt-4 mb-2 first:mt-0">{data(dia)}</SectionTitle>
            <ul className="space-y-2">
              {itens.map((item, i) => (
                <Cartao key={`${item.item_tipo}-${item.ref_id ?? item.partida_id}-${i}`} item={item} nomes={nomes} meuClubeId={meuClubeId} />
              ))}
            </ul>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={alternar}
        aria-pressed={ligada}
        aria-label={ligada ? 'Pausar rolagem automática' : 'Retomar rolagem automática'}
        className="fixed right-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 flex min-h-11 items-center gap-1.5 rounded-full border border-emerald-400/40 bg-slate-900/95 px-3 text-xs font-semibold text-emerald-400 shadow-lg backdrop-blur lg:right-6 lg:bottom-6"
      >
        {ligada ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
        {ligada ? 'Rolando' : 'Parado'}
      </button>
    </>
  )
}

// Destaques + lista filtrada. No computador, os destaques ficam ao lado
function Painel({ feed, lesoes, destaques, nomes, meuClubeId }) {
  const [params] = useSearchParams()
  const novidades = params.get('ver') === 'novidades'
  const [filtro, setFiltro] = useState(novidades ? 'novidades' : 'tudo')
  // Estável por filtro: a auto-rolagem volta ao topo quando a lista muda
  const lista = useMemo(() => {
    if (filtro === 'lesoes') return lesoes
    const passa = filtros.find(([chave]) => chave === filtro)[2]
    return feed.filter((i) => passa(i, meuClubeId))
  }, [feed, lesoes, filtro, meuClubeId])

  return (
    <div className="flex h-[calc(100dvh-14rem-env(safe-area-inset-bottom))] min-h-[30rem] flex-col gap-3 lg:h-[calc(100dvh-10rem)] lg:flex-row lg:gap-6">
      {destaques.length > 0 && filtro !== 'novidades' && <DestaquesNoticias itens={destaques} nomes={nomes} />}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:order-1">
        <Tabs
          opcoes={filtros.filter(([chave, , passa]) => (chave !== 'meu' || meuClubeId) && (!['aposentados', 'base'].includes(chave) || feed.some(passa))).map(([chave, rotulo]) => [chave, rotulo])}
          ativa={filtro}
          aoMudar={setFiltro}
          className="mb-2 shrink-0"
        />
        {filtro === 'novidades' ? <ListaNovidades /> : lista.length === 0 ? <Vazio>Nada por aqui nos últimos dias.</Vazio> : <ListaRolante feed={lista} nomes={nomes} meuClubeId={meuClubeId} />}
      </div>
    </div>
  )
}

const principais = async () => {
  const [itens, joias] = await Promise.all([
    supabase.rpc('noticias_destaque', { p_limite: 10, p_tudo: true }).then(exigir),
    supabase.rpc('joias_da_base', { p_limite: 2 }).then(exigir).catch(() => []),
  ])
  return [...itens, ...joias].sort((a, b) => Number(b.peso) - Number(a.peso))
}

function Feed() {
  const { usuario } = useAuth()
  // Recarrega sozinha quando o dia da liga muda (useConsulta escuta o Realtime)
  const usuarioId = usuario.id
  const buscar = useCallback(async () => {
    const [feed, clubes, destaques, lesoes] = await Promise.all([
      supabase.rpc('feed_noticias', { p_limite: LIMITE }).then(exigir),
      buscarClubes(usuarioId),
      // Sem os destaques a lista continua funcionando; se o banco engasgar, tenta mais uma vez antes de desistir
      principais().catch(principais).catch(() => []),
      supabase.rpc('noticias_lesoes', { p_limite: 60 }).then(exigir).catch(() => []),
    ])
    return { data: { feed, destaques, lesoes: lesoes.map((l) => ({ ...l, item_tipo: 'lesao' })), nomes: clubes.porId, meuClubeId: clubes.meuClube?.id } }
  }, [usuarioId])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  return (
    <>
      {carregando ? (
        <Carregando />
      ) : erro || !dados ? (
        <Erro erro={erro} aoTentar={recarregar} />
      ) : dados.feed.length === 0 ? (
        <Vazio>Nenhuma notícia ainda.</Vazio>
      ) : (
        <Painel feed={dados.feed} lesoes={dados.lesoes} destaques={dados.destaques} nomes={dados.nomes} meuClubeId={dados.meuClubeId} />
      )}
    </>
  )
}

// Duas abas: o feed e o calendário de jogos (?ver=calendario)
export default function Noticias() {
  const [params, setParams] = useSearchParams()
  const aba = params.get('ver') === 'calendario' ? 'calendario' : 'noticias'
  return (
    <section>
      <h2 className="sr-only">Notícias</h2>
      <Tabs opcoes={[['noticias', 'Notícias'], ['calendario', 'Calendário de jogos']]} ativa={aba} aoMudar={(nova) => setParams(nova === 'calendario' ? { ver: nova } : {}, { replace: true })} className="mb-3" />
      {aba === 'calendario' ? <CalendarioJogos /> : <Feed />}
    </section>
  )
}
