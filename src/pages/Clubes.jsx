import { Link } from 'react-router-dom'
import { Erro, Vazio } from '../components/Estado.jsx'
import { moeda } from '../lib/formato.js'
import { buscarListaClubes } from '../lib/listaClubes.js'
import { useConsulta } from '../lib/useConsulta.js'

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
  if (!clubes.length) return <Vazio>Nenhum clube cadastrado.</Vazio>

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

  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold">Clubes</h2>
      {carregando ? <Esqueleto /> : erro ? <Erro erro={erro} aoTentar={recarregar} /> : <Lista clubes={dados} />}
    </section>
  )
}
