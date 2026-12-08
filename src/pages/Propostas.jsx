import { useCallback, useEffect, useState } from 'react'
import Abas from '../components/Abas.jsx'
import CartaoProposta from '../components/CartaoProposta.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import SemClube from '../components/SemClube.jsx'
import { useAuth } from '../contexts/auth.js'
import { useAcoesProposta } from '../hooks/useAcoesProposta.js'
import { buscarClubes, buscarParametros, exigir } from '../lib/dados.js'
import { AVISO_SALARIO } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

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

export default function Propostas() {
  const { usuario } = useAuth()
  const [aba, setAba] = useState('recebidas')
  const [agora, setAgora] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setAgora(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])

  const buscar = useCallback(async () => {
    const [{ meuClube, porId }, parametros] = await Promise.all([buscarClubes(usuario.id), buscarParametros()])
    if (!meuClube) return { data: { meuClube } }

    const [transferencias, emprestimos] = await Promise.all([
      buscarNegocios('transferencias', 'clube_origem_id', meuClube.id),
      buscarNegocios('emprestimos_propostas', 'clube_dono_id', meuClube.id),
    ])
    const itens = [
      ...transferencias.map((t) => ({ ...t, tipo: 'transferencia', vendedorId: t.clube_origem_id })),
      ...emprestimos.map((e) => ({ ...e, tipo: 'emprestimo', vendedorId: e.clube_dono_id })),
    ].sort((a, b) => new Date(b.criado_em) - new Date(a.criado_em))

    const ids = [...new Set(itens.map((i) => i.jogador_id))]
    const jogadores = ids.length ? exigir(await supabase.from('jogadores').select('id, nome').in('id', ids)) : []

    return { data: { meuClube, porId, parametros, itens, nomes: new Map(jogadores.map((j) => [j.id, j.nome])) } }
  }, [usuario.id])

  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar)
  const { ocupado, responder, cancelar } = useAcoesProposta(recarregar)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { meuClube, porId, parametros, itens, nomes } = dados
  if (!meuClube) return <SemClube />

  const enviada = aba === 'enviadas'
  const daAba = itens.filter((i) => (enviada ? i.clube_destino_id : i.vendedorId) === meuClube.id)
  const pendentes = daAba.filter((i) => i.status === 'pendente')
  const historico = daAba.filter((i) => i.status !== 'pendente')

  function cartao(item) {
    const outroId = enviada ? item.vendedorId : item.clube_destino_id
    const outro = porId.get(outroId)
    return (
      <CartaoProposta
        key={`${item.tipo}-${item.id}`}
        item={item}
        nome={nomes.get(item.jogador_id) ?? `Jogador #${item.jogador_id}`}
        outraParte={outroId == null ? 'Agente livre' : (outro?.nome ?? '—')}
        avisoMaquina={enviada && outro?.tipo === 'maquina'}
        enviada={enviada}
        agora={agora}
        janela={parametros.agente_livre_janela_dias}
        ocupado={ocupado || atualizando}
        aoResponder={(aceitar) => responder(item, aceitar, nomes.get(item.jogador_id) ?? 'o jogador', parametros.taxa_transferencia_pct)}
        aoCancelar={() => cancelar(item)}
      />
    )
  }

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Propostas</h2>
        <button type="button" disabled={atualizando} onClick={recarregar} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm disabled:opacity-50">
          {atualizando ? 'Atualizando…' : 'Atualizar'}
        </button>
      </div>

      <Abas
        opcoes={[
          ['recebidas', 'Recebidas'],
          ['enviadas', 'Enviadas'],
        ]}
        ativa={aba}
        aoMudar={setAba}
      />

      <p className="mb-2 text-xs text-slate-500">{AVISO_SALARIO}.</p>

      {pendentes.length === 0 ? <Vazio>Nenhuma proposta pendente.</Vazio> : <ul className="space-y-2">{pendentes.map(cartao)}</ul>}

      {historico.length > 0 && (
        <>
          <h3 className="mt-6 mb-2 text-sm font-semibold text-slate-500">Histórico</h3>
          <ul className="space-y-2">{historico.map(cartao)}</ul>
        </>
      )}
    </section>
  )
}
