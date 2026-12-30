import { useCallback, useState } from 'react'
import { useLiga } from '../contexts/liga.js'
import { useAcao } from '../hooks/useAcao.js'
import { useFairPlay } from '../hooks/useFairPlay.js'
import { AVISO_SALARIO, data, moeda, opcoesTemporada, temporadaInicial, textoContrato } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraJogador } from './Bandeira.jsx'
import { Carregando, Erro } from './Estado.jsx'
import { AvisoFairPlay } from './FairPlay.jsx'
import FolhaInferior from './FolhaInferior.jsx'
import ParecerRenovacao from './ParecerRenovacao.jsx'
import SeletorTemporadas from './SeletorTemporadas.jsx'
import Idade from './Idade.jsx'

const campo = 'mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400'

// O que ele pede e por quê (opcoes_renovacao). Quem não quer ficar ou esfriou a conversa não mostra formulário
function PedidoDele({ jogador, o }) {
  if (!o.quer)
    return <p className="rounded-lg border border-red-800 bg-red-950/50 p-3 text-sm text-red-300">{jogador.nome} não quer renovar agora. Dá para tentar de novo a partir de {data(o.volta_em)}.</p>
  if (o.espera_ate)
    return <p className="rounded-lg border border-amber-800 bg-amber-950/50 p-3 text-sm text-amber-300">A conversa esfriou depois de três ofertas abaixo do pedido. Tente de novo a partir de {data(o.espera_ate)}.</p>
  return (
    <div className="rounded-lg bg-slate-900 p-3 text-sm">
      <p>Ele pede <b className="whitespace-nowrap">{moeda(o.pede)}/mês</b> para renovar.</p>
      {o.motivos.length > 0 && <p className="mt-1 text-xs text-slate-400">Por quê: {o.motivos.join(', ')}.</p>}
      <p className="mt-1 text-xs text-slate-400">
        Oferta um pouco menor pode colar, mas ele pode recusar. {o.restam === 1 ? 'É a última tentativa antes de a conversa esfriar.' : `Você tem ${o.restam} tentativas.`}
      </p>
    </div>
  )
}

// opcoes: nulo enquanto a negociação estiver desligada no banco (aí vale o piso, como antes)
function Formulario({ jogador, piso, opcoes, hoje, aoConcluir, aoMudar }) {
  const { ocupado, executar } = useAcao()
  const prazos = opcoesTemporada(hoje)
  // O banco recusa fim <= contrato atual: essas opções ficam desabilitadas
  const noTeto = prazos.every((o) => o.fim <= jogador.contrato_fim)
  const [salario, setSalario] = useState(String(opcoes?.pede ?? Math.max(Number(jogador.salario_mensal), piso)))
  const [temporadas, setTemporadas] = useState(() => temporadaInicial(hoje, jogador.contrato_fim) ?? '')
  const aMais = Number(salario) - Number(jogador.salario_mensal)
  const { fp } = useFairPlay(aMais)
  const motivo = noTeto ? 'Contrato já está no prazo máximo' : null

  function enviar(e) {
    e.preventDefault()
    if (motivo || !temporadas) return
    const args = { p_jogador: jogador.id, p_salario: Number(salario), p_temporadas: Number(temporadas) }
    if (!opcoes) return executar('renovar_contrato', args, `Contrato de ${jogador.nome} renovado!`, aoConcluir)
    let fechou = false
    executar(
      'negociar_renovacao',
      args,
      (r) => {
        fechou = Boolean(r?.aceitou)
        if (fechou) return `${jogador.nome} aceitou! Contrato renovado.`
        return r?.espera_ate ? `${jogador.nome} recusou, e a conversa esfriou até ${data(r.espera_ate)}.` : `${jogador.nome} recusou. Agora pede ${moeda(r?.pede)}/mês.`
      },
      () => (fechou ? aoConcluir() : aoMudar()),
    )
  }

  if (opcoes && (!opcoes.quer || opcoes.espera_ate)) return (
    <div className="space-y-3">
      <PedidoDele jogador={jogador} o={opcoes} />
      <ParecerRenovacao jogadorId={jogador.id} />
    </div>
  )

  // O que passa do pedido não precisa: ele já aceita o que pediu
  function usarSugestao({ teto, temporadas: anos }) {
    setSalario(String(Math.min(Number(teto), Number(opcoes?.pede ?? teto))))
    if (anos) setTemporadas(String(anos))
  }

  return (
    // noValidate: o motivo é explicado na própria tela, não no balão do navegador
    <form onSubmit={enviar} noValidate className="space-y-3">
      <p className="text-sm text-slate-400">
        <Idade idade={jogador.idade} posicao={jogador.posicao} className="mr-1.5" />
        {AVISO_SALARIO}. Atual: {moeda(jogador.salario_mensal)}/mês
      </p>
      {opcoes && <PedidoDele jogador={jogador} o={opcoes} />}
      <ParecerRenovacao jogadorId={jogador.id} aoUsar={usarSugestao} />
      <label className="block text-sm text-slate-300">
        Novo salário /mês
        <input type="number" inputMode="decimal" min={piso} step="any" value={salario} onChange={(e) => setSalario(e.target.value)} className={campo} />
        <span className="mt-1 block text-xs text-slate-500">
          Mínimo {moeda(piso)} · digitado: {moeda(salario)}
        </span>
      </label>
      {Number(salario) < piso && <p className="text-sm text-amber-300">O salário está abaixo do mínimo.</p>}

      <AvisoFairPlay fp={fp && { ...fp, impedido_ate: null }} aMais={aMais} />
      <SeletorTemporadas valor={temporadas} aoMudar={setTemporadas} apos={jogador.contrato_fim} />
      <p className="text-xs text-slate-400">
        O contrato atual {textoContrato(jogador.contrato_fim, hoje)}. A renovação precisa terminar depois disso.
      </p>
      {motivo && <p role="alert" className="text-sm text-amber-300">{motivo}</p>}
      <p className="text-xs text-slate-500">A multa rescisória é recalculada: soma os salários até o fim do contrato e nunca diminui. Depois de renovar, você tem 28 dias para negociar uma multa maior na ficha dele.</p>

      <button
        type="submit"
        disabled={ocupado || Boolean(motivo) || !temporadas || Number(salario) < piso}
        className="w-full rounded-lg bg-emerald-500 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {ocupado ? 'Aguarde…' : opcoes ? 'Fazer a oferta' : 'Renovar contrato'}
      </button>
    </form>
  )
}

export default function FolhaRenovacao({ jogador, aoFechar, aoConcluir }) {
  const { hoje, falhou } = useLiga()
  const buscarPiso = useCallback(async () => {
    const [piso, opcoes] = await Promise.all([supabase.rpc('piso_salarial', { p_jogador: jogador.id }), supabase.rpc('opcoes_renovacao', { p_jogador: jogador.id })])
    if (piso.error) return piso
    return { data: { piso: Number(piso.data), opcoes: opcoes.data ?? null } }
  }, [jogador.id])
  const { dados, erro, carregando, recarregar } = useConsulta(buscarPiso)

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
  } else conteudo = (
    <Formulario key={`${dados.opcoes?.pede}-${dados.opcoes?.restam}-${dados.opcoes?.espera_ate}`} jogador={jogador} piso={dados.piso} opcoes={dados.opcoes} hoje={hoje} aoConcluir={aoConcluir} aoMudar={recarregar} />
  )

  return (
    <FolhaInferior titulo={`Renovar: ${jogador.nome}`} icone={<BandeiraJogador id={jogador.id} className="mr-2" />} aoFechar={aoFechar}>
      {conteudo}
    </FolhaInferior>
  )
}
