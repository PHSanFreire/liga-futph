import { useCallback, useMemo, useState } from 'react'
import { numeroCamisa } from '../lib/camisa.js'
import { buscarEscalacaoDoClube } from '../lib/escalacao.js'
import { posicionarTitulares } from '../lib/formacoes.js'
import { corPosicao, nomeDaPosicao } from '../lib/posicao.js'
import { useConsulta } from '../lib/useConsulta.js'
import Atributos from './Atributos.jsx'
import { BandeiraJogador } from './Bandeira.jsx'
import { Erro } from './Estado.jsx'
import FolhaInferior from './FolhaInferior.jsx'
import PosBadge from './PosBadge.jsx'
import SectionTitle from './ui/SectionTitle.jsx'
import Skeleton from './ui/Skeleton.jsx'

const SUFIXOS = ['jr', 'jr.', 'junior', 'júnior', 'filho', 'neto', 'sobrinho']

// Sobrenome para o marcador ("Vinícius Júnior" -> "Vinícius"; "Rodri" -> "Rodri")
function nomeCurto(nome) {
  const partes = String(nome ?? '').trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '—'
  let i = partes.length - 1
  if (i > 0 && SUFIXOS.includes(partes[i].toLowerCase())) i -= 1
  return partes[i]
}

// Linhas brancas discretas; o contêiner mantém a proporção 100x130, então o desenho não distorce
function LinhasDoCampo() {
  const linha = { stroke: 'rgba(255,255,255,0.28)', strokeWidth: 0.5, fill: 'none', vectorEffect: 'non-scaling-stroke' }
  return (
    <svg viewBox="0 0 100 130" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
      <rect x="3" y="3" width="94" height="124" {...linha} />
      <line x1="3" y1="65" x2="97" y2="65" {...linha} />
      <circle cx="50" cy="65" r="11" {...linha} />
      <circle cx="50" cy="65" r="0.8" fill="rgba(255,255,255,0.4)" />
      <rect x="24" y="3" width="52" height="19" {...linha} />
      <rect x="38" y="3" width="24" height="7" {...linha} />
      <rect x="24" y="108" width="52" height="19" {...linha} />
      <rect x="38" y="120" width="24" height="7" {...linha} />
    </svg>
  )
}

function Marcador({ titular, numero, indisponivel, aoAbrir }) {
  const jogador = titular.jogador
  const cor = corPosicao(titular.posicao_slot)
  return (
    <button
      type="button"
      onClick={() => aoAbrir(titular.jogador_id)}
      aria-label={`${jogador?.nome ?? 'Jogador'}, camisa ${numero ?? '—'}, nota ${jogador?.nota ?? '—'}`}
      className="absolute flex w-[22%] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center"
      style={{ left: `${titular.x}%`, top: `${titular.y}%` }}
    >
      <span
        className={`flex size-9 items-center justify-center rounded-full border-2 text-sm font-bold tabular-nums shadow-md ${indisponivel ? 'ring-2 ring-red-500' : ''}`}
        style={{ backgroundColor: cor.fundo, borderColor: cor.borda, color: cor.texto }}
      >
        {numero ?? '—'}
      </span>
      <span className="mt-0.5 w-full truncate text-[11px] leading-tight font-semibold text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]">
        {nomeCurto(jogador?.nome)}
      </span>
      <span className="flex items-center gap-1 text-[10px] leading-none font-bold text-emerald-300 [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]">
        <BandeiraJogador id={titular.jogador_id} />
        {titular.perda > 0 ? (
          <span className="text-amber-300">
            {jogador.nota - titular.perda} <span aria-label="fora de posição">▼</span>
          </span>
        ) : (
          (jogador?.nota ?? '—')
        )}
      </span>
    </button>
  )
}

function Esqueleto() {
  return (
    <div role="status" aria-label="Carregando escalação" className="space-y-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mx-auto aspect-[100/118] w-full max-w-md rounded-xl sm:aspect-[100/130]" />
    </div>
  )
}

// Campo com a escalação titular do clube (traz o próprio título) + reservas, que abrem no toque.
// clubeId: clube a mostrar; fora: Map/Set (com .has(jogadorId)) de indisponíveis, opcional;
// versao: qualquer valor que, ao mudar, recarrega os dados (ex.: escalação refeita).
export default function CampoEscalacao({ clubeId, fora, versao }) {
  const [aberto, setAberto] = useState(null)
  const [verReservas, setVerReservas] = useState(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const buscar = useCallback(async () => ({ data: await buscarEscalacaoDoClube(clubeId) }), [clubeId, versao])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })
  const fechar = useCallback(() => setAberto(null), [])

  const pronto = useMemo(() => {
    if (!dados) return null
    const titulares = dados.titulares.filter((t) => t.jogador)
    // Elenco para numerar = elenco ativo + qualquer titular que não esteja nele
    const ids = new Set(dados.elenco.map((j) => j.id))
    const todos = [...dados.elenco, ...titulares.map((t) => t.jogador).filter((j) => !ids.has(j.id))]
    const numeros = numeroCamisa(todos)
    const completo = dados.titulares.length === 11 && titulares.length === 11
    const noCampo = completo ? posicionarTitulares(dados.formacao, titulares) : []
    const idsTitulares = new Set(titulares.map((t) => t.jogador_id))
    const reservas = dados.elenco.filter((j) => !idsTitulares.has(j.id))
    return { completo, noCampo, numeros, reservas, todos }
  }, [dados])

  if (carregando && !dados) return <Esqueleto />
  if (erro && !dados) return <Erro erro={erro} aoTentar={recarregar} />
  if (!pronto) return null

  if (!pronto.completo) {
    return <p className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-center text-sm text-slate-400">Escalação não definida</p>
  }

  const titularAberto = aberto ? pronto.noCampo.find((t) => t.jogador_id === aberto) : null
  const jogadorAberto = aberto ? pronto.todos.find((j) => j.id === aberto) : null

  return (
    <div>
      <SectionTitle as="h3" className="mb-2" direita={<span className="text-sm font-bold text-emerald-400">{dados.formacao ?? '—'}</span>}>Escalação</SectionTitle>
      <div
        className="gramado relative mx-auto aspect-[100/118] w-full max-w-md sm:aspect-[100/130] overflow-hidden rounded-xl border border-emerald-900/60"
        style={{ background: 'repeating-linear-gradient(to bottom, #0b3d26 0 12.5%, #0d4a2d 12.5% 25%)' }}
      >
        <LinhasDoCampo />
        {pronto.noCampo.map((t) => (
          <Marcador
            key={t.slot}
            titular={t}
            numero={pronto.numeros.get(t.jogador_id)}
            indisponivel={fora?.has(t.jogador_id)}
            aoAbrir={setAberto}
          />
        ))}
      </div>

      {pronto.noCampo.some((t) => t.perda > 0) && (
        <p className="mt-2 text-center text-xs text-slate-500">
          <span className="font-semibold text-amber-300">▼</span> fora da posição de origem: a nota já aparece com o desconto. Toque no jogador para ver.
        </p>
      )}

      {pronto.reservas.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => setVerReservas((v) => !v)}
            aria-expanded={verReservas}
            className="mt-2 flex min-h-11 w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm font-bold text-slate-300"
          >
            Reservas ({pronto.reservas.length})
            <span aria-hidden="true" className="text-slate-500">{verReservas ? '▲' : '▼'}</span>
          </button>
          {verReservas && <ul className="mt-2 grid grid-cols-2 gap-2">
            {pronto.reservas.map((j) => (
              <li key={j.id}>
                <button
                  type="button"
                  onClick={() => setAberto(j.id)}
                  className="flex w-full items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-left"
                >
                  <span className="w-6 shrink-0 text-center text-sm font-bold text-slate-300 tabular-nums">{pronto.numeros.get(j.id)}</span>
                  <PosBadge pos={j.posicao} />
                  <BandeiraJogador id={j.id} />
                  <span className="min-w-0 flex-1 truncate text-xs">{nomeCurto(j.nome)}</span>
                </button>
              </li>
            ))}
          </ul>}
        </>
      )}

      {jogadorAberto && (
        <FolhaInferior titulo={`${pronto.numeros.get(jogadorAberto.id)} · ${jogadorAberto.nome}`} aoFechar={fechar}>
          <p className="flex items-center gap-2 text-sm text-slate-300">
            <BandeiraJogador id={jogadorAberto.id} />
            <PosBadge pos={jogadorAberto.posicao} />
            <span>Nota {jogadorAberto.nota ?? '—'}</span>
            {jogadorAberto.idade != null && <span>· {jogadorAberto.idade} anos</span>}
          </p>
          <p className="text-sm text-slate-400">
            {nomeDaPosicao(jogadorAberto.posicao)} de origem.
            {titularAberto && titularAberto.posicao_slot !== jogadorAberto.posicao && ` Neste time joga de ${nomeDaPosicao(titularAberto.posicao_slot).toLowerCase()}`}
            {titularAberto?.perda > 0 && (
              <>
                {' '}e rende <span className="font-semibold text-amber-300">{titularAberto.perda} pontos a menos</span>
              </>
            )}
            {titularAberto && titularAberto.posicao_slot !== jogadorAberto.posicao && '.'}
          </p>
          <Atributos jogador={jogadorAberto} />
          <p className="text-xs text-slate-500">Número gerado por convenção, não é o número oficial do FC27.</p>
        </FolhaInferior>
      )}
    </div>
  )
}
