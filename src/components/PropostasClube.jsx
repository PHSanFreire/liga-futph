import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePendencias } from '../contexts/pendencias.js'
import { useJanela } from '../hooks/useJanela.js'
import { useAcoesProposta } from '../hooks/useAcoesProposta.js'
import { exigir } from '../lib/dados.js'
import { AVISO_SALARIO } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import CartaoProposta from './CartaoProposta.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import EsperasDaNegociacao from './EsperasDaNegociacao.jsx'
import SectionTitle from './ui/SectionTitle.jsx'
import VagasDeProposta from './VagasDeProposta.jsx'

// Pendentes vêm todas; o histórico é limitado às 30 mais recentes de cada tipo
async function buscarNegocios(tabela, colunaVendedor, clubeId) {
  const base = () =>
    supabase
      .from(tabela)
      .select('*')
      .or(`${colunaVendedor}.eq.${clubeId},clube_destino_id.eq.${clubeId}`)
      .order('criado_em', { ascending: false })
  const [pendentes, historico] = await Promise.all([
    base().eq('status', 'pendente').then(exigir),
    base().neq('status', 'pendente').limit(30).then(exigir),
  ])
  return [...pendentes, ...historico]
}

// Mercado > Minhas propostas: o que espera a minha resposta vem primeiro; depois o que depende dos outros, o que os jogadores já responderam e o histórico.
// aoMudou: depois de responder, para o Mercado atualizar o saldo.
export default function PropostasClube({ meuClube, porId, parametros, aoMudou }) {
  const { atualizar: atualizarSelo } = usePendencias()
  const [abriuHistorico, setVerHistorico] = useState(null)
  // ?proposta=T12 (compra) ou E12 (empréstimo): vem do aviso no celular. O cartão aparece marcado, mesmo se estiver no histórico
  const pedida = useSearchParams()[0].get('proposta')
  const janela = useJanela()
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])

  const clubeId = meuClube.id
  const buscar = useCallback(async () => {
    const [transferencias, emprestimos, vontades, vontadesEmprestimo, esperas, vagas] = await Promise.all([
      buscarNegocios('transferencias', 'clube_origem_id', clubeId),
      buscarNegocios('emprestimos_propostas', 'clube_dono_id', clubeId),
      supabase.rpc('vontade_propostas'), // se falhar, só não mostra o que o jogador acha
      supabase.rpc('vontade_emprestimos'),
      supabase.rpc('minhas_esperas'), // idem: sem ela, só não mostra quem está esperando
      supabase.rpc('minhas_vagas_proposta'), // idem: sem ela, só não mostra o limite
    ])
    const itens = [
      ...transferencias.map((t) => ({ ...t, tipo: 'transferencia', vendedorId: t.clube_origem_id })),
      ...emprestimos.map((e) => ({ ...e, tipo: 'emprestimo', vendedorId: e.clube_dono_id })),
    ].sort((a, b) => new Date(b.criado_em) - new Date(a.criado_em))

    const ids = [...new Set(itens.map((i) => i.jogador_id))]
    const jogadores = ids.length ? exigir(await supabase.from('jogadores').select('id, nome, posicao, nota, valor, data_nascimento').in('id', ids)) : []
    // Salário do jogador, para somar taxa e salário na contraproposta de empréstimo
    const abertos = itens.filter((i) => i.tipo === 'emprestimo' && i.status === 'pendente')
    if (abertos.length > 0) {
      const { data: contratos } = await supabase.from('contratos').select('jogador_id, salario_mensal').eq('status', 'ativo').in('jogador_id', abertos.map((i) => i.jogador_id))
      const salarios = new Map((contratos ?? []).map((k) => [k.jogador_id, Number(k.salario_mensal)]))
      for (const i of abertos) i.salario = salarios.get(i.jogador_id)
    }
    const vontadePorId = new Map([
      ...(vontades.data ?? []).map((v) => [`transferencia-${v.id}`, v]),
      ...(vontadesEmprestimo.data ?? []).map((v) => [`emprestimo-${v.id}`, v]),
    ])
    return { data: { itens, esperas: esperas.data ?? [], vagas: vagas.data ?? null, vontadePorId, jogadores: new Map(jogadores.map((j) => [j.id, j])) } }
  }, [clubeId])

  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar, { guardar: `propostas-${clubeId}` })

  // Depois de responder: refaz a lista, o selo da navegação e o saldo
  const aposAcao = useCallback(() => {
    recarregar()
    atualizarSelo()
    aoMudou?.()
  }, [recarregar, atualizarSelo, aoMudou])
  const acoes = useAcoesProposta(aposAcao)

  const chegou = Boolean(dados)
  useEffect(() => {
    if (!chegou || !pedida) return undefined
    const t = setTimeout(() => document.getElementById(`proposta-${pedida}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300)
    return () => clearTimeout(t)
  }, [chegou, pedida])

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { itens, esperas, vagas, jogadores, vontadePorId } = dados
  // Oferta de empréstimo: o jogador viria para mim, mas quem responde sou eu
  const ehOferta = (i) => i.tipo === 'emprestimo' && i.origem_proposta === 'oferta'
  const ehEnviada = (i) => i.clube_destino_id === clubeId && !ehOferta(i)
  const pendentes = itens.filter((i) => i.status === 'pendente')
  // A vez é minha: mesma regra do selo do menu (PendenciasContext)
  const esperaPorMim = (i) => {
    if (new Date(i.expira_em).getTime() < agora) return false
    const contra = i.tipo === 'emprestimo' ? i.contra_taxa != null : i.contra_valor != null
    if (i.jogador_em) return ehEnviada(i) && i.pedido_jogador != null
    return ehEnviada(i) ? contra : !contra
  }
  const minhas = pendentes.filter(esperaPorMim)
  const fechados = pendentes.filter((i) => i.acertado_em)
  const andamento = pendentes.filter((i) => !minhas.includes(i) && !fechados.includes(i))
  const encerradas = itens.filter((i) => i.status !== 'pendente')
  // O que os jogadores responderam nas últimas 24 horas fica à vista, fora do histórico recolhido
  const respostas = encerradas.filter((i) => i.jogador_em && agora - new Date(i.resolvido_em).getTime() < 24 * 60 * 60 * 1000)
  const historico = encerradas.filter((i) => !respostas.includes(i))
  const codigo = (i) => `${i.tipo === 'emprestimo' ? 'E' : 'T'}${i.id}`
  const verHistorico = abriuHistorico ?? historico.some((i) => codigo(i) === pedida)

  function cartao(item) {
    const enviada = ehEnviada(item)
    const outroId = enviada || ehOferta(item) ? item.vendedorId : item.clube_destino_id
    const outro = porId.get(outroId)
    const jogador = jogadores.get(item.jogador_id)
    const nome = jogador?.nome ?? `Jogador #${item.jogador_id}`
    const outraParte = outroId == null ? 'Agente livre' : (outro?.nome ?? '—')
    return (
      <CartaoProposta
        // Oferta nova: o cartão recomeça com o formulário fechado
        key={`${item.tipo}-${item.id}-${item.contra_n ?? 0}-${item.contra_valor ?? item.contra_taxa ?? ''}-${item.valor ?? item.taxa}-${item.pct_salario_destino ?? ''}`}
        item={item}
        ancora={`proposta-${codigo(item)}`}
        marcado={codigo(item) === pedida}
        abertura={janela?.aberta === false ? janela.muda_em : null}
        vontade={vontadePorId.get(`${item.tipo}-${item.id}`)}
        aoNegociarMulta={aposAcao}
        aoResponderPedido={(aceitar) => acoes.responderPedido(item, aceitar, nome)}
        jogador={jogador}
        nome={nome}
        outraParte={outraParte}
        outroMaquina={outro?.tipo === 'maquina'}
        enviada={enviada}
        agora={agora}
        ocupado={acoes.ocupado || atualizando}
        aoResponder={(aceitar) => acoes.responder(item, aceitar, nome, parametros.taxa_transferencia_pct)}
        aoCancelar={() => acoes.cancelar(item, nome, vagas)}
        aoContrapropor={(valor, pct) => (item.tipo === 'emprestimo' ? acoes.contraproporEmprestimo(item, valor, pct, outraParte) : acoes.contrapropor(item, valor, outraParte))}
        aoMelhorar={(valor, pct) => acoes.melhorar(item, valor, pct, outraParte, nome)}
        aoResponderContra={(aceitar) => acoes.responderContra(item, aceitar, nome, parametros.taxa_transferencia_pct, outraParte)}
      />
    )
  }
  const grade = 'space-y-2 xl:grid xl:grid-cols-2 xl:items-start xl:gap-3 xl:space-y-0'

  return (
    <>
      <VagasDeProposta vagas={vagas} />
      <SectionTitle className="mb-2">Esperando sua resposta ({minhas.length})</SectionTitle>
      {minhas.length === 0 ? <Vazio>Nenhuma proposta esperando sua resposta.</Vazio> : <ul className={grade}>{minhas.map(cartao)}</ul>}

      <SectionTitle className="mt-6 mb-2">Esperando os outros ({andamento.length})</SectionTitle>
      {andamento.length === 0 ? <Vazio>Nada em andamento. Procure jogadores em Elencos ou Agentes livres.</Vazio> : <ul className={grade}>{andamento.map(cartao)}</ul>}

      {fechados.length > 0 && (
        <>
          <SectionTitle className="mt-6 mb-2">Fechados, esperando o dia ({fechados.length})</SectionTitle>
          <ul className={grade}>{fechados.map(cartao)}</ul>
        </>
      )}

      {respostas.length > 0 && (
        <>
          <SectionTitle className="mt-6 mb-2">Os jogadores responderam ({respostas.length})</SectionTitle>
          <ul className={grade}>{respostas.map(cartao)}</ul>
        </>
      )}

      <EsperasDaNegociacao esperas={esperas} porId={porId} ocupado={acoes.ocupado || atualizando} aoLiberar={(e) => acoes.liberar(e, porId.get(e.clube_id)?.nome)} />

      <p className="mt-3 text-xs text-slate-500">{AVISO_SALARIO}.</p>

      {historico.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => setVerHistorico(!verHistorico)}
            aria-expanded={verHistorico}
            className="mt-4 flex min-h-11 w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm font-bold text-slate-300"
          >
            Histórico ({historico.length})
            <span aria-hidden="true" className="text-slate-500">{verHistorico ? '▲' : '▼'}</span>
          </button>
          {verHistorico && <ul className={`mt-2 ${grade}`}>{historico.map(cartao)}</ul>}
        </>
      )}
    </>
  )
}
