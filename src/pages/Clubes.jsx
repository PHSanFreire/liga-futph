import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Erro, Vazio } from '../components/Estado.jsx'
import { BandeiraClube } from '../components/Bandeira.jsx'
import Skeleton from '../components/ui/Skeleton.jsx'
import { normalizar } from '../lib/busca.js'
import { useEhAdmin } from '../hooks/useEhAdmin.js'
import { useSuperligas } from '../hooks/useSuperligas.js'
import { corDoCaixa, ordemDoCaixa, rotuloDoCaixa } from '../lib/caixa.js'
import { moeda } from '../lib/formato.js'
import { buscarListaClubes, buscarValoresDeElenco } from '../lib/listaClubes.js'
import { nomeCurto, nomeDaSerie } from '../lib/superligas.js'
import { useConsulta } from '../lib/useConsulta.js'

// [chave na URL, rótulo, direção padrão]
const ORDENS = [
  ['rating', 'Rating', 'desc'],
  ['caixa', 'Caixa', 'desc'],
  ['titulos', 'Títulos', 'desc'],
  ['valor', 'Valor do elenco', 'desc'],
  ['nome', 'Nome (A-Z)', 'asc'],
  ['divisao', 'Divisão', 'asc'],
]

const numero = (v) => Number(v ?? 0)

// Valor numérico de cada ordenação; null = ainda não disponível
function chaveDeOrdem(ordem, clube, valores) {
  switch (ordem) {
    case 'caixa':
      return ordemDoCaixa(clube.faixa)
    case 'titulos':
      return clube.titulos
    case 'valor':
      return valores ? (valores.get(clube.id) ?? 0) : null
    case 'divisao':
      return clube.nivel ? clube.nivel * 1000 + numero(clube.superliga_id) : Infinity
    default:
      return numero(clube.rating)
  }
}

function ordenar(clubes, ordem, dir, valores) {
  const sinal = dir === 'asc' ? 1 : -1
  return [...clubes].sort((a, b) => {
    if (ordem === 'nome') return sinal * a.nome.localeCompare(b.nome)
    const ka = chaveDeOrdem(ordem, a, valores)
    const kb = chaveDeOrdem(ordem, b, valores)
    // Sem divisão ou sem valor ainda: sempre no fim, qualquer que seja a direção
    if (ka !== kb) return ka === Infinity || ka === null ? 1 : kb === Infinity || kb === null ? -1 : sinal * (ka - kb)
    return a.nome.localeCompare(b.nome)
  })
}

const CHAVE_BUSCA = 'clubes-busca'
const ESPERA = 150

// sessionStorage pode estar bloqueado no navegador: aí a busca só não é lembrada
function lerBusca() {
  try {
    return sessionStorage.getItem(CHAVE_BUSCA) ?? ''
  } catch {
    return ''
  }
}

function guardarBusca(texto) {
  try {
    sessionStorage.setItem(CHAVE_BUSCA, texto)
  } catch {
    // sem armazenamento, segue sem lembrar
  }
}

// O cabeçalho do app muda de altura (pode mudar de altura): o campo gruda logo abaixo dele
function useAlturaDoTopo() {
  const [altura, setAltura] = useState(0)
  useEffect(() => {
    const topo = document.querySelector('header')?.parentElement
    if (!topo) return undefined
    const observador = new ResizeObserver(() => setAltura(topo.offsetHeight))
    observador.observe(topo)
    return () => observador.disconnect()
  }, [])
  return altura
}

function CampoBusca({ texto, aoMudar, total }) {
  const top = useAlturaDoTopo()

  return (
    <div style={{ top }} className="sticky z-[5] -mx-4 mb-2 flex items-center gap-2 bg-slate-950 px-4 py-2">
      <div className="relative min-w-0 flex-1">
        <input
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={texto}
          onChange={(e) => aoMudar(e.target.value)}
          // Enter fecha o teclado do celular
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          placeholder="Buscar clube..."
          aria-label="Buscar clube"
          className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2.5 pr-11 pl-3 text-base outline-none focus:border-emerald-400"
        />
        {texto && (
          <button type="button" onClick={() => aoMudar('')} aria-label="Limpar busca" className="absolute inset-y-0 right-0 w-11 text-lg text-slate-400">
            ×
          </button>
        )}
      </div>
      {total !== null && (
        <span aria-live="polite" className="shrink-0 text-xs text-slate-400 tabular-nums">
          {total} {total === 1 ? 'clube' : 'clubes'}
        </span>
      )}
    </div>
  )
}

function indexar(clube) {
  return {
    clube,
    // Apelidos que não aparecem na tela, mas valem na busca quando digitados por inteiro
    apelidos: clube.nivel ? [`d${clube.nivel}`, `divisao ${clube.nivel}`, ...(clube.nivel === 1 ? ['elite'] : [])] : [],
    campos: [clube.nome, clube.liga].map(normalizar),
  }
}

// "elite" ou "d1" por inteiro trazem só a divisão (e não a liga "Eliteserien", por exemplo)
function filtrar(indexados, termo) {
  if (!termo) return indexados.map((i) => i.clube)
  const porApelido = indexados.filter((i) => i.apelidos.includes(termo))
  const achados = porApelido.length ? porApelido : indexados.filter((i) => i.campos.some((c) => c.includes(termo)))
  return achados.map((i) => i.clube)
}

function Esqueleto() {
  return (
    <ul role="status" aria-label="Carregando clubes" className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 xl:grid-cols-3">
      {Array.from({ length: 7 }, (_, i) => (
        <li key={i} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
          <span className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </span>
          <Skeleton className="h-10 w-12" />
        </li>
      ))}
    </ul>
  )
}

// O destaque da direita: o número da ordenação escolhida (rating, se for nome, divisão ou caixa)
function Destaque({ clube, ordem, valores }) {
  if (ordem === 'titulos') return <><span className="block text-2xl font-bold">{clube.titulos}</span><span className="text-xs text-slate-500">títulos</span></>
  if (ordem === 'valor')
    return (
      <>
        <span className="block text-sm font-bold">{valores ? moeda(valores.get(clube.id) ?? 0) : '…'}</span>
        <span className="text-xs text-slate-500">elenco</span>
      </>
    )
  return <><span className="font-display block text-2xl font-bold">{clube.rating}</span><span className="text-xs text-slate-500">rating</span></>
}

function Lista({ clubes, ordem, valores }) {
  return (
    <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 xl:grid-cols-3">
      {clubes.map((clube) => (
        // content-visibility: o navegador só desenha os cartões que estão perto da tela
        <li key={clube.id} className="[contain-intrinsic-size:auto_6rem] [content-visibility:auto]">
          <Link to={`/clubes/${clube.id}`} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 transition-[border-color,box-shadow] duration-200 hover:border-emerald-400/50 hover:shadow-glow-suave active:bg-slate-800">
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="truncate font-medium">
                  <BandeiraClube id={clube.id} className="mr-1.5" />
                  {clube.pos ? `${clube.pos}º ` : ''}
                  {clube.nome}
                </span>
                {clube.titulos > 0 && (
                  <span title={`${clube.titulos} título(s)`} className="shrink-0 text-xs text-amber-300">🏆×{clube.titulos}</span>
                )}
              </span>
              {clube.liga && (
                <span className="my-0.5 inline-block rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">{clube.liga}</span>
              )}
              <span className="block truncate text-xs text-slate-500">
                {[clube.ligas_reais?.nome, clube.perfis?.apelido ?? 'Máquina'].filter(Boolean).join(' · ')}
              </span>
              {clube.faixa && <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold ${corDoCaixa(clube.faixa)}`}>{rotuloDoCaixa(clube.faixa)}</span>}
            </span>
            <span className="max-w-28 shrink-0 text-center">
              <Destaque clube={clube} ordem={ordem} valores={valores} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function Clubes() {
  const { admin } = useEhAdmin()
  const { dados, erro, carregando, recarregar } = useConsulta(buscarListaClubes)

  // Ordenação na URL (?ordem=caixa&dir=desc): sobrevive ao recarregar e ao voltar
  const [params, setParams] = useSearchParams()
  const ordemUrl = params.get('ordem')
  const ordem = ORDENS.some(([k]) => k === ordemUrl) ? ordemUrl : 'rating'
  const dirPadrao = ORDENS.find(([k]) => k === ordem)[2]
  const dirUrl = params.get('dir')
  const dir = dirUrl === 'asc' || dirUrl === 'desc' ? dirUrl : dirPadrao
  const mudarParams = (mudancas) =>
    setParams(
      (atual) => {
        const novo = new URLSearchParams(atual)
        for (const [k, v] of Object.entries(mudancas)) {
          if (v === null) novo.delete(k)
          else novo.set(k, v)
        }
        return novo
      },
      { replace: true },
    )
  // Trocar de ordenação volta à direção padrão dela
  const escolherOrdem = (nova) => mudarParams({ ordem: nova === 'rating' ? null : nova, dir: null })
  const inverter = () => mudarParams({ dir: dir === 'asc' ? 'desc' : 'asc' })

  // Filtros por superliga e série, também na URL (?liga=1&serie=2)
  const { superligas } = useSuperligas()
  const superliga = Number(params.get('liga')) || null
  const serie = Number(params.get('serie')) || null

  // O valor do elenco só é carregado quando alguém ordena por ele
  const buscarValores = useCallback(async () => (ordem === 'valor' ? { data: await buscarValoresDeElenco() } : { data: null }), [ordem])
  const valoresConsulta = useConsulta(buscarValores, { manter: true })
  const valores = ordem === 'valor' ? valoresConsulta.dados : null

  // texto: o que está no campo; termo: o que filtra, 150 ms depois
  const [texto, setTexto] = useState(lerBusca)
  const [termo, setTermo] = useState(() => normalizar(texto))

  useEffect(() => {
    guardarBusca(texto)
    const espera = setTimeout(() => setTermo(normalizar(texto)), ESPERA)
    return () => clearTimeout(espera)
  }, [texto])

  // Textos pesquisáveis preparados uma vez só por carga da lista
  const indexados = useMemo(() => (dados ?? []).map(indexar), [dados])
  // Filtrar não mexe em clube.pos: continua a posição no ranking geral
  const filtrados = useMemo(() => {
    const noFiltro = (c) => (!superliga || c.superliga_id === superliga) && (!serie || c.nivel === serie)
    return ordenar(filtrar(indexados, termo).filter(noFiltro), ordem, dir, valores)
  }, [indexados, termo, superliga, serie, ordem, dir, valores])

  let conteudo
  if (carregando) conteudo = <Esqueleto />
  else if (erro) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (!dados.length) conteudo = <Vazio>Nenhum clube cadastrado.</Vazio>
  else if (!filtrados.length) conteudo = <Vazio>Nenhum clube encontrado</Vazio>
  else if (ordem === 'valor' && valoresConsulta.erro && !valores) conteudo = <Erro erro={valoresConsulta.erro} aoTentar={valoresConsulta.recarregar} />
  else conteudo = <Lista clubes={filtrados} ordem={ordem} valores={valores} />

  return (
    <section>
      <div className="mb-1 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Clubes</h2>
        <Link to="/clubes/inseridos" className="flex min-h-10 items-center rounded-lg border border-slate-700 px-3 text-sm text-emerald-400">
          Clubes inseridos →
        </Link>
      </div>
      <Link to="/donos" className="mb-2 flex min-h-12 items-center justify-between gap-3 rounded-xl border border-emerald-400/40 bg-slate-900 px-3 text-sm font-semibold">
        Ver só os clubes com dono
        <span aria-hidden="true" className="text-emerald-400">→</span>
      </Link>
      {admin && (
        <Link to="/clubes/sul-americana" className="mb-2 flex min-h-12 items-center justify-between gap-3 rounded-xl border border-emerald-400/40 bg-slate-900 px-3 text-sm font-semibold">
          Elencos das ligas novas (rascunho)
          <span aria-hidden="true" className="text-emerald-400">→</span>
        </Link>
      )}
      <CampoBusca texto={texto} aoMudar={setTexto} total={(termo || superliga || serie) && !carregando && !erro ? filtrados.length : null} />
      <div className="mb-2 grid grid-cols-2 gap-2">
        <select
          value={superliga ?? ''}
          onChange={(e) => mudarParams({ liga: e.target.value || null })}
          aria-label="Filtrar por superliga"
          className="min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base"
        >
          <option value="">Todas as superligas</option>
          {superligas.map((s) => (
            <option key={s.id} value={s.id}>{nomeCurto(s)}</option>
          ))}
        </select>
        <select
          value={serie ?? ''}
          onChange={(e) => mudarParams({ serie: e.target.value || null })}
          aria-label="Filtrar por série"
          className="min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base"
        >
          <option value="">Todas as séries</option>
          {[1, 2, 3].map((n) => (
            <option key={n} value={n}>{nomeDaSerie(n)}</option>
          ))}
        </select>
      </div>
      <div className="mb-3 flex items-center gap-2">
        <select
          value={ordem}
          onChange={(e) => escolherOrdem(e.target.value)}
          aria-label="Ordenar por"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base"
        >
          {ORDENS.map(([chave, rotulo]) => (
            <option key={chave} value={chave}>Ordenar por: {rotulo}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={inverter}
          aria-label={dir === 'asc' ? 'Ordem crescente; tocar para inverter' : 'Ordem decrescente; tocar para inverter'}
          className="size-11 shrink-0 rounded-lg border border-slate-700 text-lg"
        >
          {dir === 'asc' ? '↑' : '↓'}
        </button>
      </div>
      {conteudo}
    </section>
  )
}
