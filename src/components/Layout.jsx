import { Download, Ellipsis, LogOut, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { LigaProvider } from '../contexts/LigaContext.jsx'
import { useLiga } from '../contexts/liga.js'
import { useAuth } from '../contexts/auth.js'
import { OrigensProvider } from '../contexts/OrigensContext.jsx'
import { PendenciasProvider } from '../contexts/PendenciasContext.jsx'
import { usePendencias } from '../contexts/pendencias.js'
import { PalpitesProvider } from '../contexts/PalpitesContext.jsx'
import { useToast } from '../contexts/toast.js'
import { useEhAdmin } from '../hooks/useEhAdmin.js'
import { useDicaIos, useInstalar } from '../hooks/useInstalar.js'
import SaldoRake from './SaldoRake.jsx'
import SeletorTema from './SeletorTema.jsx'
import { data } from '../lib/formato.js'
import { estaNaRota, itensVisiveis, ordemDaBarra } from '../lib/navegacao.js'

function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-2xl leading-none font-bold tracking-wider uppercase ${className}`}>
      <img src="/icons/icon-192.png" alt="" width="32" height="32" className="size-8 shrink-0 rounded-lg" />
      <span>
        Fut<span className="text-emerald-400 [text-shadow:0_0_14px_rgb(0_224_138/0.55)]">PH</span>
      </span>
    </span>
  )
}

// Discreto: só aparece quando o navegador oferece instalar e o app ainda não está instalado
function BotaoInstalar({ className = '' }) {
  const { podeInstalar, instalar } = useInstalar()
  if (!podeInstalar) return null
  return (
    <button
      type="button"
      onClick={instalar}
      className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 ${className}`}
    >
      <Download aria-hidden="true" className="size-5 shrink-0" />
      Instalar app
    </button>
  )
}

// Selo com o número de propostas recebidas pendentes; some quando for 0
function Selo({ item, className = '' }) {
  const { recebidas: propostas, alertas, vendas } = usePendencias()
  const recebidas = item.selo === 'vendas' ? vendas.length : propostas
  if (item.selo === 'alertas') {
    // Só o que é urgente: contrato com 60 dias ou menos e clube sem treinador
    const n = alertas ? [...alertas.contratos, ...alertas.staff].filter((c) => c.dias <= 60).length + Number(alertas.vagas.includes('treinador')) : 0
    if (n === 0) return null
    return (
      <span role="status" aria-label={`${n} ${n === 1 ? 'alerta' : 'alertas'} no seu clube`} className={`flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] leading-none font-bold text-white tabular-nums ${className}`}>
        {n}
      </span>
    )
  }
  if (!['propostas', 'vendas'].includes(item.selo) || recebidas <= 0) return null
  return (
    <span
      role="status"
      aria-label={`${recebidas} ${recebidas === 1 ? 'proposta recebida pendente' : 'propostas recebidas pendentes'}`}
      className={`flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-400 px-1.5 text-[11px] leading-none font-bold text-slate-950 tabular-nums ${className}`}
    >
      {recebidas > 99 ? '99+' : recebidas}
    </span>
  )
}

// Desktop (lg+): menu fixo à esquerda
function Sidebar({ itens }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-800 bg-slate-900/80 backdrop-blur lg:flex">
      <div className="px-6 pt-6 pb-5">
        <Logo />
        <p className="mt-1 text-[11px] tracking-widest text-slate-500 uppercase">Liga fictícia</p>
      </div>
      <nav aria-label="Principal" className="flex-1 space-y-1 overflow-y-auto px-3 pb-6">
        {itens.map((item) => {
          const { para, rotulo, Icone } = item
          return (
          <NavLink
            key={para}
            to={para}
            className={({ isActive }) =>
              `relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-[background-color,color,box-shadow] duration-200 ${
                isActive
                  ? 'bg-emerald-400/10 text-emerald-400 shadow-glow-suave'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-full bg-emerald-400" />}
                <Icone aria-hidden="true" className="size-5 shrink-0" />
                {rotulo}
                <Selo item={item} className="ml-auto" />
              </>
            )}
          </NavLink>
          )
        })}
      </nav>
      <div className="space-y-2 border-t border-slate-800 p-3">
        <SeletorTema />
        <BotaoInstalar />
      </div>
    </aside>
  )
}

// Celular (abaixo de lg): 4 itens principais + "Mais" com os demais
function BarraInferior({ itens }) {
  const [aberta, setAberta] = useState(false)
  const { pathname } = useLocation()
  const principais = ordemDaBarra(itens.filter((i) => i.principal))
  const extras = itens.filter((i) => !i.principal)
  const dentroDoMais = extras.some((i) => estaNaRota(i, pathname))

  useEffect(() => {
    if (!aberta) return
    const aoTeclar = (e) => e.key === 'Escape' && setAberta(false)
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aberta])

  const classeItem = (ativo) =>
    `relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap transition-colors duration-200 ${ativo ? 'text-emerald-400' : 'text-slate-400'}`

  // Traço brilhante em cima do item ativo
  const indicador = (ativo) =>
    ativo && <span aria-hidden="true" className="absolute top-0 h-0.5 w-8 rounded-full bg-emerald-400 shadow-glow" />

  return (
    <>
      {aberta && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Fechar menu" onClick={() => setAberta(false)} className="absolute inset-0 bg-black/70" />
          <div
            role="dialog"
            aria-label="Mais telas"
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[70vh] max-w-2xl flex-col rounded-t-2xl border-t border-emerald-400/30 bg-slate-900 px-3 pt-3"
          >
            <div className="mb-1 flex shrink-0 items-center justify-between px-2">
              <h2 className="font-display text-lg font-bold tracking-wider uppercase">Mais</h2>
              <button type="button" aria-label="Fechar" onClick={() => setAberta(false)} className="flex size-12 items-center justify-center text-slate-400">
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>
            <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              {extras.map(({ para, rotulo, Icone }) => (
                <li key={para}>
                  <NavLink
                    to={para}
                    onClick={() => setAberta(false)}
                    className={({ isActive }) =>
                      `flex min-h-12 items-center gap-3 rounded-lg px-3 text-base ${isActive ? 'bg-emerald-400/10 text-emerald-400 shadow-glow-suave' : 'text-slate-200'}`
                    }
                  >
                    <Icone aria-hidden="true" className="size-5" />
                    {rotulo}
                  </NavLink>
                </li>
              ))}
              <li>
                <BotaoInstalar className="min-h-12 text-base" />
              </li>
              <li className="mt-2 border-t border-slate-800 px-3 pt-3">
                <p className="mb-1.5 text-xs text-slate-500">Tema do app</p>
                <SeletorTema />
              </li>
            </ul>
          </div>
        </div>
      )}

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="mx-auto flex max-w-2xl">
          {principais.map((item) => {
            const { para, rotulo, Icone } = item
            return (
            <li key={para} className="min-w-0 flex-1">
              <NavLink to={para} onClick={() => setAberta(false)} className={({ isActive }) => classeItem(isActive)}>
                {({ isActive }) => (
                  <>
                    {indicador(isActive)}
                    <span className="relative">
                      <Icone aria-hidden="true" className={`size-5 ${isActive ? 'drop-shadow-[0_0_6px_rgb(0_224_138/0.8)]' : ''}`} />
                      <Selo item={item} className="absolute -top-2 left-3 border border-slate-900" />
                    </span>
                    {rotulo}
                  </>
                )}
              </NavLink>
            </li>
            )
          })}
          <li className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setAberta((a) => !a)}
              aria-expanded={aberta}
              className={`w-full ${classeItem(aberta || dentroDoMais)}`}
            >
              {indicador(aberta || dentroDoMais)}
              <Ellipsis aria-hidden="true" className="size-5" />
              Mais
            </button>
          </li>
        </ul>
      </nav>
    </>
  )
}

function DataDaLiga() {
  const { hoje, falhou } = useLiga()
  return (
    <p className="text-xs text-slate-400">
      Liga: <span className="font-display text-sm font-semibold text-slate-200 tabular-nums">{hoje ? data(hoje) : falhou ? 'indisponível' : '…'}</span>
    </p>
  )
}

// Guarda a altura do cabeçalho fixo em --topo, para cabeçalhos de tabela grudarem logo abaixo dele
function medirTopo(el) {
  if (!el) return undefined
  const atualizar = () => document.documentElement.style.setProperty('--topo', `${el.offsetHeight}px`)
  atualizar()
  const observador = new ResizeObserver(atualizar)
  observador.observe(el)
  return () => observador.disconnect()
}

export default function Layout() {
  const { usuario, sair } = useAuth()
  const avisar = useToast()
  const { admin } = useEhAdmin()
  const itens = itensVisiveis(admin)
  useDicaIos(avisar)

  async function aoSair() {
    try {
      await sair()
    } catch (e) {
      avisar(`Não foi possível sair: ${e.message}`, 'erro')
    }
  }

  return (
    <LigaProvider>
      <OrigensProvider>
      <PendenciasProvider>
      <PalpitesProvider>
        <div className="relative min-h-dvh overflow-x-clip lg:pl-60">
          <Sidebar itens={itens} />
          <div className="mx-auto min-h-dvh max-w-2xl lg:max-w-[1280px]">
            <div ref={medirTopo} className="sticky top-0 z-10">
              <header className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/90 px-4 py-3 backdrop-blur lg:px-6">
                <div className="shrink-0">
                  <h1 className="lg:hidden">
                    <Logo />
                  </h1>
                  <DataDaLiga />
                </div>
                <div className="flex min-w-0 items-center gap-3 text-sm">
                  <div className="min-w-0 text-right">
                    <p className="truncate text-slate-400">{usuario?.user_metadata?.apelido ?? usuario?.email}</p>
                    <SaldoRake usuarioId={usuario?.id} />
                  </div>
                  <button
                    type="button"
                    onClick={aoSair}
                    className="flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 px-3 transition-colors hover:border-emerald-400/60 hover:text-emerald-400"
                  >
                    <LogOut aria-hidden="true" className="size-4" />
                    Sair
                  </button>
                </div>
              </header>
            </div>

            <main className="px-4 pt-4 pb-[calc(7rem+env(safe-area-inset-bottom))] lg:px-6 lg:pb-10">
              <Outlet />
            </main>
          </div>
          <BarraInferior itens={itens} />
        </div>
      </PalpitesProvider>
      </PendenciasProvider>
      </OrigensProvider>
    </LigaProvider>
  )
}
