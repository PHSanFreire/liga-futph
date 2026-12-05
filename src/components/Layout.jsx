import { NavLink, Outlet } from 'react-router-dom'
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
]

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

          <main className="px-4 pt-4 pb-28">
            <Outlet />
          </main>

          <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-800 bg-slate-900 pb-[env(safe-area-inset-bottom)]">
            <ul className="mx-auto flex max-w-lg">
              {visiveis.map((aba) => (
                <li key={aba.para} className="min-w-0 flex-1">
                  <NavLink
                    to={aba.para}
                    className={({ isActive }) =>
                      `flex flex-col items-center gap-0.5 py-2.5 whitespace-nowrap ${admin ? 'text-[10px]' : 'text-[11px]'} ${isActive ? 'text-emerald-400' : 'text-slate-400'}`
                    }
                  >
                    <span aria-hidden="true" className="text-xl">{aba.icone}</span>
                    {aba.rotulo}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </LeiloesProvider>
    </LigaProvider>
  )
}
