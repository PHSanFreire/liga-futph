import { Link } from 'react-router-dom'

// Estado vazio para o usuário que ainda não tem clube
export default function SemClube() {
  return (
    <div className="mb-3 rounded-xl border border-amber-900 bg-amber-950/40 p-5 text-center">
      <p className="font-medium text-amber-300">Você ainda não tem um clube</p>
      <div className="mt-3 flex flex-wrap justify-center gap-2 text-sm font-semibold">
        <Link to="/escolher-clube" className="rounded-lg bg-emerald-500 px-4 py-2.5 text-slate-950">
          Escolher clube
        </Link>
        <Link to="/liga?aba=noticias" className="rounded-lg border border-slate-700 px-4 py-2.5 text-slate-300">
          Notícias
        </Link>
      </div>
    </div>
  )
}
