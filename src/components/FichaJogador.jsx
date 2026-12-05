import { useCallback, useState } from 'react'
import { useAcao } from '../hooks/useAcao.js'
import { imposto } from '../lib/dados.js'
import { data, estaProtegido, moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import Atributos from './Atributos.jsx'
import { Carregando, Erro } from './Estado.jsx'
import FolhaInferior from './FolhaInferior.jsx'

const botao = 'w-full rounded-lg bg-emerald-500 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40'

function Campo({ rotulo, dica, ...props }) {
  return (
    <label className="block text-sm text-slate-300">
      {rotulo}
      <input
        type="number"
        inputMode="decimal"
        required
        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
        {...props}
      />
      {dica && <span className="mt-1 block text-xs text-slate-500">{dica}</span>}
    </label>
  )
}

function Linha({ rotulo, valor, destaque = '' }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-slate-400">{rotulo}</span>
      <span className={`text-right font-medium ${destaque}`}>{valor}</span>
    </div>
  )
}

const cobre = (valor, pct, saldo) => Number(valor) + imposto(valor, pct) <= Number(saldo)

function Custo({ rotulo, valor, pct, saldo }) {
  const taxa = imposto(valor, pct)
  const suficiente = cobre(valor, pct, saldo)
  return (
    <div className="space-y-1 rounded-lg bg-slate-900 p-3">
      <Linha rotulo={rotulo} valor={moeda(valor)} />
      <Linha rotulo={`Imposto (${pct}%)`} valor={moeda(taxa)} />
      <Linha rotulo="Custo total" valor={moeda(Number(valor) + taxa)} />
      <Linha rotulo="Seu saldo" valor={moeda(saldo)} destaque={suficiente ? 'text-emerald-400' : 'text-red-400'} />
      {!suficiente && <p className="text-xs text-red-400">Saldo insuficiente.</p>}
    </div>
  )
}

function ValorDeMercado({ jogador }) {
  return (
    <p className="text-sm text-slate-300">
      Valor de mercado: <span className="font-semibold">{moeda(jogador.valor)}</span>
    </p>
  )
}

// Estado comum de salário e duração
function useContrato(piso) {
  const [salario, setSalario] = useState(String(piso))
  const [dias, setDias] = useState('365')
  return { piso, salario, setSalario, dias, setDias, valores: { p_salario: Number(salario), p_dias: Number(dias) } }
}

function CamposContrato({ contrato }) {
  const { piso, salario, setSalario, dias, setDias } = contrato
  return (
    <>
      <Campo
        rotulo="Salário mensal"
        dica={`Mínimo ${moeda(piso)} · digitado: ${moeda(salario)}`}
        value={salario}
        onChange={(e) => setSalario(e.target.value)}
        min={piso}
        step="any"
      />
      <Campo rotulo="Duração (dias)" dica="De 30 a 1825" value={dias} onChange={(e) => setDias(e.target.value)} min={30} max={1825} step={1} />
    </>
  )
}

function FormContratar({ jogador, piso, meuClube, acao, aoConcluir }) {
  const contrato = useContrato(piso)

  function enviar(e) {
    e.preventDefault()
    acao.executar(
      'fazer_proposta',
      { p_jogador: jogador.id, p_clube_destino: meuClube.id, p_valor: 0, ...contrato.valores },
      `${jogador.nome} contratado!`,
      aoConcluir,
    )
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <CamposContrato contrato={contrato} />
      <button type="submit" disabled={acao.ocupado} className={botao}>
        {acao.ocupado ? 'Aguarde…' : 'Contratar'}
      </button>
    </form>
  )
}

function FormProposta({ jogador, piso, meuClube, pct, acao, aoConcluir }) {
  // Sugestão inicial: 20% acima do valor de mercado
  const [valor, setValor] = useState(jogador.valor == null ? '' : String(Math.round(Number(jogador.valor) * 1.2)))
  const contrato = useContrato(piso)

  function enviar(e) {
    e.preventDefault()
    acao.executar(
      'fazer_proposta',
      { p_jogador: jogador.id, p_clube_destino: meuClube.id, p_valor: Number(valor), ...contrato.valores },
      'Proposta enviada!',
      aoConcluir,
    )
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <ValorDeMercado jogador={jogador} />
      <Campo rotulo="Valor da proposta" dica={moeda(valor)} value={valor} onChange={(e) => setValor(e.target.value)} min={0} step="any" />
      <p className="text-xs text-slate-400">Clubes máquina costumam exigir de 5% a 25% acima do valor de mercado</p>
      <CamposContrato contrato={contrato} />
      <Custo rotulo="Valor" valor={valor} pct={pct} saldo={meuClube.saldo} />
      <button type="submit" disabled={acao.ocupado || !cobre(valor, pct, meuClube.saldo)} className={botao}>
        {acao.ocupado ? 'Aguarde…' : 'Enviar proposta'}
      </button>
    </form>
  )
}

function FormMulta({ jogador, piso, meuClube, pct, acao, aoConcluir }) {
  const contrato = useContrato(piso)
  const protegido = estaProtegido(jogador.protegido_ate)
  const multa = jogador.multa_rescisoria

  function enviar(e) {
    e.preventDefault()
    const total = Number(multa) + imposto(multa, pct)
    if (!window.confirm(`Pagar a multa de ${jogador.nome}? Total com imposto: ${moeda(total)}. A compra é imediata.`)) return
    acao.executar(
      'pagar_multa',
      { p_jogador: jogador.id, p_clube_destino: meuClube.id, ...contrato.valores },
      `Multa paga: ${jogador.nome} é seu!`,
      aoConcluir,
    )
  }

  if (multa == null) return <p className="text-sm text-slate-400">Este contrato não tem multa rescisória.</p>

  return (
    <form onSubmit={enviar} className="space-y-3">
      <Custo rotulo="Multa" valor={multa} pct={pct} saldo={meuClube.saldo} />
      <CamposContrato contrato={contrato} />
      <button type="submit" disabled={acao.ocupado || protegido || !cobre(multa, pct, meuClube.saldo)} className={botao}>
        {acao.ocupado ? 'Aguarde…' : protegido ? `Protegido até ${data(jogador.protegido_ate)}` : 'Pagar multa'}
      </button>
    </form>
  )
}

// 5% do valor de mercado por ano, com 20% de folga, arredondado para cima ao milhar
// (0,05 × 1,2 = 6/100; a conta é feita nesta ordem para não sobrar erro de decimal)
function taxaSugerida(valorDeMercado, dias) {
  const taxa = (Number(valorDeMercado ?? 0) * Math.max(Number(dias), 0) * 6) / 36500
  return Math.ceil(taxa / 1000) * 1000
}

function FormEmprestimo({ jogador, meuClube, pct, maxEmprestimos, emprestados, acao, aoConcluir }) {
  const [dias, setDias] = useState('90')
  // null = o usuário não mexeu, então a taxa acompanha a duração
  const [taxaDigitada, setTaxaDigitada] = useState(null)
  const taxa = taxaDigitada ?? String(taxaSugerida(jogador.valor, dias))
  const [pctSalario, setPctSalario] = useState('100')
  const [comOpcao, setComOpcao] = useState(false)
  const [opcao, setOpcao] = useState(jogador.valor == null ? '' : String(Math.round(Number(jogador.valor) * 1.2)))
  const noLimite = emprestados >= maxEmprestimos

  function enviar(e) {
    e.preventDefault()
    acao.executar(
      'propor_emprestimo',
      {
        p_jogador: jogador.id,
        p_clube_destino: meuClube.id,
        p_taxa: Number(taxa),
        p_dias: Number(dias),
        p_pct_salario: Number(pctSalario),
        p_opcao_compra: comOpcao ? Number(opcao) : null,
      },
      'Pedido de empréstimo enviado!',
      aoConcluir,
    )
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <p className={`text-sm ${noLimite ? 'text-red-400' : 'text-slate-400'}`}>
        Limite de empréstimos: seu clube usa {emprestados} de {maxEmprestimos}.
      </p>
      <ValorDeMercado jogador={jogador} />
      <Campo rotulo="Taxa do empréstimo" dica={moeda(taxa)} value={taxa} onChange={(e) => setTaxaDigitada(e.target.value)} min={0} step="any" />
      <p className="text-xs text-slate-400">Clubes máquina pedem cerca de 5% do valor de mercado por ano de empréstimo</p>
      <Campo
        rotulo="Duração (dias)"
        dica={`De 30 a 365, sem passar do contrato atual (${data(jogador.contrato_fim)})`}
        value={dias}
        onChange={(e) => setDias(e.target.value)}
        min={30}
        max={365}
        step={1}
      />
      <Campo rotulo="% do salário que meu clube paga" value={pctSalario} onChange={(e) => setPctSalario(e.target.value)} min={0} max={100} step="any" />
      <label className="flex items-center gap-2 text-sm text-slate-300">
        <input type="checkbox" checked={comOpcao} onChange={(e) => setComOpcao(e.target.checked)} className="size-5 accent-emerald-500" />
        Incluir opção de compra
      </label>
      {comOpcao && (
        <Campo rotulo="Valor da opção de compra" dica={moeda(opcao)} value={opcao} onChange={(e) => setOpcao(e.target.value)} min={0} step="any" />
      )}
      <Custo rotulo="Taxa" valor={taxa} pct={pct} saldo={meuClube.saldo} />
      <button type="submit" disabled={acao.ocupado || noLimite || !cobre(taxa, pct, meuClube.saldo)} className={botao}>
        {acao.ocupado ? 'Aguarde…' : 'Pedir empréstimo'}
      </button>
    </form>
  )
}

const opcoes = [
  ['proposta', 'Fazer proposta'],
  ['multa', 'Pagar multa'],
  ['emprestimo', 'Pedir empréstimo'],
]

// Busca o piso salarial antes de montar os formulários
function Acoes({ jogador, meuClube, parametros, emprestados, aoConcluir }) {
  const livre = !jogador.clube_id
  const [opcao, setOpcao] = useState('proposta')
  const acao = useAcao()
  const buscarPiso = useCallback(() => supabase.rpc('piso_salarial', { p_jogador: jogador.id }), [jogador.id])
  const { dados: piso, erro, carregando, recarregar } = useConsulta(buscarPiso)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const comum = { jogador, meuClube, acao, aoConcluir, piso: Number(piso), pct: parametros.taxa_transferencia_pct }

  if (livre) return <FormContratar {...comum} />

  return (
    <div>
      <div className="mb-3 grid grid-cols-3 gap-1">
        {opcoes.map(([chave, rotulo]) => (
          <button
            key={chave}
            type="button"
            disabled={acao.ocupado}
            onClick={() => setOpcao(chave)}
            aria-pressed={opcao === chave}
            className={`rounded-lg border px-1 py-2 text-xs font-medium ${
              opcao === chave ? 'border-emerald-400 text-emerald-400' : 'border-slate-700 text-slate-400'
            }`}
          >
            {rotulo}
          </button>
        ))}
      </div>
      {opcao === 'proposta' && <FormProposta {...comum} />}
      {opcao === 'multa' && <FormMulta {...comum} />}
      {opcao === 'emprestimo' && <FormEmprestimo {...comum} maxEmprestimos={parametros.max_emprestimos} emprestados={emprestados} />}
    </div>
  )
}

export default function FichaJogador({ jogador, clube, meuClube, mercadoAberto, parametros, emprestados, aoFechar, aoConcluir }) {
  const protegido = estaProtegido(jogador.protegido_ate)
  let acoes = null

  if (jogador.contrato_tipo === 'emprestimo' && jogador.clube_id !== meuClube?.id) {
    acoes = <p className="text-center text-sm text-amber-300">Emprestado: indisponível</p>
  } else if (meuClube && jogador.clube_id !== meuClube.id) {
    acoes = mercadoAberto ? (
      <Acoes {...{ jogador, meuClube, parametros, emprestados, aoConcluir }} />
    ) : (
      <p className="text-center text-sm text-amber-300">Mercado fechado para a sua liga.</p>
    )
  }

  return (
    <FolhaInferior titulo={jogador.nome} aoFechar={aoFechar}>
      <div className="flex items-center gap-3">
        <span className="flex size-14 items-center justify-center rounded-xl bg-slate-900 text-2xl font-bold text-emerald-400">
          {jogador.nota ?? '—'}
        </span>
        <div className="text-sm text-slate-400">
          <p className="font-semibold text-slate-200">{jogador.posicao}</p>
          <p>
            {clube?.nome ?? 'Agente livre'}
            {jogador.idade != null && ` · ${jogador.idade} anos`}
          </p>
        </div>
      </div>

      <Atributos jogador={jogador} />

      <div className="space-y-1">
        <Linha rotulo="Valor de mercado" valor={moeda(jogador.valor)} />
        {jogador.clube_id && (
          <>
            <Linha rotulo="Salário mensal" valor={moeda(jogador.salario_mensal)} />
            <Linha rotulo="Multa rescisória" valor={moeda(jogador.multa_rescisoria)} />
            <Linha rotulo="Contrato até" valor={data(jogador.contrato_fim)} />
            {protegido && <Linha rotulo="Protegido até" valor={data(jogador.protegido_ate)} />}
          </>
        )}
      </div>

      {acoes && <div className="border-t border-slate-800 pt-4">{acoes}</div>}
    </FolhaInferior>
  )
}
