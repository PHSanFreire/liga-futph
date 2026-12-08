import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePendencias } from '../contexts/pendencias.js'
import { useAcoesProposta } from '../hooks/useAcoesProposta.js'
import { exigir } from '../lib/dados.js'
import { AVISO_SALARIO } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import CartaoProposta from './CartaoProposta.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import Tabs from './ui/Tabs.jsx'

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

const VISOES = ['recebidas', 'enviadas', 'liga']

// Propostas do meu clube (recebidas e enviadas) dentro de Mercado > Negociações > Em curso.
// ligaToda: a lista da liga inteira, mostrada no terceiro chip.
export default function PropostasClube({ meuClube, porId, parametros, ligaToda, aoMudou }) {
  const [params, setParams] = useSearchParams()
  const { atualizar: atualizarSelo } = usePendencias()
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])

  const clubeId = meuClube.id
  const buscar = useCallback(async () => {
    const [transferencias, emprestimos] = await Promise.all([
      buscarNegocios('transferencias', 'clube_origem_id', clubeId),
      buscarNegocios('emprestimos_propostas', 'clube_dono_id', clubeId),
    ])
    const itens = [
      ...transferencias.map((t) => ({ ...t, tipo: 'transferencia', vendedorId: t.clube_origem_id })),
      ...emprestimos.map((e) => ({ ...e, tipo: 'emprestimo', vendedorId: e.clube_dono_id })),
    ].sort((a, b) => new Date(b.criado_em) - new Date(a.criado_em))

    const ids = [...new Set(itens.map((i) => i.jogador_id))]
    const jogadores = ids.length ? exigir(await supabase.from('jogadores').select('id, nome').in('id', ids)) : []
    return { data: { itens, nomes: new Map(jogadores.map((j) => [j.id, j.nome])) } }
  }, [clubeId])

  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar)

  // Depois de aceitar, recusar ou cancelar: refaz a lista, o selo da navegação e a lista da liga
  const aposAcao = useCallback(() => {
    recarregar()
    atualizarSelo()
    aoMudou?.()
  }, [recarregar, atualizarSelo, aoMudou])
  const { ocupado, responder, cancelar } = useAcoesProposta(aposAcao)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { itens, nomes } = dados
  const pendenteValida = (i) => i.status === 'pendente' && (i.clube_origem_id == null || new Date(i.expira_em).getTime() >= agora)
  const recebidas = itens.filter((i) => i.vendedorId === clubeId)
  const enviadas = itens.filter((i) => i.clube_destino_id === clubeId)
  const pendRecebidas = recebidas.filter(pendenteValida).length
  const pendEnviadas = enviadas.filter(pendenteValida).length

  // Sem escolha na URL: Recebidas se houver pendente, senão Enviadas
  const pedida = params.get('vis')
  const vis = VISOES.includes(pedida) ? pedida : pendRecebidas > 0 ? 'recebidas' : 'enviadas'
  const escolher = (nova) =>
    setParams(
      (atual) => {
        const novo = new URLSearchParams(atual)
        novo.set('vis', nova)
        return novo
      },
      { replace: true },
    )

  const chips = (
    <Tabs
      opcoes={[
        ['recebidas', `Recebidas${pendRecebidas ? ` · ${pendRecebidas}` : ''}`],
        ['enviadas', `Enviadas${pendEnviadas ? ` · ${pendEnviadas}` : ''}`],
        ['liga', 'Liga toda'],
      ]}
      ativa={vis}
      aoMudar={escolher}
    />
  )

  if (vis === 'liga') {
    return (
      <>
        {chips}
        {ligaToda}
      </>
    )
  }

  const enviada = vis === 'enviadas'
  const daAba = enviada ? enviadas : recebidas
  const pendentes = daAba.filter((i) => i.status === 'pendente')
  const historico = daAba.filter((i) => i.status !== 'pendente')

  function cartao(item) {
    const outroId = enviada ? item.vendedorId : item.clube_destino_id
    const outro = porId.get(outroId)
    const nome = nomes.get(item.jogador_id) ?? `Jogador #${item.jogador_id}`
    return (
      <CartaoProposta
        key={`${item.tipo}-${item.id}`}
        item={item}
        nome={nome}
        outraParte={outroId == null ? 'Agente livre' : (outro?.nome ?? '—')}
        avisoMaquina={enviada && outro?.tipo === 'maquina'}
        enviada={enviada}
        agora={agora}
        ocupado={ocupado || atualizando}
        aoResponder={(aceitar) => responder(item, aceitar, nome, parametros.taxa_transferencia_pct)}
        aoCancelar={() => cancelar(item)}
      />
    )
  }

  return (
    <>
      {chips}
      <p className="mb-2 text-xs text-slate-500">{AVISO_SALARIO}.</p>

      {pendentes.length === 0 ? (
        <Vazio>{enviada ? 'Nenhuma proposta enviada pendente.' : 'Nenhuma proposta recebida pendente.'}</Vazio>
      ) : (
        <ul className="space-y-2">{pendentes.map(cartao)}</ul>
      )}

      {historico.length > 0 && (
        <>
          <h3 className="mt-6 mb-2 text-sm font-semibold text-slate-500">Histórico</h3>
          <ul className="space-y-2">{historico.map(cartao)}</ul>
        </>
      )}
    </>
  )
}
