import { useState } from 'react'
import { useAcao } from '../hooks/useAcao.js'
import { compraInicial, compraPronta, parametrosDaCompra } from '../lib/compraNoFim.js'
import { formatarPrazo, moeda } from '../lib/formato.js'
import { lerValor } from '../lib/valores.js'
import CompraNoFim from './CompraNoFim.jsx'

// Mesma régua que o banco usa para sortear os pedidos (_pedir_emprestado)
function expectativa(fracao) {
  if (fracao <= 0.7) return ['Deve sair rápido', 'text-success-400']
  if (fracao <= 1) return ['Boa chance de pedidos', 'text-success-400']
  if (fracao <= 1.3) return ['Pode demorar', 'text-amber-300']
  if (fracao <= 1.7) return ['Difícil aparecer pedido', 'text-amber-300']
  return ['Caro demais: ninguém vai pedir', 'text-red-400']
}

// d: resposta de opcoes_do_jogador
export default function OferecerEmprestado({ d, aoConcluir }) {
  const { ocupado, executar } = useAcao()
  const e = d.emprestimo
  const justa = Number(e.justa)
  const oferecido = e.taxa != null
  const [texto, setTexto] = useState(String(Number(e.taxa ?? justa)))
  const [pct, setPct] = useState(Number(e.pct ?? 50))
  const [compra, setCompra] = useState(() => compraInicial(e.opcao, e.obrigatoria, d.valor))
  const taxa = lerValor(texto) ?? (texto.trim() === '0' ? 0 : null)
  const total = (t, p) => t + (p / 100) * Number(d.salario) * (e.dias / 30)
  const [aviso, cor] = taxa == null ? [] : expectativa(total(taxa, pct) / Math.max(total(justa, 50), 1))

  function enviar(evento) {
    evento.preventDefault()
    if (taxa != null && compraPronta(compra)) executar('oferecer_emprestimo', { p_jogador: d.id, p_taxa: taxa, p_pct: pct, ...parametrosDaCompra(compra) }, oferecido ? 'Condições atualizadas.' : `${d.nome} está disponível para empréstimo!`, aoConcluir)
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <p className="text-sm text-slate-400">
        Você marca o mínimo e os clubes interessados pedem. Nada acontece sem você aceitar. O empréstimo dura {formatarPrazo(e.dias)}.
        {e.pedidos > 0 && <b className="text-amber-300"> Já há {e.pedidos} {e.pedidos === 1 ? 'pedido' : 'pedidos'} por ele.</b>}
      </p>
      <label className="block text-sm text-slate-300">
        Taxa mínima pelo período
        <input
          type="text"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          placeholder="Ex.: 300 mil"
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
        />
        <span className="text-xs text-slate-500">Taxa de referência: {moeda(justa)}</span>
      </label>
      <div>
        <p className="text-sm text-slate-300">Mínimo do salário que eles pagam ({moeda(d.salario)}/mês)</p>
        <div className="mt-1 grid grid-cols-4 gap-2">
          {[0, 30, 50, 100].map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={p === pct}
              onClick={() => setPct(p)}
              className={`min-h-10 rounded-lg border text-sm font-medium ${p === pct ? 'border-emerald-400 bg-emerald-950 text-emerald-400' : 'border-slate-700'}`}
            >
              {p}%
            </button>
          ))}
        </div>
      </div>
      <p aria-live="polite" className="text-sm">
        {taxa == null ? <span className="text-red-400">Valor não reconhecido</span> : <><b>{moeda(taxa)}</b> <span className={cor}>· {aviso}</span></>}
      </p>
      <CompraNoFim compra={compra} mercado={d.valor} aoMudar={setCompra} />
      {compra.modo === 'obrigacao' && lerValor(compra.texto) > Number(d.valor) * 1.3 && <p className="text-xs text-amber-300">Compra cara: poucos clubes da máquina, ou nenhum, vão aceitar essa obrigação.</p>}
      {!d.mercado_aberto && <p className="text-xs text-amber-300">O mercado está fechado: os pedidos começam quando ele abrir.</p>}
      <div className={`grid gap-2 ${oferecido ? 'grid-cols-2' : ''}`}>
        {oferecido && (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => executar('tirar_do_emprestimo', { p_jogador: d.id }, `${d.nome} não está mais disponível para empréstimo.`, aoConcluir)}
            className="min-h-12 rounded-lg border border-slate-700 text-sm font-semibold disabled:opacity-50"
          >
            Tirar da lista
          </button>
        )}
        <button type="submit" disabled={ocupado || taxa == null || !compraPronta(compra)} className="min-h-12 rounded-lg bg-emerald-500 font-semibold text-slate-950 disabled:opacity-40">
          {ocupado ? 'Aguarde…' : oferecido ? 'Mudar condições' : 'Oferecer emprestado'}
        </button>
      </div>
    </form>
  )
}
