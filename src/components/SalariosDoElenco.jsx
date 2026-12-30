import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { data, moeda, moedaCurta } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraJogador } from './Bandeira.jsx'
import Dobra from './Dobra.jsx'
import PosBadge from './PosBadge.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

const PRIMEIROS = 5
const CUSTO = (j) => (j.emprestado === 'veio' ? 'veio emprestado' : j.custo == null ? 'já era do clube' : Number(j.custo) > 0 ? `custou ${moedaCurta(j.custo)}` : 'chegou de graça')

// Quanto cada jogador pesa na folha, do mais caro para o mais barato (RPC salarios_clube). Se falhar, a parte some
export function SalariosDoElenco({ clubeId }) {
  const [todos, setTodos] = useState(false)
  const buscar = useCallback(() => supabase.rpc('salarios_clube', { p_clube: clubeId }), [clubeId])
  const { dados } = useConsulta(buscar)
  if (!dados?.length) return null
  const folha = dados.reduce((s, j) => s + Number(j.salario), 0)
  const lista = todos ? dados : dados.slice(0, PRIMEIROS)
  return (
    <>
      <SectionTitle>Jogador por jogador</SectionTitle>
      <p className="mb-2 text-sm text-slate-300">
        Folha de hoje: <b>{moeda(folha)}/mês</b>, com {dados.length} jogadores.
      </p>
      <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
        {lista.map((j) => {
          const pct = folha > 0 ? (Number(j.salario) / folha) * 100 : 0
          return (
            <li key={j.id} className="p-3 text-sm">
              <div className="flex items-center gap-1.5">
                <BandeiraJogador id={j.id} />
                <Link to={`/jogadores?jogador=${j.id}`} className="min-w-0 truncate font-medium">{j.nome}</Link>
                <PosBadge pos={j.posicao} />
                <b>{j.nota}</b>
                <span className="ml-auto shrink-0 pl-2 font-semibold tabular-nums">{moeda(j.salario)}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-400">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800"><span className="block h-full rounded-full bg-emerald-500" style={{ width: `${Math.max(pct, 1)}%` }} /></span>
                <span className="shrink-0 tabular-nums">{pct.toFixed(1).replace('.', ',')}% da folha</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {j.emprestado === 'foi' && 'Emprestado a outro clube; esta é a sua parte. '}
                {CUSTO(j)} · vale {moedaCurta(j.valor)} · até {data(j.fim)}
                {Number(j.pago) > 0 && ` · já recebeu ${moedaCurta(j.pago)}`}
              </p>
            </li>
          )
        })}
      </ul>
      {dados.length > PRIMEIROS && (
        <button type="button" onClick={() => setTodos((v) => !v)} className="mt-2 min-h-11 w-full rounded-lg border border-slate-700 text-sm font-medium">
          {todos ? 'Mostrar só os mais caros' : `Ver os ${dados.length}`}
        </button>
      )}
      <p className="mt-1 text-xs text-slate-500">“Já recebeu” conta a partir de abril de 2027, quando o jogo passou a guardar o salário de cada um.</p>
    </>
  )
}

// Dentro do mês escolhido: quem recebeu quanto. Meses de antes do registro não têm lista
export function SalariosDoMes({ clubeId, mes }) {
  const buscar = useCallback(() => supabase.rpc('salarios_clube', { p_clube: clubeId, p_mes: mes }), [clubeId, mes])
  const { dados } = useConsulta(buscar)
  if (!dados?.length) return null
  return (
    <Dobra titulo={`Salários do mês, por jogador (${dados.length})`} className="mt-2">
      <ul className="divide-y divide-slate-800">
        {dados.map((j) => (
          <li key={j.id} className="flex items-center gap-1.5 px-3 py-2 text-sm">
            <BandeiraJogador id={j.id} />
            <span className="min-w-0 truncate">{j.nome}</span>
            <PosBadge pos={j.posicao} />
            <span className="ml-auto shrink-0 pl-2 tabular-nums">{moeda(j.salario)}</span>
          </li>
        ))}
      </ul>
    </Dobra>
  )
}
