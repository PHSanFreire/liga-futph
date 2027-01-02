import { moedaCurta, nomeMes } from '../lib/formato.js'
import SectionTitle from './ui/SectionTitle.jsx'

// O que se repete todo mês. O resto (compra, venda, obra, leilão, empréstimo) muda muito de um mês para o outro e fica à parte
const DO_DIA_A_DIA = new Set(['bilheteria', 'direitos_tv', 'patrocinio', 'premio', 'salario', 'staff', 'manutencao', 'imposto_luxo', 'imposto_caixa', 'fundo_solidariedade'])
const MESES = 6

const cor = (v) => (v > 0 ? 'text-success-400' : v < 0 ? 'text-red-400' : 'text-slate-400')
const Celula = ({ valor }) => (
  <td className={`py-2.5 pl-2 text-right font-semibold whitespace-nowrap tabular-nums ${cor(valor)}`}>
    {valor > 0 && '+'}
    {moedaCurta(valor)}
  </td>
)

// porMes: [{ mes: 'AAAA-MM', tipo, total }]; hoje: data da liga, para marcar o mês que ainda não acabou
export default function ComparaMeses({ porMes, hoje }) {
  const meses = [...new Set(porMes.map((l) => l.mes))].sort().reverse().slice(0, MESES)
  if (meses.length < 2) return null
  const linhas = meses.map((mes) => {
    const doMes = porMes.filter((l) => l.mes === mes)
    const somar = (filtro) => doMes.reduce((s, l) => (filtro(l.tipo) ? s + Number(l.total) : s), 0)
    return { mes, dia: somar((t) => DO_DIA_A_DIA.has(t)), resto: somar((t) => !DO_DIA_A_DIA.has(t)) }
  })
  return (
    <>
      <SectionTitle>Mês a mês</SectionTitle>
      <div className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-1">
        <table className="w-full text-xs">
          <thead className="text-slate-400">
            <tr>
              <th scope="col" className="py-2 text-left font-medium">Mês</th>
              <th scope="col" className="py-2 pl-2 text-right font-medium">Dia a dia</th>
              <th scope="col" className="py-2 pl-2 text-right font-medium">Negócios</th>
              <th scope="col" className="py-2 pl-2 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {linhas.map((l) => (
              <tr key={l.mes}>
                <th scope="row" className="py-2.5 text-left font-medium">
                  {nomeMes(l.mes).replace(' de ', ' ')}
                  {hoje?.slice(0, 7) === l.mes && <span className="block font-normal text-slate-500">até agora</span>}
                </th>
                <Celula valor={l.dia} />
                <Celula valor={l.resto} />
                <Celula valor={l.dia + l.resto} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-slate-500">Dia a dia: bilheteria, TV, patrocínio e prêmios, menos salários e comissão. Negócios: compras, vendas, impostos, empréstimos, obras e o resto.</p>
    </>
  )
}
