import { Download, House, LogOut, Menu, X } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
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
import AvisosNoCelular from './AvisosNoCelular.jsx'
import SaldoRake from './SaldoRake.jsx'
import SeletorTema from './SeletorTema.jsx'
import { contarUrgentes } from '../lib/alertas.js'
import { conferirAvisos, desligarAvisos, limparNumero } from '../lib/avisos.js'
import { quandoApagar } from '../lib/cache.js'
import { data } from '../lib/formato.js'
import { horaDaLigaAgora } from '../lib/horaReal.js'
import { jaInstalado } from '../lib/instalar.js'
import { itensVisiveis } from '../lib/navegacao.js'
import { supabase } from '../lib/supabase.js'
import { adiantarTelas } from '../lib/telas.js'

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
    const n = contarUrgentes(alertas)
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

// Computador, nas telas sem roda: as quatro telas principais no topo. Nas telas com roda some (classe fora-da-roda, em index.css): lá valem as setas
function LinksDoTopo({ itens }) {
  return (
    <nav aria-label="Principal" className="fora-da-roda hidden items-center gap-1 lg:flex">
      {itens
        .filter((i) => i.principal)
        .map((item) => (
          <NavLink
            key={item.para}
            to={item.para}
            end={item.para === '/'}
            className={({ isActive }) => `flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium ${isActive ? 'bg-emerald-400/10 text-emerald-400' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <item.Icone aria-hidden="true" className="size-4 shrink-0" />
            {item.rotulo}
            <Selo item={item} />
          </NavLink>
        ))}
    </nav>
  )
}

// Menu com todas as telas, instalar, tema e sair. Abre pelo botão do topo.
// No celular sobe de baixo; no computador é um quadro embaixo do botão
function MenuGeral({ itens, aoFechar, aoSair }) {
  useEffect(() => {
    const aoTeclar = (e) => e.key === 'Escape' && aoFechar()
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aoFechar])

  return (
    <div className="fixed inset-0 z-40">
      <button type="button" aria-label="Fechar menu" onClick={aoFechar} className="absolute inset-0 bg-black/70 lg:bg-black/40" />
      <div role="dialog" aria-modal="true" aria-label="Menu" className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[85vh] max-w-2xl flex-col rounded-t-2xl border-t border-emerald-400/30 bg-slate-900 px-3 pt-3 lg:top-[calc(var(--topo)+0.5rem)] lg:right-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] lg:bottom-auto lg:left-auto lg:w-96 lg:rounded-2xl lg:border">
        <div className="mb-1 flex shrink-0 items-center justify-between px-2">
          <h2 className="font-display text-lg font-bold tracking-wider uppercase">Menu</h2>
          <button type="button" aria-label="Fechar" onClick={aoFechar} className="flex size-12 items-center justify-center text-slate-400">
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <ul className="grid grid-cols-2 gap-x-2">
            {itens.map((item) => {
              const { para, rotulo, Icone } = item
              return (
                <li key={para}>
                  <NavLink
                    to={para}
                    onClick={aoFechar}
                    className={({ isActive }) => `flex min-h-12 items-center gap-2.5 rounded-lg px-2.5 text-base whitespace-nowrap ${isActive ? 'bg-emerald-400/10 text-emerald-400 shadow-glow-suave' : 'text-slate-200'}`}
                  >
                    <Icone aria-hidden="true" className="size-5 shrink-0" />
                    {rotulo}
                    <Selo item={item} className="ml-auto" />
                  </NavLink>
                </li>
              )
            })}
          </ul>
          <BotaoInstalar className="min-h-12 text-base" />
          <div className="mt-2 border-t border-slate-800 pt-1">
            <AvisosNoCelular />
          </div>
          <div className="px-3 pt-1">
            <SeletorTema />
          </div>
          <button type="button" onClick={aoSair} className="mt-2 flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-base text-slate-200">
            <LogOut aria-hidden="true" className="size-5" />
            Sair da conta
          </button>
        </div>
      </div>
    </div>
  )
}

// Hora cheia da liga, contada no aparelho (não consulta o banco). Só redesenha quando a hora muda
function HoraDaLiga() {
  const { tempo } = useLiga()
  const [hora, setHora] = useState(() => horaDaLigaAgora(tempo))
  useEffect(() => {
    const conferir = () => setHora(horaDaLigaAgora(tempo))
    const primeira = setTimeout(conferir, 0)
    const timer = setInterval(conferir, 3000)
    return () => {
      clearTimeout(primeira)
      clearInterval(timer)
    }
  }, [tempo])
  if (hora === null) return null
  return <span className="inline-block min-w-[4.5ch] whitespace-pre"> · {hora}h</span>
}

function DataDaLiga() {
  const { hoje, falhou } = useLiga()
  return (
    <p className="text-xs text-slate-400">
      Liga: <span className="font-display text-sm font-semibold text-slate-200 tabular-nums">{hoje ? data(hoje) : falhou ? 'indisponível' : '…'}{hoje && <HoraDaLiga />}</span>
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

// Deixa as telas com roda prontas antes de a pessoa trocar. Espera um pouco para não disputar com a tela aberta;
// depois de uma ação ou dia novo, o guardado é apagado e isto refaz
function useTelasProntas(usuarioId) {
  useEffect(() => {
    if (!usuarioId) return undefined
    let timer
    const agendar = () => {
      clearTimeout(timer)
      timer = setTimeout(() => adiantarTelas(usuarioId), 1200)
    }
    agendar()
    const parar = quandoApagar(agendar)
    return () => {
      clearTimeout(timer)
      parar()
    }
  }, [usuarioId])
}

// Avisos do celular: confere o aparelho ao entrar e abre a tela do aviso tocado (mensagem do public/sw.js)
function useAvisosDoCelular(usuarioId) {
  const navegar = useNavigate()
  useEffect(() => {
    if (usuarioId) conferirAvisos().catch(() => {})
  }, [usuarioId])
  useEffect(() => {
    const aoVer = () => document.visibilityState === 'visible' && limparNumero().catch(() => {})
    aoVer()
    document.addEventListener('visibilitychange', aoVer)
    return () => document.removeEventListener('visibilitychange', aoVer)
  }, [])
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return undefined
    const aoReceber = (e) => e.data?.tipo === 'abrir' && String(e.data.url).startsWith('/') && navegar(e.data.url)
    navigator.serviceWorker.addEventListener('message', aoReceber)
    return () => navigator.serviceWorker.removeEventListener('message', aoReceber)
  }, [navegar])
}

// Abriu pelo ícone da tela inicial: conta para quem convidou esta pessoa (app_instalado; só a primeira vez vale). Uma vez por conta e aparelho
function useAppInstalado(usuarioId) {
  useEffect(() => {
    if (!usuarioId || !jaInstalado()) return
    const chave = `app-instalado-${usuarioId}`
    try {
      if (localStorage.getItem(chave)) return
    } catch {
      // sem armazenamento, avisa de novo: o banco ignora a repetição
    }
    supabase.rpc('app_instalado').then(({ error }) => {
      if (error) return
      try {
        localStorage.setItem(chave, '1')
      } catch {
        // idem
      }
    })
  }, [usuarioId])
}

// Tela nova começa do topo (a volta do navegador mantém o lugar). Quem abre numa parte da tela desce depois disso
function useTopoAoTrocar() {
  const { pathname } = useLocation()
  const tipo = useNavigationType()
  useLayoutEffect(() => {
    if (tipo !== 'POP') window.scrollTo(0, 0)
    // só quando a tela muda, não quando muda uma aba dela
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])
}

export default function Layout() {
  const { usuario, sair } = useAuth()
  const avisar = useToast()
  const { admin } = useEhAdmin()
  const itens = itensVisiveis(admin)
  useDicaIos(avisar)
  useTelasProntas(usuario?.id)
  useTopoAoTrocar()
  useAvisosDoCelular(usuario?.id)
  useAppInstalado(usuario?.id)
  const [menuAberto, setMenuAberto] = useState(false)
  const fecharMenu = useCallback(() => setMenuAberto(false), [])

  async function aoSair() {
    // O próximo a entrar neste aparelho não pode receber os avisos de quem saiu
    await desligarAvisos().catch(() => {})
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
        <div className="relative min-h-dvh overflow-x-clip">
          <div className="mx-auto min-h-dvh max-w-2xl lg:max-w-none">
            <div ref={medirTopo} className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
              <header className="mx-auto flex max-w-[80rem] items-center justify-between gap-3 px-4 py-3 lg:px-6">
                <div className="shrink-0 lg:flex lg:items-center lg:gap-6">
                  <h1>
                    <Link to="/" aria-label="FutPH, ir para o Início">
                      <Logo />
                    </Link>
                  </h1>
                  <DataDaLiga />
                </div>
                <LinksDoTopo itens={itens} />
                <div className="flex min-w-0 items-center gap-3 text-sm">
                  <div className="min-w-0 text-right">
                    <p className="truncate text-slate-400">{usuario?.user_metadata?.apelido ?? usuario?.email}</p>
                    <SaldoRake usuarioId={usuario?.id} />
                  </div>
                  {/* Celular, fora das telas com roda: volta para a roda do Início */}
                  <Link to="/" aria-label="Voltar ao Início" className="fora-da-roda flex size-11 shrink-0 items-center justify-center rounded-lg border border-slate-700 text-emerald-400 active:bg-slate-800 lg:hidden">
                    <House aria-hidden="true" className="size-5" />
                  </Link>
                  <button type="button" aria-label="Abrir menu" aria-haspopup="dialog" onClick={() => setMenuAberto(true)} className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-slate-700 text-slate-200 hover:border-emerald-400/60 active:bg-slate-800">
                    <Menu aria-hidden="true" className="size-5" />
                  </button>
                </div>
              </header>
            </div>

            <main className="mx-auto max-w-[80rem] px-4 pt-4 pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:px-6 lg:pb-10">
              <Outlet />
            </main>
          </div>
          {menuAberto && <MenuGeral itens={itens} aoFechar={fecharMenu} aoSair={aoSair} />}
        </div>
      </PalpitesProvider>
      </PendenciasProvider>
      </OrigensProvider>
    </LigaProvider>
  )
}
