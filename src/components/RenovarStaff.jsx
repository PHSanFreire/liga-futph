import { useState } from 'react'
import { useAcao } from '../hooks/useAcao.js'
import { moeda, opcoesTemporada, temporadaInicial } from '../lib/formato.js'
import FolhaInferior from './FolhaInferior.jsx'
import SeletorTemporadas from './SeletorTemporadas.jsx'

// Renova o contrato de alguém da comissão: o salário vai para o valor da qualidade de hoje
export default function RenovarStaff({ pessoa, hoje, aoFechar, aoConcluir }) {
  const { ocupado, executar } = useAcao()
  const [temporadas, setTemporadas] = useState(() => temporadaInicial(hoje, pessoa.contrato_fim) ?? '')
  const noTeto = opcoesTemporada(hoje).every((o) => o.fim <= pessoa.contrato_fim)
  return (
    <FolhaInferior titulo={`Renovar: ${pessoa.nome}`} aoFechar={aoFechar}>
      <p className="text-sm text-slate-400">
        O salário passa de {moeda(pessoa.salario)} para <b className="text-slate-100">{moeda(pessoa.salario_renovacao)}/mês</b>, conforme a qualidade de hoje.
      </p>
      <SeletorTemporadas valor={temporadas} aoMudar={setTemporadas} apos={pessoa.contrato_fim} />
      {noTeto && <p className="text-sm text-amber-300">O contrato já está no prazo máximo.</p>}
      <button
        type="button"
        disabled={ocupado || noTeto || !temporadas}
        onClick={() => executar('renovar_staff', { p_staff: pessoa.id, p_temporadas: Number(temporadas) }, `Contrato de ${pessoa.nome} renovado!`, aoConcluir)}
        className="min-h-12 w-full rounded-lg bg-emerald-500 font-semibold text-slate-950 disabled:opacity-40"
      >
        {ocupado ? 'Aguarde…' : 'Renovar contrato'}
      </button>
    </FolhaInferior>
  )
}
