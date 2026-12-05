import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Erro, Vazio } from '../components/Estado.jsx'
import { normalizar } from '../lib/busca.js'
import { moeda } from '../lib/formato.js'
import { buscarListaClubes } from '../lib/listaClubes.js'
import { useConsulta } from '../lib/useConsulta.js'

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

// O cabeçalho do app muda de altura (faixa de leilão): o campo gruda logo abaixo dele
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
  const divisao = normalizar(clube.divisao) // ex.: "divisao 1 - elite"
  return {
    clube,
    // Termos que, digitados por inteiro, significam a divisão
    daDivisao: clube.nivel ? [`d${clube.nivel}`, divisao, ...divisao.split(' - ')] : [],
    campos: [normalizar(clube.nome), normalizar(clube.ligas_reais?.nome), clube.nivel ? `d${clube.nivel}` : '', divisao],
  }
}

// "elite" ou "d1" por inteiro trazem só a divisão (e não a liga "Eliteserien", por exemplo)
function filtrar(indexados, termo) {
  if (!termo) return indexados.map((i) => i.clube)
  const daDivisao = indexados.filter((i) => i.daDivisao.includes(termo))
  const achados = daDivisao.length ? daDivisao : indexados.filter((i) => i.campos.some((c) => c.includes(termo)))
  return achados.map((i) => i.clube)
}

function Esqueleto() {
  return (
    <ul role="status" aria-label="Carregando clubes" className="animate-pulse space-y-2">
      {Array.from({ length: 7 }, (_, i) => (
        <li key={i} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
          <span className="min-w-0 flex-1 space-y-2">
            <span className="block h-4 w-2/3 rounded bg-slate-800" />
            <span className="block h-3 w-1/2 rounded bg-slate-800" />
            <span className="block h-3 w-1/3 rounded bg-slate-800" />
          </span>
          <span className="h-10 w-12 rounded bg-slate-800" />
        </li>
      ))}
    </ul>
  )
}

function Lista({ clubes }) {
  return (
    <ul className="space-y-2">
      {clubes.map((clube) => (
        // content-visibility: o navegador só desenha os cartões que estão perto da tela
        <li key={clube.id} className="[contain-intrinsic-size:auto_6rem] [content-visibility:auto]">
          <Link to={`/clubes/${clube.id}`} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 active:bg-slate-800">
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="truncate font-medium">
                  {clube.pos ? `${clube.pos}º ` : ''}
                  {clube.nome}
                </span>
                {clube.titulos > 0 && (
                  <span title={`${clube.titulos} título(s)`} className="shrink-0 text-xs text-amber-300">🏆×{clube.titulos}</span>
                )}
                {clube.nivel && (
                  <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">D{clube.nivel}</span>
                )}
              </span>
              <span className="block truncate text-xs text-slate-500">
                {[clube.ligas_reais?.nome, clube.perfis?.apelido ?? 'Máquina'].filter(Boolean).join(' · ')}
              </span>
              <span className="block text-sm text-emerald-400">{moeda(clube.saldo)}</span>
            </span>
            <span className="text-center">
              <span className="block text-2xl font-bold">{clube.rating}</span>
              <span className="text-xs text-slate-500">rating</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function Clubes() {
  const { dados, erro, carregando, recarregar } = useConsulta(buscarListaClubes)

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
  const filtrados = useMemo(() => filtrar(indexados, termo), [indexados, termo])

  let conteudo
  if (carregando) conteudo = <Esqueleto />
  else if (erro) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (!dados.length) conteudo = <Vazio>Nenhum clube cadastrado.</Vazio>
  else if (!filtrados.length) conteudo = <Vazio>Nenhum clube encontrado</Vazio>
  else conteudo = <Lista clubes={filtrados} />

  return (
    <section>
      <h2 className="mb-1 text-xl font-semibold">Clubes</h2>
      <CampoBusca texto={texto} aoMudar={setTexto} total={termo && !carregando && !erro ? filtrados.length : null} />
      {conteudo}
    </section>
  )
}
