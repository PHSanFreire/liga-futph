import { useState } from 'react'
import { useAcao } from '../../hooks/useAcao.js'
import { confirmar } from '../../lib/confirmar.js'
import { exigir } from '../../lib/dados.js'
import { data, moeda } from '../../lib/formato.js'
import { supabase } from '../../lib/supabase.js'
import SectionTitle from '../../components/ui/SectionTitle.jsx'
import { botaoPrincipal, Secao } from './comum.jsx'

const buscar = async () => ({ data: exigir(await supabase.rpc('admin_fair_play')) })

const modos = [
  [0, 'Desligado', 'Ninguém vê nada e não há limite.'],
  [1, 'Só avisa', 'Mostra a barrinha e o aviso na proposta. Sem punição.'],
  [2, 'Valendo', 'Confere quando a janela abre: multa e, se repetir, a janela inteira sem contratar. Vale também para a máquina.'],
]
const limites = [100, 150, 200, 250, 300]

function Painel({ dados, recarregar }) {
  const { ocupado, executar } = useAcao()
  const [modo, setModo] = useState(Number(dados.modo))
  const [limite, setLimite] = useState(Number(dados.limite_pct))
  const igual = modo === Number(dados.modo) && limite === Number(dados.limite_pct)
  const opcoes = [...new Set([...limites, Number(dados.limite_pct)])].sort((a, b) => a - b)
  const acima = (c) => Number(c.folha) > (Number(c.receita) * limite) / 100

  async function salvar() {
    if (modo === 2 && Number(dados.modo) !== 2 && !(await confirmar(`Ligar o fair play valendo, com limite de ${limite}%? Todos os donos passam a ver a regra. A primeira conferência é em ${data(dados.proxima)}.`))) return
    if (modo === 0 && Number(dados.modo) === 2 && !(await confirmar('Desligar o fair play? Os impedimentos e a contagem de quem já foi multado são apagados. As multas pagas não voltam.'))) return
    executar('admin_fair_play_definir', { p_modo: modo, p_limite: limite }, modo === 0 ? 'Fair play desligado.' : modo === 1 ? 'Fair play só avisando.' : 'Fair play valendo!', recarregar)
  }

  return (
    <div className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">A regra está</legend>
        {modos.map(([valor, rotulo, texto]) => (
          <label key={valor} className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border bg-slate-900 p-3 ${modo === valor ? 'border-emerald-400' : 'border-slate-800'}`}>
            <input type="radio" name="modo" checked={modo === valor} onChange={() => setModo(valor)} className="mt-0.5 size-5 shrink-0 accent-emerald-500" />
            <span className="text-sm">
              <b>{rotulo}</b>
              <span className="block text-xs text-slate-400">{texto}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Limite: folha em % da receita</legend>
        <div className="grid grid-cols-5 gap-1.5">
          {opcoes.map((n) => (
            <button key={n} type="button" aria-pressed={limite === n} onClick={() => setLimite(n)} className={`min-h-11 rounded-lg border text-sm font-semibold tabular-nums ${limite === n ? 'border-emerald-400 text-emerald-400' : 'border-slate-700 text-slate-300'}`}>
              {n}%
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-slate-500">Quanto maior, mais craque caro cabe no elenco de cada um.</p>
      </fieldset>

      <button type="button" disabled={ocupado || igual} onClick={salvar} className={botaoPrincipal}>
        {ocupado ? 'Aguarde…' : 'Salvar'}
      </button>

      <div>
        <SectionTitle className="mb-2">Como estão hoje</SectionTitle>
        <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
          {dados.donos.map((c) => (
            <li key={c.clube_id} className="flex items-center justify-between gap-3 p-3 text-sm">
              <span className="min-w-0">
                <span className="block truncate font-medium">{c.nome} <span className="font-normal text-slate-500">({c.dono})</span></span>
                <span className="block text-xs text-slate-400">Folha {moeda(c.folha)} · receita {moeda(c.receita)}</span>
                {c.impedido_ate && <span className="block text-xs text-red-400">Sem contratar até {data(c.impedido_ate)}</span>}
              </span>
              <b className={`shrink-0 tabular-nums ${acima(c) ? 'text-red-400' : 'text-success-400'}`}>{Math.round((c.folha / c.receita) * 100)}%</b>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-slate-500">
          Máquina: {dados.maquina_acima} de {dados.maquina_total} clubes acima de {Number(dados.limite_pct)}%. Em vermelho, quem passa do limite escolhido.
        </p>
      </div>
    </div>
  )
}

export default function FairPlay() {
  return <Secao consulta={buscar}>{(dados, recarregar) => <Painel key={`${dados.modo}-${dados.limite_pct}`} dados={dados} recarregar={recarregar} />}</Secao>
}
