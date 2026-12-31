import { Trophy } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { rotuloEtapaDaCopa } from '../lib/copas.js'
import { exigir } from '../lib/dados.js'
import { dataCurta } from '../lib/formato.js'
import { buscarEmBlocos, dataHoraJogo, jogada, textoPenaltis } from '../lib/partidas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import Escudo from './Escudo.jsx'
import GolsDaPartida from './GolsDaPartida.jsx'
import HoraReal from './HoraReal.jsx'
import Odds from './Odds.jsx'
import SeloDuelo from './SeloDuelo.jsx'
import SiglaSuperliga from './SiglaSuperliga.jsx'
import Card from './ui/Card.jsx'
import Tabs from './ui/Tabs.jsx'

const colunasDasPartidas = 'id, etapa, perna, mandante_id, visitante_id, gols_mandante, gols_visitante, vencedor_penaltis_id, penaltis_vencedor, penaltis_perdedor, status, agendada_para, data_jogo'

// Confrontos do RPC copa_chaveamento (1 linha por confronto, já com o agregado) mais as
// partidas da copa, de onde vêm as pernas e a hora de cada jogo.
async function buscarDaCopa(copaId) {
  const [chave, partidas] = await Promise.all([
    supabase.rpc('copa_chaveamento', { p_copa: copaId }).then(exigir),
    buscarEmBlocos(() => supabase.from('partidas').select(colunasDasPartidas).eq('copa_id', copaId).order('agendada_para').order('id')),
  ])
  return { chave, partidas }
}

// Duas pernas do mesmo confronto: mesma etapa e mesmo par de clubes, em qualquer mando
const doConfronto = (p, j) =>
  p.etapa === j.etapa &&
  ((p.mandante_id === j.mandante_id && p.visitante_id === j.visitante_id) || (p.mandante_id === j.visitante_id && p.visitante_id === j.mandante_id))

function Lado({ id, nome, gols, venceu, perdeu, meu, mostrarGols, penaltis }) {
  return (
    <p className={`flex items-center justify-between gap-2 px-3 py-2 text-sm ${venceu ? 'font-bold text-success-400' : perdeu ? 'text-slate-500' : 'text-slate-200'} ${meu ? 'bg-sky-400/10' : ''}`}>
      <span className="flex min-w-0 items-center gap-1.5">
        <Escudo id={id} />
        <Link to={`/clubes/${id}`} className="truncate">{nome}</Link>
        <SiglaSuperliga id={id} />
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {venceu && penaltis && <span className="rounded bg-amber-950 px-1.5 text-[10px] font-semibold text-amber-300">(pen.)</span>}
        {mostrarGols && <span className="font-display text-base tabular-nums">{gols ?? '–'}</span>}
      </span>
    </p>
  )
}

const situacoes = { cancelada: 'Cancelado', wo: 'W.O.' }

// Rodapé de um jogo: "agendada · sáb 15/08 · 18:00" ou só a data do jogo realizado
// agendada_para tem a hora; data_jogo é só a data (dd/mm/aa), sem passar por fuso
const quandoJoga = (p) => (p.agendada_para ? dataHoraJogo(p.agendada_para) : dataCurta(p.data_jogo))

function textoDoJogo(p) {
  if (!p) return null
  const quando = quandoJoga(p)
  if (p.status === 'agendada') return `Agendada · ${quando}`
  return situacoes[p.status] ? `${situacoes[p.status]} · ${quando}` : quando
}

// Um jogo do confronto: o toque abre os gols e as escalações
function JogoDaCopa({ partida: p, children }) {
  const [aberto, setAberto] = useState(false)
  if (p?.status !== 'simulada') return <div className="flex min-h-9 items-center justify-between gap-2 px-3 py-1.5">{children}</div>
  return (
    <>
      <button type="button" onClick={() => setAberto((a) => !a)} aria-expanded={aberto} className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-1.5 text-left hover:bg-slate-800/50">
        {children}
        <span className="shrink-0 text-[11px] font-semibold text-emerald-400">
          Gols <span aria-hidden="true">{aberto ? '▲' : '▼'}</span>
        </span>
      </button>
      {aberto && (
        <div className="border-t border-slate-800 bg-slate-950 p-3 text-slate-200">
          <GolsDaPartida partida={p} />
        </div>
      )}
    </>
  )
}

function CartaoConfronto({ jogo: j, partidas, meuClubeId }) {
  const pernas = j.duplo ? partidas.filter((p) => doConfronto(p, j)).sort((a, b) => (a.perna ?? 0) - (b.perna ?? 0)) : []
  const unica = j.duplo ? null : partidas.find((p) => p.id === j.id)
  const decidido = j.vencedor_id !== null
  const disputa = (j.duplo ? pernas : [unica]).find((p) => p?.vencedor_penaltis_id)
  // O agregado só é definitivo quando todas as pernas foram jogadas (status do confronto)
  const mostrarGols = j.duplo ? j.status !== 'agendada' : jogada(unica ?? { status: j.status })
  const meu = (id) => Boolean(meuClubeId) && id === meuClubeId
  const nomeDe = (id) => (id === j.mandante_id ? j.mandante : j.visitante)
  const meuConfronto = meu(j.mandante_id) || meu(j.visitante_id)

  return (
    <li className={`overflow-hidden rounded-xl border bg-slate-900 ${meuConfronto ? 'border-sky-700' : 'border-slate-800'} ${j.status === 'cancelada' ? 'opacity-60' : ''}`}>
      <SeloDuelo a={j.mandante_id} b={j.visitante_id} className="pt-2" />
      {j.duplo && <p className="border-b border-slate-800 px-3 py-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Ida e volta · agregado</p>}
      {['mandante', 'visitante'].map((lado) => (
        <Lado
          key={lado}
          id={j[`${lado}_id`]}
          nome={j[lado]}
          gols={j[`gols_${lado}`]}
          venceu={decidido && j.vencedor_id === j[`${lado}_id`]}
          perdeu={decidido && j.vencedor_id !== j[`${lado}_id`]}
          meu={meu(j[`${lado}_id`])}
          mostrarGols={mostrarGols}
          penaltis={j.penaltis}
        />
      ))}
      {j.duplo ? (
        <ul className="divide-y divide-slate-800 border-t border-slate-800 text-xs text-slate-400">
          {pernas.map((p) => (
            <li key={p.id}>
              <JogoDaCopa partida={p}>
                <span className="min-w-0 flex-1">
                  <span className="font-semibold text-slate-300">{p.perna === 1 ? 'Ida' : 'Volta'}</span> · {nomeDe(p.mandante_id)}{' '}
                  {jogada(p) ? <span className="font-bold text-slate-200 tabular-nums">{p.gols_mandante} x {p.gols_visitante}</span> : 'x'} {nomeDe(p.visitante_id)}
                  <span className="block text-[11px] text-slate-500">{jogada(p) ? quandoJoga(p) : textoDoJogo(p)}</span>
                  {p?.status === 'agendada' && <HoraReal dia={p.data_jogo} hora={p.agendada_para} className="block" />}
                  {p.status === 'agendada' && <Odds id={p.id} className="block" />}
                </span>
              </JogoDaCopa>
            </li>
          ))}
        </ul>
      ) : (
        <div className="border-t border-slate-800 text-[11px] text-slate-500">
          <JogoDaCopa partida={unica}>
            <span className="min-w-0 flex-1">
              {textoDoJogo(unica) ?? dataCurta(j.data_jogo)}
              {unica?.status === 'agendada' && <HoraReal dia={unica.data_jogo} hora={unica.agendada_para} className="block" />}
              {unica?.status === 'agendada' && <Odds id={unica.id} className="block" />}
            </span>
          </JogoDaCopa>
        </div>
      )}
      {decidido && (j.duplo || disputa) && (
        <p className="border-t border-slate-800 px-3 py-1.5 text-xs font-semibold text-success-400">
          {j.duplo ? 'Avançou' : 'Venceu'}: {nomeDe(j.vencedor_id)}
          {j.penaltis && ` (${textoPenaltis(disputa)})`}
        </p>
      )}
    </li>
  )
}

// Campeão e, quando a copa informa, o vice (nomes: Map clube_id -> clube)
function CartaoCampeao({ copa, viceId, nomes }) {
  const vice = viceId ? (nomes?.get(viceId)?.nome ?? null) : null
  return (
    <Card className="mb-4 p-4 text-center">
      <Trophy aria-hidden="true" className="mx-auto size-10 text-ouro drop-shadow-[0_0_10px_rgb(251_191_36/0.5)]" />
      {copa.campeao_id && <Escudo id={copa.campeao_id} className="mx-auto mt-2 size-20 !block" />}
      <p className="mt-1 text-xs tracking-widest text-amber-300 uppercase">Campeão · {copa.nome}</p>
      <p className="font-display text-3xl font-bold break-words">
        {copa.campeao_id ? <Link to={`/clubes/${copa.campeao_id}`}>{copa.campeao ?? '—'}</Link> : (copa.campeao ?? '—')}
        <SiglaSuperliga id={copa.campeao_id} className="ml-2 align-middle" />
      </p>
      {vice && (
        <p className="mt-2 text-xs text-slate-400">
          Vice: <Escudo id={viceId} className="mr-1 size-[1.35em] align-middle" /><Link to={`/clubes/${viceId}`} className="font-semibold text-slate-200">{vice}</Link>
          <SiglaSuperliga id={viceId} className="ml-1.5" />
        </p>
      )}
    </Card>
  )
}

// Enquanto a etapa não tem jogos, o que se sabe sobre ela na Copa Nacional (44 clubes)
const aDefinir = {
  r32: 'A definir. São 16 confrontos: 20 clubes entram direto e 12 vêm da prévia.',
}

// Sempre em listas por etapa (sem desenho de árvore), então não depende de copa_chaveamento.arvore_ok.
// copa: linha de `copas` (id, codigo, etapas, etapa_atual); fase: etapa escolhida (URL);
// versao: muda quando a Liga se atualiza; faseDeLiga: a tabela final das continentais, que vira a primeira opção
export default function ChaveamentoCopa({ copa, nomes, meuClubeId, fase, aoEscolherFase, versao, faseDeLiga }) {
  const copaId = copa.id
  const buscar = useCallback(async () => ({ data: await buscarDaCopa(copaId), versao }), [copaId, versao])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })

  const etapas = copa.etapas ?? []
  const naLiga = Boolean(faseDeLiga) && fase === 'liga'
  const escolhida = naLiga ? 'liga' : etapas.includes(fase) ? fase : etapas.includes(copa.etapa_atual) ? copa.etapa_atual : etapas[0]
  const jogos = useMemo(() => (dados?.chave.jogos ?? []).filter((j) => j.etapa === escolhida), [dados, escolhida])

  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />

  const dadosCopa = dados.chave.copa
  return (
    <>
      {dadosCopa.finalizada && !naLiga && <CartaoCampeao copa={dadosCopa} viceId={copa.vice_id} nomes={nomes} />}
      <Tabs opcoes={[...(faseDeLiga ? [['liga', 'Fase de liga']] : []), ...etapas.map((e) => [e, rotuloEtapaDaCopa(copa.codigo, e)])]} ativa={escolhida} aoMudar={aoEscolherFase} className="mb-2" />
      {naLiga ? faseDeLiga : jogos.length === 0 ? (
        <Vazio>{(copa.codigo === 'nacional' && aDefinir[escolhida]) || 'A definir'}</Vazio>
      ) : (
        <ul className="space-y-2">
          <li className="text-xs text-slate-500">
            {jogos.length} {jogos.length === 1 ? 'confronto' : 'confrontos'}
          </li>
          {jogos.map((j) => (
            <CartaoConfronto key={j.id} jogo={j} partidas={dados.partidas} meuClubeId={meuClubeId} />
          ))}
        </ul>
      )}
    </>
  )
}
