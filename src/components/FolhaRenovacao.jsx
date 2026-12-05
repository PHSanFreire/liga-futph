import { useCallback, useState } from 'react'
import { useLiga } from '../contexts/liga.js'
import { useAcao } from '../hooks/useAcao.js'
import {
  AVISO_SALARIO,
  data,
  DIAS_POR_MES,
  diasEntre,
  formatarPrazoComReal,
  mesesDeDias,
  moeda,
  somarDias,
  textoContrato,
} from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro } from './Estado.jsx'
import FolhaInferior from './FolhaInferior.jsx'

const campo = 'mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400'

// Limites da renovação, em meses da liga contados a partir de hoje
const MINIMO = 6
const MAXIMO = 60
const PADRAO = 24

// restante: dias que faltam para o fim do contrato atual
const sugerirMeses = (restante) => Math.min(Math.max(PADRAO, mesesDeDias(restante) + MINIMO), MAXIMO)

// Devolve o motivo (uma linha) pelo qual a duração não serve, ou null se servir
function motivoInvalido(meses, restante) {
  const n = Number(meses)
  if (meses === '' || !Number.isInteger(n)) return 'Informe a duração em meses inteiros.'
  if (n < MINIMO) return `O mínimo é de ${MINIMO} meses.`
  if (n > MAXIMO) return `O máximo é de ${MAXIMO} meses.`
  if (n * DIAS_POR_MES <= restante) {
    return `A renovação precisa passar do fim atual: use ${Math.floor(restante / DIAS_POR_MES) + 1} meses ou mais.`
  }
  return null
}

function Formulario({ jogador, piso, hoje, aoConcluir }) {
  const { ocupado, executar } = useAcao()
  const restante = diasEntre(hoje, jogador.contrato_fim)
  const noTeto = restante >= MAXIMO * DIAS_POR_MES
  const [salario, setSalario] = useState(String(Math.max(Number(jogador.salario_mensal), piso)))
  const [meses, setMeses] = useState(() => String(sugerirMeses(restante)))
  const dias = Number(meses) * DIAS_POR_MES // o banco trabalha em dias
  const motivo = noTeto ? 'Contrato já está no prazo máximo' : motivoInvalido(meses, restante)

  function enviar(e) {
    e.preventDefault()
    if (motivo) return
    executar(
      'renovar_contrato',
      { p_jogador: jogador.id, p_salario: Number(salario), p_dias: dias },
      `Contrato de ${jogador.nome} renovado!`,
      aoConcluir,
    )
  }

  return (
    // noValidate: o motivo é explicado na própria tela, não no balão do navegador
    <form onSubmit={enviar} noValidate className="space-y-3">
      <p className="text-sm text-slate-400">
        {AVISO_SALARIO}. Atual: {moeda(jogador.salario_mensal)}/mês
      </p>
      <label className="block text-sm text-slate-300">
        Novo salário /mês
        <input type="number" inputMode="decimal" min={piso} step="any" value={salario} onChange={(e) => setSalario(e.target.value)} className={campo} />
        <span className="mt-1 block text-xs text-slate-500">
          Mínimo {moeda(piso)} · digitado: {moeda(salario)}
        </span>
      </label>
      {Number(salario) < piso && <p className="text-sm text-amber-300">O salário está abaixo do mínimo.</p>}

      <label className="block text-sm text-slate-300">
        Duração (meses, a partir de hoje)
        <input type="number" inputMode="numeric" min={MINIMO} max={MAXIMO} step={1} disabled={noTeto} value={meses} onChange={(e) => setMeses(e.target.value)} className={`${campo} disabled:opacity-40`} />
        {!motivo && (
          <span className="mt-1 block text-xs text-slate-500">
            = {formatarPrazoComReal(dias)} · novo fim: {data(somarDias(hoje, dias))}
          </span>
        )}
      </label>
      <p className="text-xs text-slate-400">
        O contrato atual {textoContrato(jogador.contrato_fim, hoje)}. A renovação precisa terminar depois disso e em no
        máximo {MAXIMO} meses.
      </p>
      {motivo && <p role="alert" className="text-sm text-amber-300">{motivo}</p>}
      <p className="text-xs text-slate-500">A renovação também recalcula a multa rescisória.</p>

      <button
        type="submit"
        disabled={ocupado || Boolean(motivo) || Number(salario) < piso}
        className="w-full rounded-lg bg-emerald-500 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {ocupado ? 'Aguarde…' : 'Renovar contrato'}
      </button>
    </form>
  )
}

export default function FolhaRenovacao({ jogador, aoFechar, aoConcluir }) {
  const { hoje, falhou } = useLiga()
  const buscarPiso = useCallback(() => supabase.rpc('piso_salarial', { p_jogador: jogador.id }), [jogador.id])
  const { dados: piso, erro, carregando, recarregar } = useConsulta(buscarPiso)

  let conteudo
  if (carregando) conteudo = <Carregando />
  else if (erro) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (!hoje) {
    // A sugestão depende da data da liga
    conteudo = falhou ? (
      <Erro erro={{ message: 'Data da liga indisponível. Tente novamente em alguns minutos.' }} />
    ) : (
      <Carregando />
    )
  } else conteudo = <Formulario jogador={jogador} piso={Number(piso)} hoje={hoje} aoConcluir={aoConcluir} />

  return (
    <FolhaInferior titulo={`Renovar: ${jogador.nome}`} aoFechar={aoFechar}>
      {conteudo}
    </FolhaInferior>
  )
}
