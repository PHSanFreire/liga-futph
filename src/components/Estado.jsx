import { traduzirErro } from '../lib/erros.js'
import EmptyState from './ui/EmptyState.jsx'

export function Carregando({ texto = 'Carregando…' }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-12 text-slate-400">
      <div className="size-8 animate-spin rounded-full border-2 border-slate-700 border-t-emerald-400" />
      <p className="text-sm">{texto}</p>
    </div>
  )
}

export function Erro({ erro, aoTentar }) {
  return (
    <div role="alert" className="rounded-xl border border-red-900 bg-red-950/50 p-4 text-sm">
      <p className="font-medium text-red-300">Não foi possível carregar os dados.</p>
      <p className="mt-1 break-words text-red-400/80">{traduzirErro(erro)}</p>
      {aoTentar && (
        <button type="button" onClick={aoTentar} className="mt-3 rounded-lg bg-red-900 px-4 py-2 font-medium">
          Tentar de novo
        </button>
      )}
    </div>
  )
}

export function Vazio({ children }) {
  return <EmptyState>{children}</EmptyState>
}
