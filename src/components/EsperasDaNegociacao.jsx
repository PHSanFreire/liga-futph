import { Link } from 'react-router-dom'
import { data } from '../lib/formato.js'
import { BandeiraClube, BandeiraJogador } from './Bandeira.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

// Negociações que acabaram sem acordo: até quando o comprador espera. O vendedor pode liberar antes.
// esperas: linhas de minhas_esperas(). Some se não houver nenhuma.
export default function EsperasDaNegociacao({ esperas, porId, ocupado, aoLiberar }) {
  if (esperas.length === 0) return null
  return (
    <>
      <SectionTitle className="mt-6 mb-2">Sem acordo, esperando para tentar de novo ({esperas.length})</SectionTitle>
      <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
        {esperas.map((e) => {
          const outro = e.posso_liberar ? e.clube_id : e.vendedor_id
          return (
            <li key={`${e.tipo}-${e.clube_id}-${e.jogador_id}`} className="flex items-center justify-between gap-3 p-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">
                  <BandeiraJogador id={e.jogador_id} className="mr-1.5" />
                  <Link to={`/jogadores?jogador=${e.jogador_id}`}>{e.jogador}</Link>
                  {e.tipo === 'emprestimo' && <span className="ml-1.5 text-xs text-slate-400">empréstimo</span>}
                </p>
                <p className="text-xs text-slate-400">
                  <BandeiraClube id={outro} className="mr-1" />
                  {e.posso_liberar ? `O ${porId.get(outro)?.nome ?? '—'} pode tentar` : `Você pode tentar com o ${porId.get(outro)?.nome ?? '—'}`} de novo em {data(e.ate)}
                </p>
              </div>
              {e.posso_liberar && (
                <button type="button" disabled={ocupado} onClick={() => aoLiberar(e)} className="min-h-11 shrink-0 rounded-lg border border-emerald-400/60 px-3 text-sm font-semibold text-emerald-400 disabled:opacity-50">
                  Liberar
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
