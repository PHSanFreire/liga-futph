import { BandeiraJogador } from './Bandeira.jsx'
import { useCallback, useState } from 'react'
import { useLiga } from '../contexts/liga.js'
import { useFairPlay } from '../hooks/useFairPlay.js'
import { useJanela } from '../hooks/useJanela.js'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { compraInicial, compraPronta, parametrosDaCompra, textoDaCompra } from '../lib/compraNoFim.js'
import { imposto, impostoCompra } from '../lib/dados.js'
import { AVISO_SALARIO, data, DIAS_POR_MES, estaProtegido, TEMPORADAS_PADRAO, formatarPrazo, moeda, textoContrato, textoProtecao, textoRetorno } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import AvisoAposentadoria from './AvisoAposentadoria.jsx'
import AvisoFora from './AvisoFora.jsx'
import Atributos from './Atributos.jsx'
import CompraNoFim from './CompraNoFim.jsx'
import BarraEnviar from './BarraEnviar.jsx'
import CarreiraJogador from './CarreiraJogador.jsx'
import { Carregando, Erro } from './Estado.jsx'
import { AvisoFairPlay } from './FairPlay.jsx'
import FolhaInferior from './FolhaInferior.jsx'
import NegociacaoLivre from './NegociacaoLivre.jsx'
import SeletorTemporadas from './SeletorTemporadas.jsx'
import PosBadge from './PosBadge.jsx'
import ScoutJogador from './ScoutJogador.jsx'
import VontadeJogador from './VontadeJogador.jsx'
import Idade from './Idade.jsx'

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

// pct: percentual fixo (taxa de empréstimo); sem ele, vale o imposto de compra por faixa
const taxar = (valor, pct) => (pct == null ? impostoCompra(valor) : imposto(valor, pct))
const cobre = (valor, pct, saldo) => Number(valor) + taxar(valor, pct) <= Number(saldo)
const barra = (valor, pct, saldo) => ({ rotulo: 'Total com imposto', total: Number(valor) + taxar(valor, pct), aviso: cobre(valor, pct, saldo) ? null : 'Saldo insuficiente' })

function Custo({ rotulo, valor, pct, saldo, rotuloSaldo = 'Seu saldo' }) {
  const taxa = taxar(valor, pct)
  const suficiente = cobre(valor, pct, saldo)
  return (
    <div className="space-y-1 rounded-lg bg-slate-900 p-3">
      <Linha rotulo={rotulo} valor={moeda(valor)} />
      <Linha rotulo={pct == null ? 'Imposto' : `Imposto (${pct}%)`} valor={moeda(taxa)} />
      {pct == null && Number(valor) > 10e6 && <p className="text-xs text-slate-400">5% até 10 mi, 10% na parte de 10 a 30 mi e 15% acima disso.</p>}
      <Linha rotulo="Custo total" valor={moeda(Number(valor) + taxa)} />
      <Linha rotulo={rotuloSaldo} valor={moeda(saldo)} destaque={suficiente ? 'text-success-400' : 'text-red-400'} />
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
// sugerido: salário que o jogador aceita, quando conhecido
function useContrato(piso, sugerido) {
  const { hoje } = useLiga()
  const [salario, setSalario] = useState(String(Math.max(piso, Number(sugerido ?? 0))))
  const [temporadas, setTemporadas] = useState(TEMPORADAS_PADRAO)
  const valores = { p_salario: Number(salario), p_temporadas: Number(temporadas) }
  return { piso, salario, setSalario, temporadas, setTemporadas, valores, pronto: Boolean(hoje) }
}

function CamposContrato({ contrato, contaDe, rotuloSalario = 'Salário oferecido /mês' }) {
  const { piso, salario, setSalario, temporadas, setTemporadas } = contrato
  return (
    <>
      <Campo
        rotulo={rotuloSalario}
        dica={`Mínimo ${moeda(piso)} · digitado: ${moeda(salario)}`}
        value={salario}
        onChange={(e) => setSalario(e.target.value)}
        min={piso}
        step="any"
      />
      <SeletorTemporadas valor={temporadas} aoMudar={setTemporadas} contaDe={contaDe} />
    </>
  )
}

// Clube rival vende mais caro (RPC fator_rival: 1 = não é rival). Se a consulta falhar, só não mostra o aviso
function AvisoRival({ fator }) {
  if (fator <= 1) return null
  return (
    <p className="rounded-lg border border-amber-800 bg-amber-950/50 px-3 py-2 text-xs text-amber-300">
      Clube rival: a máquina pede cerca de {Math.round((fator - 1) * 100)}% a mais do que pediria a outro clube.
    </p>
  )
}

// O que o jogador acha de vir, com o salário que ele aceita
function Vontade({ vontade }) {
  if (!vontade) return null
  return (
    <div className="rounded-lg bg-slate-900 px-3 pt-1 pb-3">
      <VontadeJogador vontade={vontade}>
        {vontade.decisao !== 'recusa' && (
          <p>
            Salário que ele aceita: <b className="text-slate-200">{moeda(vontade.salario_min)}/mês</b>
          </p>
        )}
      </VontadeJogador>
    </div>
  )
}

function FormProposta({ jogador, fator, piso, vontade, meuClube, acao, aoConcluir, contaDe, livre }) {
  // Sugestão inicial: 20% acima do valor de mercado (mais caro se for rival)
  const [valor, setValor] = useState(jogador.valor == null ? '' : String(Math.round(Number(jogador.valor) * 1.2 * fator)))
  const contrato = useContrato(piso, vontade?.salario_min)
  const { fp, impede } = useFairPlay(contrato.salario, true)
  // Conta as vendas e compras já fechadas para o mesmo dia ou antes
  const podeGastar = livre ?? Number(meuClube.saldo)
  const acima = (v) => Math.round((v * fator - 1) * 100)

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
      <AvisoRival fator={fator} />
      <Vontade vontade={vontade} />
      <Campo rotulo="Valor da proposta" dica={moeda(valor)} value={valor} onChange={(e) => setValor(e.target.value)} min={0} step="any" />
      <p className="text-xs text-slate-400">Clubes máquina costumam exigir de {acima(1.05)}% a {acima(1.25)}% acima do valor de mercado. Craque do time custa bem mais: o preço dele acompanha a multa.</p>
      <CamposContrato contrato={contrato} contaDe={contaDe} />
      <AvisoFairPlay fp={fp} aMais={contrato.salario} />
      <Custo rotulo="Valor" valor={valor} saldo={podeGastar} rotuloSaldo="Você pode gastar" />
      {podeGastar !== Number(meuClube.saldo) && <p className="text-xs text-slate-400">Seu caixa hoje é {moeda(meuClube.saldo)}. A conta já inclui as vendas e compras que você fechou para o mesmo dia ou antes. Se uma dessas vendas cair, esta compra pode cair junto.</p>}
      <BarraEnviar {...barra(valor, null, podeGastar)} {...(impede && { aviso: 'Fair play' })} desligado={acao.ocupado || impede || !contrato.pronto || !cobre(valor, null, podeGastar)}>
        {acao.ocupado ? 'Aguarde…' : 'Enviar proposta'}
      </BarraEnviar>
    </form>
  )
}

function FormMulta({ jogador, piso, vontade, meuClube, acao, aoConcluir }) {
  const contrato = useContrato(piso, vontade?.salario_min)
  const { fp, impede } = useFairPlay(contrato.salario)
  const { hoje } = useLiga()
  const protegido = estaProtegido(jogador.protegido_ate, hoje)
  const multa = jogador.multa_rescisoria

  async function enviar(e) {
    e.preventDefault()
    const total = Number(multa) + impostoCompra(multa)
    if (!(await confirmar(`Pagar a multa de ${jogador.nome}? Total com imposto: ${moeda(total)}. A compra é imediata.`))) return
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
      <Custo rotulo="Multa" valor={multa} saldo={meuClube.saldo} />
      <Vontade vontade={vontade} />
      <CamposContrato contrato={contrato} />
      <AvisoFairPlay fp={fp} aMais={contrato.salario} />
      <BarraEnviar
        {...barra(multa, null, meuClube.saldo)}
        {...(impede && { aviso: 'Fair play' })}
        {...(vontade?.decisao === 'recusa' && { aviso: 'Ele não quer vir' })}
        desligado={acao.ocupado || impede || !contrato.pronto || protegido || vontade?.decisao === 'recusa' || !cobre(multa, null, meuClube.saldo)}
      >
        {acao.ocupado ? 'Aguarde…' : !protegido ? 'Pagar multa' : hoje ? textoProtecao(jogador.protegido_ate, hoje) : 'Aguardando a data da liga'}
      </BarraEnviar>
    </form>
  )
}

// 5% do valor de mercado por ano, com 20% de folga, arredondado para cima ao milhar
// (0,05 × 1,2 = 6/100; a conta é feita nesta ordem para não sobrar erro de decimal)
function taxaSugerida(valorDeMercado, dias) {
  const taxa = (Number(valorDeMercado ?? 0) * Math.max(Number(dias), 0) * 6) / 36500
  return Math.ceil(taxa / 1000) * 1000
}

function FormEmprestimo({ jogador, fator, meuClube, pct, maxEmprestimos, emprestados, acao, aoConcluir }) {
  const { hoje } = useLiga()
  const [meses, setMeses] = useState('6')
  const dias = Number(meses) * DIAS_POR_MES // o banco trabalha em dias
  // O que o clube exige para emprestar e se o jogador quer vir; se falhar, o banco ainda confere no envio
  const buscarCondicoes = useCallback(
    async () => (dias >= DIAS_POR_MES ? supabase.rpc('condicoes_emprestimo', { p_jogador: jogador.id, p_dias: dias }) : { data: null }),
    [jogador.id, dias],
  )
  const { dados: condicoes } = useConsulta(buscarCondicoes, { manter: true })
  const maquina = Boolean(condicoes?.maquina)
  // null = o usuário não mexeu, então a taxa acompanha a duração
  const [taxaDigitada, setTaxaDigitada] = useState(null)
  const taxa = taxaDigitada ?? String(maquina ? Number(condicoes.taxa) : taxaSugerida(Number(jogador.valor ?? 0) * fator, dias))
  const [pctDigitado, setPctDigitado] = useState(null)
  const pctSalario = pctDigitado ?? String(maquina ? Number(condicoes.pct) : 100)
  const aMais = (Number(jogador.salario_mensal ?? 0) * Number(pctSalario)) / 100
  const { fp, impede: barrado } = useFairPlay(aMais)
  // Se o dono ofereceu o jogador com compra no fim, o pedido já começa assim; null = a pessoa não mexeu
  const buscarOferta = useCallback(() => supabase.from('jogadores_para_emprestar').select('opcao_compra, compra_obrigatoria').eq('jogador_id', jogador.id).maybeSingle(), [jogador.id])
  const { dados: oferta } = useConsulta(buscarOferta)
  const [compraEscolhida, setCompra] = useState(null)
  const compra = compraEscolhida ?? compraInicial(oferta?.opcao_compra, oferta?.compra_obrigatoria, Number(jogador.valor ?? 0) * 1.2 * fator)
  const noLimite = emprestados >= maxEmprestimos
  const impede = condicoes?.aberto === false ? 'O mercado está fechado agora.' : condicoes?.empresta === false ? condicoes.motivo : null
  const abaixo = maquina && (Number(taxa) < Number(condicoes.taxa) || Number(pctSalario) < Number(condicoes.pct))

  function enviar(e) {
    e.preventDefault()
    acao.executar(
      'pedir_emprestimo',
      {
        p_jogador: jogador.id,
        p_clube_destino: meuClube.id,
        p_taxa: Number(taxa),
        p_dias: dias,
        p_pct_salario: Number(pctSalario),
        ...parametrosDaCompra(compra),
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
      <AvisoRival fator={fator} />
      {impede && <p className="rounded-lg border border-amber-800 bg-amber-950/50 px-3 py-2 text-sm text-amber-300">{impede}</p>}
      {condicoes?.vontade && (
        <div className="rounded-lg bg-slate-900 px-3 pt-1 pb-3">
          <VontadeJogador vontade={condicoes.vontade} />
        </div>
      )}
      <Campo rotulo="Taxa do empréstimo" dica={moeda(taxa)} value={taxa} onChange={(e) => setTaxaDigitada(e.target.value)} min={0} step="any" />
      {maquina && !impede && (
        <p className={`text-xs ${abaixo ? 'text-amber-300' : 'text-slate-400'}`}>
          O clube exige pelo menos {moeda(condicoes.taxa)} de taxa e {Number(condicoes.pct)}% do salário. Abaixo disso, recusa.
        </p>
      )}
      <Campo
        rotulo="Duração (meses)"
        dica={`= ${formatarPrazo(dias)} · de 1 a 12 meses`}
        value={meses}
        onChange={(e) => setMeses(e.target.value)}
        inputMode="numeric"
        min={1}
        max={12}
        step={1}
      />
      <p className="text-xs text-slate-500">
        Não pode passar do contrato atual do jogador, que {textoContrato(jogador.contrato_fim, hoje)}.
      </p>
      <Campo rotulo="% do salário que meu clube paga" value={pctSalario} onChange={(e) => setPctDigitado(e.target.value)} min={0} max={100} step="any" />
      {oferta?.opcao_compra != null && (
        <p className="rounded-lg border border-amber-800 bg-amber-950/50 px-3 py-2 text-sm text-amber-300">O dono oferece com {textoDaCompra(oferta.opcao_compra, oferta.compra_obrigatoria)}.</p>
      )}
      <CompraNoFim compra={compra} mercado={jogador.valor} aoMudar={setCompra} />
      <AvisoFairPlay fp={fp} aMais={aMais} />
      <Custo rotulo="Taxa" valor={taxa} pct={pct} saldo={meuClube.saldo} />
      <BarraEnviar
        {...barra(taxa, pct, meuClube.saldo)}
        {...(noLimite ? { aviso: 'Limite de empréstimos' } : barrado ? { aviso: 'Fair play' } : impede ? { aviso: 'Não disponível' } : condicoes?.vontade?.decisao === 'recusa' && { aviso: 'Ele não quer vir' })}
        desligado={acao.ocupado || !compraPronta(compra) || noLimite || barrado || Boolean(impede) || condicoes?.vontade?.decisao === 'recusa' || !cobre(taxa, pct, meuClube.saldo)}
      >
        {acao.ocupado ? 'Aguarde…' : 'Enviar pedido'}
      </BarraEnviar>
    </form>
  )
}

const opcoes = [
  ['proposta', 'Fazer proposta'],
  ['multa', 'Pagar multa'],
  ['emprestimo', 'Pedir empréstimo'],
]

// Jogador emprestado: a proposta vai para o clube dono, nos últimos 6 meses do empréstimo, e ele muda quando voltar (RPC emprestado_situacao)
function AcoesEmprestado({ jogador, meuClube, ...resto }) {
  const buscar = useCallback(() => supabase.rpc('emprestado_situacao', { p_jogador: jogador.id }), [jogador.id])
  const { dados: s, erro, carregando, recarregar } = useConsulta(buscar)
  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  if (!s) return <p className="text-center text-sm text-amber-300">O empréstimo acabou de terminar. Feche e abra a ficha de novo.</p>
  if (s.dono_id === meuClube.id) return <p className="text-center text-sm text-slate-400">Ele é seu e está emprestado ao {s.clube}. Volta em {data(s.fim)}.</p>
  if (s.impede) return <p className="text-center text-sm text-amber-300">{s.impede}</p>
  return <AcoesComClube {...resto} jogador={{ ...jogador, clube_id: s.dono_id }} meuClube={meuClube} emprestimo={s} />
}

// Busca o piso salarial e a rivalidade antes de montar os formulários. emprestimo: ele está emprestado (só dá para fazer proposta ao dono)
function AcoesComClube({ jogador, meuClube, parametros, emprestados, aoConcluir, emprestimo }) {
  const [opcao, setOpcao] = useState('proposta')
  const acao = useAcao()
  const janela = useJanela()
  const buscarPiso = useCallback(async () => {
    const [piso, rival, vontade, livre] = await Promise.all([
      supabase.rpc('piso_salarial', { p_jogador: jogador.id }),
      supabase.rpc('fator_rival', { p_a: jogador.clube_id, p_b: meuClube.id }),
      supabase.rpc('vontade_jogador', { p_jogador: jogador.id, p_clube: meuClube.id }), // se falhar, só não mostra
      supabase.rpc('caixa_para_compra', { p_jogador: jogador.id }), // idem: fica o saldo de hoje, e o banco confere no envio
    ])
    if (piso.error) return piso
    return { data: { piso: Number(piso.data), fator: Number(rival.data ?? 1), vontade: vontade.data, livre: livre.data == null ? null : Number(livre.data) } }
  }, [jogador.id, jogador.clube_id, meuClube.id])
  const { dados, erro, carregando, recarregar } = useConsulta(buscarPiso)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  // Janela fechada: só proposta, que vira pré-acordo. Multa e empréstimo esperam abrir
  const fechada = janela?.aberta === false || Boolean(emprestimo)
  const escolhida = fechada ? 'proposta' : opcao

  const comum = { jogador, meuClube, acao, aoConcluir, piso: dados.piso, fator: dados.fator, vontade: dados.vontade, pct: parametros.taxa_transferencia_pct, contaDe: emprestimo?.conta_de, livre: dados.livre }

  return (
    <div>
      {fechada && (
        <p className="mb-3 rounded-lg border border-amber-800 bg-amber-950/50 px-3 py-2 text-sm text-amber-300">
          {emprestimo
            ? `A proposta vai para o ${emprestimo.dono}, o dono dele. Se der certo, ele fica no ${emprestimo.clube} até o empréstimo acabar e chega em ${data(emprestimo.muda_em)}. O dinheiro só sai nesse dia, e não dá para desistir do acordo.`
            : `Mercado fechado, mas você já pode negociar. Se der certo, ele chega em ${data(janela.muda_em)}, quando a janela abrir. Multa e empréstimo só com o mercado aberto.`}
        </p>
      )}
      <div className={`mb-3 grid gap-1 ${fechada ? 'grid-cols-1' : 'grid-cols-3'}`}>
        {opcoes.filter(([chave]) => !fechada || chave === 'proposta').map(([chave, rotulo]) => (
          <button
            key={chave}
            type="button"
            disabled={acao.ocupado}
            onClick={() => setOpcao(chave)}
            aria-pressed={escolhida === chave}
            className={`rounded-lg border px-1 py-2 text-xs font-medium ${
              escolhida === chave ? 'border-emerald-400 text-emerald-400' : 'border-slate-700 text-slate-400'
            }`}
          >
            {rotulo}
          </button>
        ))}
      </div>
      {escolhida === 'proposta' && <FormProposta {...comum} />}
      {escolhida === 'multa' && <FormMulta {...comum} />}
      {escolhida === 'emprestimo' && <FormEmprestimo {...comum} maxEmprestimos={parametros.max_emprestimos} emprestados={emprestados} />}
    </div>
  )
}

// Agente livre negocia salário e luvas; quem tem clube segue por proposta, multa ou empréstimo
function Acoes(props) {
  return props.jogador.clube_id ? <AcoesComClube {...props} /> : <NegociacaoLivre {...props} />
}

export default function FichaJogador({ jogador, clube, meuClube, mercadoAberto, parametros, emprestados, aoFechar, aoConcluir }) {
  const { hoje } = useLiga()
  const protegido = estaProtegido(jogador.protegido_ate, hoje)
  let acoes = null

  const emprestado = jogador.contrato_tipo === 'emprestimo'
  if (meuClube && (emprestado || jogador.clube_id !== meuClube.id)) {
    acoes = mercadoAberto && emprestado ? (
      <AcoesEmprestado {...{ jogador, meuClube, parametros, emprestados, aoConcluir }} />
    ) : mercadoAberto ? (
      <Acoes {...{ jogador, meuClube, parametros, emprestados, aoConcluir }} />
    ) : (
      <p className="text-center text-sm text-amber-300">Mercado fechado para a sua liga.</p>
    )
  }

  return (
    <FolhaInferior titulo={jogador.nome} icone={<BandeiraJogador id={jogador.id} className="mr-2" />} aoFechar={aoFechar}>
      <div className="flex items-center gap-3">
        <span className="flex size-14 items-center justify-center rounded-xl bg-slate-900 text-2xl font-bold text-emerald-400">
          {jogador.nota ?? '—'}
        </span>
        <div className="text-sm text-slate-400">
          <p><PosBadge pos={jogador.posicao} /></p>
          <p>
            {clube?.nome ?? 'Agente livre'}
            <Idade idade={jogador.idade} posicao={jogador.posicao} className="ml-2" />
          </p>
        </div>
      </div>

      <AvisoFora jogadorId={jogador.id} trocando={Boolean(meuClube) && jogador.clube_id !== meuClube.id} />
      <AvisoAposentadoria jogadorId={jogador.id} trocando={Boolean(meuClube) && jogador.clube_id !== meuClube.id} />

      <div className="space-y-1">
        <Linha rotulo="Valor de mercado" valor={moeda(jogador.valor)} />
        <CarreiraJogador jogadorId={jogador.id} />
        {jogador.clube_id && (
          <>
            <Linha rotulo={AVISO_SALARIO} valor={`${moeda(jogador.salario_mensal)}/mês`} />
            <Linha rotulo="Multa rescisória" valor={moeda(jogador.multa_rescisoria)} />
            {jogador.contrato_tipo === 'emprestimo' ? (
              <Linha rotulo="Empréstimo" valor={`retorna ${textoRetorno(jogador.contrato_fim, hoje)}`} />
            ) : (
              <Linha rotulo="Contrato" valor={textoContrato(jogador.contrato_fim, hoje)} />
            )}
            {protegido && <p className="text-sm text-amber-300">{textoProtecao(jogador.protegido_ate, hoje)}</p>}
          </>
        )}
      </div>

      {/* A proposta vem antes das qualidades: quem abriu esta ficha quer negociar */}
      {acoes && <div className="border-y border-slate-800 py-4">{acoes}</div>}

      <ScoutJogador jogadorId={jogador.id} />
      <Atributos jogador={jogador} />
    </FolhaInferior>
  )
}
