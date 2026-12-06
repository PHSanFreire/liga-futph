import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { LeiloesProvider } from '../contexts/LeiloesContext.jsx'
import { LigaProvider } from '../contexts/LigaContext.jsx'
import { useLiga } from '../contexts/liga.js'
import { useAuth } from '../contexts/auth.js'
import { useToast } from '../contexts/toast.js'
import { useEhAdmin } from '../hooks/useEhAdmin.js'
import { data } from '../lib/formato.js'
import MeusLeiloes from './MeusLeiloes.jsx'

const abas = [
  { para: '/meu-clube', rotulo: 'Meu Clube', icone: '⭐' },
  { para: '/clubes', rotulo: 'Clubes', icone: '🛡️' },
  { para: '/liga', rotulo: 'Liga', icone: '🏆' },
  { para: '/mercado', rotulo: 'Mercado', icone: '🔁' },
  { para: '/propostas', rotulo: 'Propostas', icone: '📨' },
  { para: '/carteira', rotulo: 'Carteira', icone: '💰' },
  { para: '/jogadores', rotulo: 'Jogadores', icone: '🔎' },
]

// Telas estreitas: 4 itens principais + "Mais" (o resto vai na folha)
const PRINCIPAIS = ['/meu-clube', '/liga', '/mercado', '/propostas']

function BarraInferior({ itens }) {
  const [aberta, setAberta] = useState(false)
  const { pathname } = useLocation()
  const principais = PRINCIPAIS.map((p) => itens.find((i) => i.para === p)).filter(Boolean)
  const extras = itens.filter((i) => !PRINCIPAIS.includes(i.para))
  const dentroDoMais = extras.some((i) => pathname === i.para || pathname.startsWith(`${i.para}/`))

  useEffect(() => {
    if (!aberta) return
    const aoTeclar = (e) => e.key === 'Escape' && setAberta(false)
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aberta])

  const classeItem = (ativo) =>
    `flex flex-col items-center gap-0.5 py-2.5 text-[11px] whitespace-nowrap ${ativo ? 'text-emerald-400' : 'text-slate-400'}`

  return (
    <>
      {aberta && (
        <div className="fixed inset-0 z-40 sm:hidden">
          <button type="button" aria-label="Fechar menu" onClick={() => setAberta(false)} className="absolute inset-0 bg-black/60" />
          <div
            role="dialog"
            aria-label="Mais telas"
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[70vh] max-w-lg flex-col rounded-t-2xl border-t border-slate-700 bg-slate-900 px-3 pt-3"
          >
            <div className="mb-1 flex shrink-0 items-center justify-between px-2">
              <h2 className="font-semibold">Mais</h2>
              <button type="button" aria-label="Fechar" onClick={() => setAberta(false)} className="size-12 text-xl text-slate-400">
                ✕
              </button>
            </div>
            <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              {extras.map((aba) => (
                <li key={aba.para}>
                  <NavLink
                    to={aba.para}
                    onClick={() => setAberta(false)}
                    className={({ isActive }) =>
                      `flex min-h-12 items-center gap-3 rounded-lg px-3 text-base ${isActive ? 'bg-slate-800 text-emerald-400' : 'text-slate-200'}`
                    }
                  >
                    <span aria-hidden="true" className="text-xl">{aba.icone}</span>
                    {aba.rotulo}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-900 pb-[env(safe-area-inset-bottom)]">
        {/* Estreita: 4 principais + Mais */}
        <ul className="mx-auto flex max-w-lg sm:hidden">
          {principais.map((aba) => (
            <li key={aba.para} className="min-w-0 flex-1">
              <NavLink to={aba.para} onClick={() => setAberta(false)} className={({ isActive }) => classeItem(isActive)}>
                <span aria-hidden="true" className="text-xl">{aba.icone}</span>
                {aba.rotulo}
              </NavLink>
            </li>
          ))}
          <li className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setAberta((a) => !a)}
              aria-expanded={aberta}
              className={`w-full ${classeItem(aberta || dentroDoMais)}`}
            >
              <span aria-hidden="true" className="text-xl">☰</span>
              Mais
            </button>
          </li>
        </ul>
        {/* Larga: todos os itens, como antes */}
        <ul className="mx-auto hidden max-w-lg sm:flex">
          {itens.map((aba) => (
            <li key={aba.para} className="min-w-0 flex-1">
              <NavLink to={aba.para} className={({ isActive }) => classeItem(isActive)}>
                <span aria-hidden="true" className="text-xl">{aba.icone}</span>
                {aba.rotulo}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}

function DataDaLiga() {
  const { hoje, falhou } = useLiga()
  return <p className="text-xs text-slate-400">Liga: {hoje ? data(hoje) : falhou ? 'indisponível' : '…'}</p>
}

export default function Layout() {
  const { usuario, sair } = useAuth()
  const avisar = useToast()
  const { admin } = useEhAdmin()
  const visiveis = admin ? [...abas, { para: '/admin', rotulo: 'Admin', icone: '⚙️' }] : abas

  async function aoSair() {
    try {
      await sair()
    } catch (e) {
      avisar(`Não foi possível sair: ${e.message}`, 'erro')
    }
  }

  return (
    <LigaProvider>
      <LeiloesProvider>
        <div className="mx-auto min-h-dvh max-w-lg">
          <MeusLeiloes
            fixo={(faixa) => (
              <div className="sticky top-0 z-10">
                <header className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/95 px-4 py-3 backdrop-blur">
                  <div className="shrink-0">
                    <h1 className="text-lg leading-tight font-bold">
                      Liga <span className="text-emerald-400">FutPH</span>
                    </h1>
                    <DataDaLiga />
                  </div>
                  <div className="flex min-w-0 items-center gap-3 text-sm">
                    <span className="truncate text-slate-400">{usuario?.user_metadata?.apelido ?? usuario?.email}</span>
                    <button type="button" onClick={aoSair} className="shrink-0 rounded-lg border border-slate-700 px-3 py-1.5">
                      Sair
                    </button>
                  </div>
                </header>
                {faixa}
              </div>
            )}
          />

          <main className="px-4 pt-4 pb-[calc(7rem+env(safe-area-inset-bottom))]">
            <Outlet />
          </main>

          <BarraInferior itens={visiveis} />
        </div>
      </LeiloesProvider>
    </LigaProvider>
  )
}
