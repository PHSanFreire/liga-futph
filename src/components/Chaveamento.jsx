import { ChevronLeft, ChevronRight, Search, Trophy } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTelaLarga } from '../hooks/useTelaLarga.js'
import { normalizar } from '../lib/busca.js'
import { buscarArtilheirosDasCopas, rotuloEtapa } from '../lib/copas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraJogador } from './Bandeira.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import Card from './ui/Card.jsx'
import Tabs from './ui/Tabs.jsx'

// Da primeira fase à final. "previa" vem antes da árvore e não se liga a ela.
const ORDEM_FASES = ['previa', 'r256', 'r128', 'r64', 'r32', 'r16', 'qf', 'sf', 'final']
const POR_PAGINA = 32 // fases maiores que isso aparecem aos poucos
const ALTURA = 92 // altura (px) do espaço de um jogo na primeira coluna da árvore
const TODAS = 'todas'
const JANELA = 3 // no desktop: a fase escolhida e as duas seguintes

const diaMes = (iso) => (iso ? `${String(iso).slice(8, 10)}/${String(iso).slice(5, 7)}` : '')

function textoPenaltis(p) {
  if (p === null || p === undefined || p === false || p === '') return null
  if (typeof p === 'object') return `pên. ${Object.values(p).join('–')}`
  if (p === true) return 'pên.'
  return `pên. ${p}`
}

// Monta as fases do mata-mata. Com árvore, cada fase tem os "espaços" 1..n (jogo ainda sem dados = null);
// o jogo k de uma fase alimenta o jogo ceil(k/2) da seguinte.
function montarFases(dados) {
  const jogos = (dados?.jogos ?? []).filter((j) => j.etapa !== 'grupos')
  const deslocamento = jogos.some((j) => Number(j.ordem) === 0) ? 1 : 0
  const porEtapa = new Map()
  for (const j of jogos) {
    const lista = porEtapa.get(j.etapa) ?? []
    lista.push({ ...j, pos: Number(j.ordem) + deslocamento })
    porEtapa.set(j.etapa, lista)
  }
  const arvore = dados?.arvore_ok === true
  const presentes = ORDEM_FASES.filter((e) => porEtapa.has(e))
  const desconhecidas = [...porEtapa.keys()].filter((e) => !ORDEM_FASES.includes(e))

  const primeiraDaArvore = ORDEM_FASES.findIndex((e) => e !== 'previa' && porEtapa.has(e))
  const etapas =
    arvore && primeiraDaArvore >= 0
      ? [...presentes.filter((e) => e === 'previa'), ...ORDEM_FASES.slice(primeiraDaArvore)]
      : presentes
  const todas = [...etapas, ...desconhecidas]

  let anterior = 0
  return todas.map((etapa) => {
    const lista = (porEtapa.get(etapa) ?? []).sort((a, b) => a.pos - b.pos)
    const naArvore = arvore && etapa !== 'previa' && ORDEM_FASES.includes(etapa)
    const maiorPos = lista.reduce((m, j) => Math.max(m, j.pos), 0)
    let espacos
    if (naArvore) {
      espacos = Math.max(anterior ? Math.ceil(anterior / 2) : 0, maiorPos, lista.length)
      anterior = espacos
    } else espacos = lista.length
    const porPos = new Map(lista.map((j) => [j.pos, j]))
    const itens = naArvore ? Array.from({ length: espacos }, (_, i) => porPos.get(i + 1) ?? null) : lista
    return { etapa, itens, naArvore }
  })
}

function Clube({ id, nome, gols, ganhou, perdeu, meu, mostrarGols }) {
  return (
    <p className={`flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs ${ganhou ? 'font-bold text-success-400' : perdeu ? 'text-slate-500' : 'text-slate-200'} ${meu ? 'bg-sky-400/10' : ''}`}>
      {id ? (
        <Link to={`/clubes/${id}`} className="min-w-0 truncate">{nome}</Link>
      ) : (
        <span className="text-slate-500 italic">A definir</span>
      )}
      {mostrarGols && <span className="font-display shrink-0 text-sm tabular-nums">{gols ?? '–'}</span>}
    </p>
  )
}

function CartaoJogo({ jogo, meuClubeId, achado }) {
  if (!jogo) {
    return (
      <div className="w-full rounded-lg border border-dashed border-slate-800 px-2.5 py-3 text-center text-xs text-slate-600">A definir</div>
    )
  }
  const jogou = jogo.status === 'simulada' || jogo.status === 'wo'
  const empateNoTempo = jogou && jogo.gols_mandante === jogo.gols_visitante
  const venceu = (lado) => {
    if (!jogou) return false
    if (jogo.vencedor_id) return jogo.vencedor_id === jogo[`${lado}_id`]
    return !empateNoTempo && (lado === 'mandante' ? jogo.gols_mandante > jogo.gols_visitante : jogo.gols_visitante > jogo.gols_mandante)
  }
  const temVencedor = jogou && (jogo.vencedor_id || !empateNoTempo)
  const meu = meuClubeId && (jogo.mandante_id === meuClubeId || jogo.visitante_id === meuClubeId)
  const penaltis = textoPenaltis(jogo.penaltis)

  return (
    <div
      data-achado={achado ? '1' : undefined}
      className={`w-full overflow-hidden rounded-lg border bg-slate-900 ${
        achado ? 'border-cyan-400 shadow-[0_0_14px_rgb(34_211_238/0.35)]' : meu ? 'border-sky-400/70' : 'border-slate-800'
      } ${jogo.status === 'cancelada' ? 'opacity-50' : ''}`}
    >
      {['mandante', 'visitante'].map((lado) => (
        <Clube
          key={lado}
          id={jogo[`${lado}_id`]}
          nome={jogo[lado]}
          gols={jogo[`gols_${lado}`]}
          ganhou={temVencedor && venceu(lado)}
          perdeu={temVencedor && !venceu(lado)}
          meu={meuClubeId && jogo[`${lado}_id`] === meuClubeId}
          mostrarGols={jogou}
        />
      ))}
      {(penaltis || jogo.status !== 'simulada') && (
        <p className="flex justify-between gap-2 border-t border-slate-800 px-2.5 py-0.5 text-[10px] text-slate-500">
          <span>
            {jogo.status === 'agendada' && (diaMes(jogo.data_jogo) || 'Agendado')}
            {jogo.status === 'wo' && 'W.O.'}
            {jogo.status === 'cancelada' && 'Cancelado'}
          </span>
          {penaltis && <span className="rounded bg-amber-950 px-1.5 font-semibold text-amber-300">{penaltis}</span>}
        </p>
      )}
    </div>
  )
}

function CampeaoDaCopa({ copa, copaId }) {
  const buscar = useCallback(async () => ({ data: await buscarArtilheirosDasCopas([copaId]) }), [copaId])
  const { dados } = useConsulta(buscar)
  const artilheiro = dados?.get(copaId)

  return (
    <Card className="mb-4 p-4 text-center">
      <Trophy aria-hidden="true" className="mx-auto size-10 text-ouro drop-shadow-[0_0_10px_rgb(251_191_36/0.5)]" />
      <p className="mt-1 text-xs tracking-widest text-amber-300 uppercase">Campeão · {copa.nome}</p>
      <p className="font-display text-3xl font-bold break-words">
        {copa.campeao_id ? <Link to={`/clubes/${copa.campeao_id}`}>{copa.campeao ?? '—'}</Link> : (copa.campeao ?? '—')}
      </p>
      {artilheiro && (
        <p className="mt-1 text-xs text-slate-400">
          ⚽ Artilheiro: <BandeiraJogador id={artilheiro.jogador_id} className="mr-1" />
          <Link to={`/jogadores?jogador=${artilheiro.jogador_id}`} className="text-slate-200">{artilheiro.jogador}</Link> (
          <Link to={`/clubes/${artilheiro.clube_id}`}>{artilheiro.clube}</Link>) · {artilheiro.gols} gols
        </p>
      )}
    </Card>
  )
}

// Quantos espaços cada coluna mostra: a 1ª de uma sequência da árvore mostra "limite"; as seguintes, a metade
function quantosMostrar(colunas, limite) {
  const mostrar = []
  colunas.forEach((c, i) => {
    const ligada = c.fase.naArvore && i > 0 && colunas[i - 1].fase.naArvore
    mostrar.push(ligada ? Math.ceil(mostrar[i - 1] / 2) : Math.min(c.fase.itens.length, limite))
  })
  return mostrar.map((n, i) => Math.min(n, colunas[i].fase.itens.length))
}

function Colunas({ fases, inicio, fim, limite, aoMostrarMais, arvoreOk, meuClubeId, achados }) {
  const janela = fases.slice(inicio, fim)
  const colunas = janela.map((fase, i) => ({ fase, ligadaAntes: Boolean(fase.naArvore && janela[i - 1]?.naArvore) }))
  const mostrar = quantosMostrar(janela.map((fase) => ({ fase })), limite)
  // Posição de cada coluna dentro da sequência ligada da árvore: define a altura do espaço de cada jogo
  const niveis = []
  colunas.forEach(({ fase, ligadaAntes }, i) => niveis.push(!fase.naArvore ? -1 : ligadaAntes ? niveis[i - 1] + 1 : 0))

  return (
    <div className="flex gap-8 relative overflow-x-auto pb-4">
      {colunas.map(({ fase, ligadaAntes }, ci) => {
        const altura = fase.naArvore ? ALTURA * 2 ** niveis[ci] : ALTURA
        const temProxima = arvoreOk && fase.naArvore && janela[ci + 1]?.naArvore
        const itens = fase.itens.slice(0, mostrar[ci])
        const faltam = fase.itens.length - itens.length

        return (
          <section key={fase.etapa} className="w-56 shrink-0" aria-label={rotuloEtapa(fase.etapa)}>
            <h4 className="font-display sticky top-[var(--topo)] z-[1] mb-2 bg-slate-950/90 py-1 text-center text-sm font-bold tracking-wider text-slate-300 uppercase backdrop-blur">
              {rotuloEtapa(fase.etapa)}
              <span className="ml-1.5 text-[11px] font-medium text-slate-500">{fase.itens.length}</span>
            </h4>
            {itens.map((jogo, i) => {
              const pos = jogo?.pos ?? i + 1
              return (
                <div key={jogo?.id ?? `v${i}`} style={{ height: altura }} className="relative flex items-center">
                  {arvoreOk && ligadaAntes && <span aria-hidden="true" className="absolute right-full top-1/2 h-px w-4 bg-emerald-400/30" />}
                  <CartaoJogo jogo={jogo} meuClubeId={meuClubeId} achado={jogo && achados.has(jogo.id)} />
                  {temProxima && (
                    <>
                      <span aria-hidden="true" className="absolute left-full top-1/2 h-px w-4 bg-emerald-400/30" />
                      <span
                        aria-hidden="true"
                        className={`absolute left-[calc(100%+1rem)] h-1/2 w-px bg-emerald-400/30 ${pos % 2 === 1 ? 'top-1/2' : 'top-0'}`}
                      />
                    </>
                  )}
                </div>
              )
            })}
            {faltam > 0 && (
              <button type="button" onClick={aoMostrarMais} className="mt-2 w-full rounded-lg border border-slate-700 py-2 text-xs text-emerald-400">
                Mostrar mais ({faltam} jogos)
              </button>
            )}
          </section>
        )
      })}
    </div>
  )
}

function ListaDaFase({ fase, limite, aoMostrarMais, meuClubeId, achados, antes, depois, rotulos, aoIr }) {
  const toque = useRef(null)
  const jogos = fase.itens.filter(Boolean)
  const visiveis = jogos.slice(0, limite)

  return (
    <div
      onTouchStart={(e) => (toque.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (toque.current === null) return
        const delta = e.changedTouches[0].clientX - toque.current
        toque.current = null
        if (delta > 70 && antes) aoIr(antes)
        else if (delta < -70 && depois) aoIr(depois)
      }}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <button type="button" disabled={!antes} onClick={() => aoIr(antes)} aria-label="Fase anterior" className="flex size-11 items-center justify-center rounded-lg border border-slate-700 disabled:opacity-30">
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>
        <p className="font-display text-center text-lg font-bold tracking-wider uppercase">
          {rotulos}
          <span className="ml-2 text-xs font-medium text-slate-500">{jogos.length} {jogos.length === 1 ? 'jogo' : 'jogos'}</span>
        </p>
        <button type="button" disabled={!depois} onClick={() => aoIr(depois)} aria-label="Próxima fase" className="flex size-11 items-center justify-center rounded-lg border border-slate-700 disabled:opacity-30">
          <ChevronRight aria-hidden="true" className="size-5" />
        </button>
      </div>
      {jogos.length === 0 ? (
        <Vazio>Os jogos desta fase ainda não foram definidos.</Vazio>
      ) : (
        <ul className="space-y-2">
          {visiveis.map((j) => (
            <li key={j.id}>
              <CartaoJogo jogo={j} meuClubeId={meuClubeId} achado={achados.has(j.id)} />
            </li>
          ))}
        </ul>
      )}
      {jogos.length > visiveis.length && (
        <button type="button" onClick={aoMostrarMais} className="mt-2 w-full rounded-lg border border-slate-700 py-2.5 text-sm text-emerald-400">
          Mostrar mais ({jogos.length - visiveis.length} jogos)
        </button>
      )}
    </div>
  )
}

// copaId: copa aberta; params: { fase, q } vindos da URL; aoMudarParams({ fase, q }); versao: muda quando a Liga se atualiza
export default function Chaveamento({ copaId, meuClubeId, params, aoMudarParams, versao }) {
  const larga = useTelaLarga()
  const buscar = useCallback(async () => ({ ...(await supabase.rpc('copa_chaveamento', { p_copa: copaId })), versao }), [copaId, versao])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })
  const [texto, setTexto] = useState(params.q ?? '')
  const [limite, setLimite] = useState(POR_PAGINA)
  const raiz = useRef(null)

  const fases = useMemo(() => montarFases(dados), [dados])
  const copa = dados?.copa
  const termo = normalizar(texto)

  // Fase de partida: a da URL, senão a atual da copa, senão a última que já tem jogos
  const indicePadrao = useMemo(() => {
    const atual = fases.findIndex((f) => f.etapa === copa?.etapa_atual)
    if (atual >= 0) return atual
    const ultimaComJogos = fases.findLastIndex((f) => f.itens.some(Boolean))
    return Math.max(ultimaComJogos, 0)
  }, [fases, copa?.etapa_atual])
  const todas = params.fase === TODAS
  const daUrl = fases.findIndex((f) => f.etapa === params.fase)
  const indice = daUrl >= 0 ? daUrl : indicePadrao

  // Jogos que casam com a busca (nome de clube)
  const achados = useMemo(() => {
    if (!termo) return new Set()
    return new Set(
      fases.flatMap((f) => f.itens.filter((j) => j && [j.mandante, j.visitante].some((n) => normalizar(n).includes(termo))).map((j) => j.id)),
    )
  }, [fases, termo])

  // Rola até o primeiro jogo encontrado
  useEffect(() => {
    if (!termo || !raiz.current) return
    const alvo = raiz.current.querySelector('[data-achado="1"]')
    alvo?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' })
  }, [termo, indice, todas, larga, limite, achados])

  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />
  if (!copa) return <Vazio>Copa não encontrada.</Vazio>

  const janelaFim = todas ? fases.length : Math.min(indice + JANELA, fases.length)
  const inicio = todas ? 0 : indice

  function aoBuscar(valor) {
    setTexto(valor)
    const t = normalizar(valor)
    let fase = params.fase
    if (t) {
      const casa = (j) => j && [j.mandante, j.visitante].some((n) => normalizar(n).includes(t))
      const visivel = (i) => todas || (larga ? i >= indice && i < indice + JANELA : i === indice)
      const primeiraVisivel = fases.findIndex((f, i) => visivel(i) && f.itens.some(casa))
      const destino = primeiraVisivel >= 0 ? primeiraVisivel : fases.findIndex((f) => f.itens.some(casa))
      if (destino >= 0) {
        if (primeiraVisivel < 0) fase = fases[destino].etapa
        // O jogo pode estar além do que foi mostrado até agora
        const alvo = fases[destino].itens.find(casa)
        const profundidade = larga && fases[destino].naArvore && !todas ? Math.max(destino - (primeiraVisivel < 0 ? destino : indice), 0) : 0
        const precisa = (alvo.pos ?? 1) * 2 ** profundidade
        if (precisa > limite) setLimite(Math.ceil(precisa / POR_PAGINA) * POR_PAGINA)
      }
    }
    aoMudarParams({ q: valor || null, fase })
  }

  const irPara = (etapa) => {
    setLimite(POR_PAGINA)
    aoMudarParams({ fase: etapa })
  }

  const fasesChips = fases.map((f) => [f.etapa, rotuloEtapa(f.etapa)])
  const opcoes = larga ? [...fasesChips, [TODAS, 'Todas']] : fasesChips
  const ativa = todas ? TODAS : fases[indice]?.etapa

  return (
    <div ref={raiz}>
      {copa.finalizada && <CampeaoDaCopa copa={copa} copaId={copaId} />}

      {fases.length === 0 ? (
        <Vazio>O mata-mata ainda não começou.</Vazio>
      ) : (
        <>
          <div className="relative mb-2">
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={texto}
              onChange={(e) => aoBuscar(e.target.value)}
              placeholder="Buscar clube nesta copa"
              aria-label="Buscar clube nesta copa"
              autoComplete="off"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2.5 pr-3 pl-9 text-base outline-none focus:border-emerald-400"
            />
          </div>
          {termo && (
            <p className="mb-2 text-xs text-slate-400" aria-live="polite">
              {achados.size} {achados.size === 1 ? 'jogo encontrado' : 'jogos encontrados'}
            </p>
          )}

          <Tabs opcoes={opcoes} ativa={ativa} aoMudar={irPara} className="mb-2" />

          {dados.arvore_ok === false && <p className="mb-3 text-xs text-slate-500">Copa sorteada fase a fase</p>}

          {larga ? (
            <Colunas
              fases={fases}
              inicio={inicio}
              fim={janelaFim}
              limite={limite}
              aoMostrarMais={() => setLimite((l) => l + POR_PAGINA)}
              arvoreOk={dados.arvore_ok === true}
              meuClubeId={meuClubeId}
              achados={achados}
            />
          ) : (
            <ListaDaFase
              fase={fases[indice]}
              limite={limite}
              aoMostrarMais={() => setLimite((l) => l + POR_PAGINA)}
              meuClubeId={meuClubeId}
              achados={achados}
              antes={fases[indice - 1]?.etapa}
              depois={fases[indice + 1]?.etapa}
              rotulos={rotuloEtapa(fases[indice].etapa)}
              aoIr={irPara}
            />
          )}
        </>
      )}
    </div>
  )
}
