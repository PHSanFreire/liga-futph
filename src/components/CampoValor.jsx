import { moeda } from '../lib/formato.js'
import { lerValor } from '../lib/valores.js'

// Campo de dinheiro que entende 500M, 1B ou 250000000 e mostra o valor por extenso
export default function CampoValor({ rotulo, valor, aoMudar, dica }) {
  const lido = lerValor(valor)
  return (
    <label className="block text-sm text-slate-300">
      {rotulo}
      <input
        type="text"
        autoComplete="off"
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        placeholder="Ex.: 500M, 1B ou 250000000"
        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
      />
      <span className={`mt-1 block text-xs ${valor && lido === null ? 'text-amber-300' : 'text-slate-500'}`}>
        {valor && lido === null ? 'Não entendi esse valor.' : lido === null ? dica : `= ${moeda(lido)}`}
      </span>
    </label>
  )
}
