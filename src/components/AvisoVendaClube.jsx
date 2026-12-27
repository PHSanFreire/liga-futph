import { ChevronRight, Handshake } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePendencias } from '../contexts/pendencias.js'
import { moeda } from '../lib/formato.js'

// Início: alguém quer comprar meu clube, ou me ofereceu o clube dele. A resposta é na Carteira
export default function AvisoVendaClube() {
  const { vendas } = usePendencias()
  if (!vendas?.length) return null
  return (
    <ul className="space-y-2">
      {vendas.map((v) => (
        <li key={v.id}>
          <Link to="/carteira" className="flex min-h-12 items-center gap-3 rounded-xl border border-emerald-400/60 bg-emerald-950 px-3 py-2 text-emerald-400">
            <Handshake aria-hidden="true" className="size-5 shrink-0" />
            <span className="min-w-0 flex-1">
              <b className="block text-sm">{v.oferta ? `${v.comprador_apelido} quer comprar seu clube` : `${v.vendedor_apelido} quer vender um clube a você`}</b>
              <span className="block text-xs">
                {v.clube_nome} por {moeda(v.preco)}. Tem interesse?
              </span>
            </span>
            <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
