import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/auth.js'
import { useToast } from '../contexts/toast.js'

const abas = [
  { para: '/meu-clube', rotulo: 'Meu Clube', icone: '⭐' },
  { para: '/clubes', rotulo: 'Clubes', icone: '🛡️' },
  { para: '/mercado', rotulo: 'Mercado', icone: '🔁' },
  { para: '/propostas', rotulo: 'Propostas', icone: '📨' },
  { para: '/carteira', rotulo: 'Carteira', icone: '💰' },
]

export default function Layout() {
  const { usuario, sair } = useAuth()
  const avisar = useToast()

  async function aoSair() {
    try {
      await sair()
    } catch (e) {
      avisar(`Não foi possível sair: ${e.message}`, 'erro')
    }
  }

  return (
    <div className="mx-auto min-h-dvh max-w-lg">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/95 px-4 py-3 backdrop-blur">
        <h1 className="text-lg font-bold">
          Liga <span className="text-emerald-400">FutPH</span>
        </h1>
        <div className="flex min-w-0 items-center gap-3 text-sm">
          <span className="truncate text-slate-400">{usuario?.user_metadata?.apelido ?? usuario?.email}</span>
          <button type="button" onClick={aoSair} className="shrink-0 rounded-lg border border-slate-700 px-3 py-1.5">
            Sair
          </button>
        </div>
      </header>

      <main className="px-4 pt-4 pb-28">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-800 bg-slate-900 pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto flex max-w-lg">
          {abas.map((aba) => (
            <li key={aba.para} className="flex-1">
              <NavLink
                to={aba.para}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 py-2.5 text-xs ${isActive ? 'text-emerald-400' : 'text-slate-400'}`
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
  )
}
