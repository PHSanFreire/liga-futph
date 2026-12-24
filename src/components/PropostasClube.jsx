import { useCallback, useEffect, useState } from 'react'
import { usePendencias } from '../contexts/pendencias.js'
import { useAcoesProposta } from '../hooks/useAcoesProposta.js'
import { exigir } from '../lib/dados.js'
import { AVISO_SALARIO } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import CartaoProposta from './CartaoProposta.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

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

// Mercado > Minhas propostas: recebidas, enviadas e histórico do meu clube, tudo numa tela só.
// aoMudou: depois de responder, para o Mercado atualizar o saldo.
export default function PropostasClube({ meuClube, porId, parametros, aoMudou }) {
  const { atualizar: atualizarSelo } = usePendencias()
  const [verHistorico, setVerHistorico] = useState(false)
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])

  const clubeId = meuClube.id
  const buscar = useCallback(async () => {
    const [transferencias, emprestimos, vontades, vontadesEmprestimo] = await Promise.all([
      buscarNegocios('transferencias', 'clube_origem_id', clubeId),
      buscarNegocios('emprestimos_propostas', 'clube_dono_id', clubeId),
      supabase.rpc('vontade_propostas'), // se falhar, só não mostra o que o jogador acha
      supabase.rpc('vontade_emprestimos'),
    ])
    const itens = [
      ...transferencias.map((t) => ({ ...t, tipo: 'transferencia', vendedorId: t.clube_origem_id })),
      ...emprestimos.map((e) => ({ ...e, tipo: 'emprestimo', vendedorId: e.clube_dono_id })),
    ].sort((a, b) => new Date(b.criado_em) - new Date(a.criado_em))

    const ids = [...new Set(itens.map((i) => i.jogador_id))]
    const jogadores = ids.length ? exigir(await supabase.from('jogadores').select('id, nome, posicao, nota, valor').in('id', ids)) : []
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
    return { data: { itens, vontadePorId, jogadores: new Map(jogadores.map((j) => [j.id, j])) } }
  }, [clubeId])

  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar)

  // Depois de responder: refaz a lista, o selo da navegação e o saldo
  const aposAcao = useCallback(() => {
    recarregar()
    atualizarSelo()
    aoMudou?.()
  }, [recarregar, atualizarSelo, aoMudou])
  const acoes = useAcoesProposta(aposAcao)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { itens, jogadores, vontadePorId } = dados
  // Oferta de empréstimo: o jogador viria para mim, mas quem responde sou eu
  const ehOferta = (i) => i.tipo === 'emprestimo' && i.origem_proposta === 'oferta'
  const ehEnviada = (i) => i.clube_destino_id === clubeId && !ehOferta(i)
  const pendentes = itens.filter((i) => i.status === 'pendente')
  const recebidas = pendentes.filter((i) => !ehEnviada(i))
  const enviadas = pendentes.filter(ehEnviada)
  const encerradas = itens.filter((i) => i.status !== 'pendente')
  // O que os jogadores responderam nas últimas 24 horas fica à vista, fora do histórico recolhido
  const respostas = encerradas.filter((i) => i.jogador_em && agora - new Date(i.resolvido_em).getTime() < 24 * 60 * 60 * 1000)
  const historico = encerradas.filter((i) => !respostas.includes(i))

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
        key={`${item.tipo}-${item.id}-${item.contra_n ?? 0}`}
        item={item}
        vontade={vontadePorId.get(`${item.tipo}-${item.id}`)}
        aoResponderPedido={(aceitar) => acoes.responderPedido(item, aceitar, nome)}
        jogador={jogador}
        nome={nome}
        outraParte={outraParte}
        outroMaquina={outro?.tipo === 'maquina'}
        enviada={enviada}
        agora={agora}
        ocupado={acoes.ocupado || atualizando}
        aoResponder={(aceitar) => acoes.responder(item, aceitar, nome, parametros.taxa_transferencia_pct)}
        aoCancelar={() => acoes.cancelar(item)}
        aoContrapropor={(valor, pct) => (item.tipo === 'emprestimo' ? acoes.contraproporEmprestimo(item, valor, pct, outraParte) : acoes.contrapropor(item, valor, outraParte))}
        aoResponderContra={(aceitar) => acoes.responderContra(item, aceitar, nome, parametros.taxa_transferencia_pct)}
      />
    )
  }
  const grade = 'space-y-2 xl:grid xl:grid-cols-2 xl:items-start xl:gap-3 xl:space-y-0'

  return (
    <>
      {respostas.length > 0 && (
        <>
          <SectionTitle className="mb-2">Os jogadores responderam ({respostas.length})</SectionTitle>
          <ul className={`mb-6 ${grade}`}>{respostas.map(cartao)}</ul>
        </>
      )}

      <SectionTitle className="mb-2">Recebidas ({recebidas.length})</SectionTitle>
      {recebidas.length === 0 ? <Vazio>Nenhuma proposta esperando sua resposta.</Vazio> : <ul className={grade}>{recebidas.map(cartao)}</ul>}

      <SectionTitle className="mt-6 mb-2">Enviadas ({enviadas.length})</SectionTitle>
      {enviadas.length === 0 ? <Vazio>Você não tem proposta em aberto. Procure jogadores em Elencos ou Agentes livres.</Vazio> : <ul className={grade}>{enviadas.map(cartao)}</ul>}

      <p className="mt-3 text-xs text-slate-500">{AVISO_SALARIO}.</p>

      {historico.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => setVerHistorico((v) => !v)}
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
