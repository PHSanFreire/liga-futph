import { moeda } from '../lib/formato.js'
import { lerValor } from '../lib/valores.js'

const MODOS = [
  ['sem', 'Sem compra'],
  ['opcao', 'Opção'],
  ['obrigacao', 'Obrigação'],
]

const TEXTOS = {
  sem: 'No fim do prazo ele volta para o clube dele.',
  opcao: 'Quem pega emprestado decide se compra, por este valor, até o fim do prazo.',
  obrigacao: 'No fim do prazo a compra acontece sozinha. Se faltar dinheiro, ele volta e o clube que pegou paga multa de 20% deste valor.',
}

// O que acontece no fim do empréstimo. compra: { modo: 'sem' | 'opcao' | 'obrigacao', texto }
export default function CompraNoFim({ compra, mercado, aoMudar }) {
  const valor = lerValor(compra.texto)
  return (
    <fieldset>
      <legend className="text-sm text-slate-300">Compra no fim do empréstimo</legend>
      <div className="mt-1 grid grid-cols-3 gap-2">
        {MODOS.map(([modo, rotulo]) => (
          <button
            key={modo}
            type="button"
            aria-pressed={compra.modo === modo}
            onClick={() => aoMudar({ ...compra, modo })}
            className={`min-h-11 rounded-lg border px-1 text-sm font-medium ${compra.modo === modo ? 'border-emerald-400 bg-emerald-950 text-emerald-400' : 'border-slate-700'}`}
          >
            {rotulo}
          </button>
        ))}
      </div>
      {compra.modo !== 'sem' && (
        <label className="mt-2 block text-sm text-slate-300">
          Valor da compra
          <input
            type="text"
            value={compra.texto}
            onChange={(e) => aoMudar({ ...compra, texto: e.target.value })}
            placeholder="Ex.: 8M"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
          />
          <span className={`text-xs ${valor ? 'text-slate-500' : 'text-red-400'}`}>
            {valor ? moeda(valor) : 'Valor não reconhecido'} · valor de mercado: {moeda(mercado)}
          </span>
        </label>
      )}
      <p className={`mt-1.5 text-xs ${compra.modo === 'obrigacao' ? 'text-amber-300' : 'text-slate-400'}`}>{TEXTOS[compra.modo]}</p>
    </fieldset>
  )
}
