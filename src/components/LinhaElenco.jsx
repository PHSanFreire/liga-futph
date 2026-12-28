import { ChevronRight } from 'lucide-react'
import { BandeiraJogador } from './Bandeira.jsx'
import CaraZangada from './CaraZangada.jsx'
import Energia from './Energia.jsx'
import Idade from './Idade.jsx'
import { SeloFase } from './OpiniaoComissao.jsx'
import PosBadge from './PosBadge.jsx'
import NotaBadge from './ui/NotaBadge.jsx'

// Jogador do meu elenco em uma linha curta: o toque abre a página dele com o resto.
// avisos: lista de textos curtos em destaque (contrato, lesão, à venda)
export default function LinhaElenco({ jogador, numero, energia, opiniao, humor, avisos = [], fora = false, aoAbrir }) {
  return (
    <li>
      <button
        type="button"
        onClick={aoAbrir}
        className={`flex min-h-14 w-full items-center gap-2.5 rounded-xl border bg-slate-900 px-2.5 py-1.5 text-left hover:border-emerald-400/50 ${fora ? 'border-red-800' : 'border-slate-800'}`}
      >
        <NotaBadge nota={jogador.nota} className="size-10 text-lg" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-sm font-medium">
              {numero != null && <span className="mr-1.5 text-xs font-bold text-slate-500 tabular-nums">#{numero}</span>}
              <BandeiraJogador id={jogador.id} className="mr-1.5" />
              {jogador.nome}
            </span>
            <CaraZangada humor={humor} />
            <SeloFase opiniao={opiniao} />
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
            <PosBadge pos={jogador.posicao} />
            <Idade idade={jogador.idade} posicao={jogador.posicao} />
            <Energia valor={energia} />
          </span>
          {avisos.length > 0 && <span className="mt-1 block text-xs font-medium text-amber-300">{avisos.join(' · ')}</span>}
        </span>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
      </button>
    </li>
  )
}
