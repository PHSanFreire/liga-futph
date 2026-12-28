import { moeda, moedaCurta } from '../lib/formato.js'
import Escudo from './Escudo.jsx'

// Centro da roda: nome em cima, escudo grande e saldo embaixo. children: mais uma linha, abaixo do saldo.
// A oval estreita nas pontas: as margens deixam o nome e o saldo onde ela ainda é larga
export default function CentroDoClube({ clube, children }) {
  return (
    <span className="flex h-full w-full flex-col items-center pt-[7%] pb-[16%]">
      <span className={`line-clamp-2 max-w-[82%] font-display leading-[1.1] font-bold ${clube.nome.length > 11 ? 'text-base' : 'text-xl'}`}>{clube.nome}</span>
      <Escudo id={clube.id} className="my-1.5 min-h-0 w-full flex-1" />
      <span className="text-[11px] leading-tight text-slate-400">
        Saldo
        <b title={moeda(clube.saldo)} className="block text-xl leading-tight text-slate-100 tabular-nums">{moedaCurta(clube.saldo)}</b>
        {children}
      </span>
    </span>
  )
}
