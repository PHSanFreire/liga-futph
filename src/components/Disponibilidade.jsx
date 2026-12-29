import { BandeiraJogador } from './Bandeira.jsx'
import { useLiga } from '../contexts/liga.js'
import { diasFora, textoAmarelos, textoFora, textoGravidade } from '../lib/disponibilidade.js'
import { data } from '../lib/formato.js'
import Dobra from './Dobra.jsx'
import PosBadge from './PosBadge.jsx'

export function SeloFora({ indisponivel }) {
  const { hoje } = useLiga()
  const cor = indisponivel.motivo === 'lesao' ? 'bg-red-950 text-red-300' : 'bg-amber-950 text-amber-300'
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${cor}`}>{textoFora(indisponivel, hoje)}</span>
}

// Linha "Situação" de um jogador do elenco
export function Situacao({ indisponivel, cartoes }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      <span className="text-slate-500">Situação:</span>
      {indisponivel ? <SeloFora indisponivel={indisponivel} /> : <span className="font-medium text-success-400">Disponível</span>}
      <span className="text-slate-400">{textoAmarelos(cartoes)}</span>
    </span>
  )
}

// Indisponíveis do clube, de quem volta primeiro para quem demora mais. Fechada: o elenco já mostra quem está fora
export function Enfermaria({ jogadores, fora }) {
  const { hoje } = useLiga()
  const lista = jogadores
    .filter((j) => fora.has(j.id))
    .map((j) => ({ ...j, indisponivel: fora.get(j.id) }))
    .sort((a, b) => diasFora(a.indisponivel, hoje) - diasFora(b.indisponivel, hoje) || a.nome.localeCompare(b.nome))

  if (lista.length === 0) return null
  const machucados = lista.filter((j) => j.indisponivel.motivo === 'lesao').length
  const suspensos = lista.length - machucados
  const resumo = [machucados && `${machucados} ${machucados === 1 ? 'machucado' : 'machucados'}`, suspensos && `${suspensos} ${suspensos === 1 ? 'suspenso' : 'suspensos'}`].filter(Boolean).join(', ')
  return (
    <Dobra titulo={`Desfalques: ${resumo}`} ancora="enfermaria">
      <ul className="divide-y divide-slate-800">
        {lista.map((j) => (
          <li key={j.id} className="flex items-center justify-between gap-3 p-3">
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">
                <BandeiraJogador id={j.id} className="mr-1.5" />
                {j.nome}
              </span>
              <span className="text-xs text-slate-500">
                <PosBadge pos={j.posicao} className="mr-1.5" />{textoGravidade(j.indisponivel)}{j.indisponivel.volta_em && ` · volta ${data(j.indisponivel.volta_em)}`}
              </span>
            </span>
            <span className="shrink-0">
              <SeloFora indisponivel={j.indisponivel} />
            </span>
          </li>
        ))}
      </ul>
    </Dobra>
  )
}
