import { Link } from 'react-router-dom'
import { moeda, textoContrato } from '../lib/formato.js'
import { cargos, regioesDoScout } from '../lib/staff.js'
import Bandeira from './Bandeira.jsx'
import NotaBadge from './ui/NotaBadge.jsx'

const botao = 'flex min-h-11 flex-1 items-center justify-center rounded-lg border border-slate-700 px-3 text-sm font-semibold disabled:opacity-50'

// Rede de olheiros do clube, até 5 (staff_clube.olheiros), dentro de Departamentos. x: efeito somado de todos
export default function Olheiros({ lista, maximo, x, hoje, podeGerir, ocupado, aoRenovar, aoDemitir }) {
  const n = Number(x)
  return (
    <div className="p-3">
      <p className="text-xs font-semibold text-slate-300">Olheiros ({lista.length} de {maximo})</p>
      <p className={`text-xs ${n > 0.1 ? 'text-success-400' : n < -0.1 ? 'text-red-400' : 'text-slate-400'}`}>{cargos.olheiro.efeito(n)}</p>
      {lista.length === 0 && <p className="mt-1 text-sm text-amber-300">Cargo vago</p>}
      <ul className="mt-2 divide-y divide-slate-800">
        {lista.map((p) => (
          <li key={p.id} className="py-2.5">
            <div className="flex items-center gap-3">
              <NotaBadge nota={p.qualidade} />
              <div className="min-w-0 flex-1 text-xs text-slate-400">
                <p className="flex items-center gap-1.5 text-sm font-medium text-slate-100">
                  <Bandeira codigo={p.cod} />
                  <span className="min-w-0 truncate">{p.nome}</span>
                </p>
                <p>Procura em: {regioesDoScout[p.regiao] ?? '—'}</p>
                <p className="flex flex-wrap gap-x-3">
                  <span>{moeda(p.salario)}/mês</span>
                  <span>Contrato {textoContrato(p.contrato_fim, hoje)}</span>
                </p>
              </div>
            </div>
            {podeGerir && (
              <div className="mt-2 flex gap-2">
                <button type="button" disabled={ocupado || !hoje} onClick={() => aoRenovar(p)} className={botao}>Renovar</button>
                <button type="button" disabled={ocupado} onClick={() => aoDemitir(p)} className={`${botao} text-red-400`}>Demitir</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {podeGerir && (
        <>
          <Link to="/mercado?aba=treinadores&cargo=olheiro" className={`${botao} mt-1 text-emerald-400`}>{lista.length < maximo ? 'Contratar mais um' : 'Trocar'}</Link>
          <p className="mt-2 text-xs text-slate-500">{cargos.olheiro.resumo} Cada um a mais custa mais caro e soma menos que o anterior.</p>
        </>
      )}
    </div>
  )
}
