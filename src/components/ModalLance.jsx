import { useState } from 'react'
import { useAcao } from '../hooks/useAcao.js'
import { moeda } from '../lib/formato.js'
import { lerValor } from '../lib/valores.js'
import CampoValor from './CampoValor.jsx'
import FolhaInferior from './FolhaInferior.jsx'

// clube: { id, nome }
export default function ModalLance({ clube, minimo, carteira, aoFechar, aoConcluir }) {
  const { ocupado, executar } = useAcao()
  const [texto, setTexto] = useState(() => String(minimo))
  const valor = lerValor(texto)

  let motivo = null
  if (valor === null) motivo = 'Informe um valor.'
  else if (valor < minimo) motivo = `O lance mínimo é ${moeda(minimo)}.`
  else if (valor > carteira) motivo = 'O lance é maior que o saldo da sua carteira.'

  function enviar(e) {
    e.preventDefault()
    if (motivo) return
    if (!window.confirm(`Dar um lance de ${moeda(valor)} pelo ${clube.nome}?`)) return
    executar('dar_lance_clube', { p_clube: clube.id, p_valor: valor }, 'Lance registrado!', aoConcluir)
  }

  return (
    <FolhaInferior titulo={`Lance: ${clube.nome}`} aoFechar={aoFechar}>
      <form onSubmit={enviar} className="space-y-3">
        <p className="text-sm text-slate-400">
          Sua carteira: <span className="font-semibold text-emerald-400">{moeda(carteira)}</span> · mínimo {moeda(minimo)}
        </p>
        <CampoValor rotulo="Valor do lance" valor={texto} aoMudar={setTexto} />
        <p className="rounded-lg bg-slate-900 p-3 text-xs text-slate-400">
          Se você vencer, o valor pago pelo clube desaparece. O que sobrar da sua carteira vira o caixa do clube.
        </p>
        {!motivo && <p className="text-sm">Caixa do clube se vencer: {moeda(carteira - valor)}</p>}
        {motivo && <p role="alert" className="text-sm text-amber-300">{motivo}</p>}
        <button
          type="submit"
          disabled={ocupado || Boolean(motivo)}
          className="w-full rounded-lg bg-emerald-500 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {ocupado ? 'Aguarde…' : 'Dar lance'}
        </button>
      </form>
    </FolhaInferior>
  )
}
