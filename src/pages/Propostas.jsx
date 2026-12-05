import { useCallback, useEffect, useState } from 'react'
import Abas from '../components/Abas.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import SemClube from '../components/SemClube.jsx'
import { useAuth } from '../contexts/auth.js'
import { useAcao } from '../hooks/useAcao.js'
import { buscarClubes, buscarParametros, exigir, imposto } from '../lib/dados.js'
import { AVISO_SALARIO, dataLocal, formatarPrazo, formatarPrazoComReal, moeda, tempoRestante } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

const rotulosStatus = {
  pendente: 'Pendente',
  aceita: 'Aceita',
  recusada: 'Recusada',
  cancelada: 'Cancelada',
  expirada: 'Expirada',
}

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

function Cartao({ item, nome, outraParte, avisoMaquina, enviada, agora, ocupado, aoResponder, aoCancelar }) {
  const pendente = item.status === 'pendente'
  const vencida = pendente && new Date(item.expira_em).getTime() < agora
  const emprestimo = item.tipo === 'emprestimo'

  return (
    <li className={`rounded-xl border border-slate-800 p-3 ${pendente ? 'bg-slate-900' : 'opacity-60'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-medium">{nome}</p>
          <p className="text-xs text-slate-400">
            {enviada ? 'Para' : 'De'}: {outraParte}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-1 text-xs font-medium">
          <span className={`rounded px-2 py-0.5 ${emprestimo ? 'bg-sky-950 text-sky-300' : 'bg-emerald-950 text-emerald-300'}`}>
            {emprestimo ? 'Empréstimo' : 'Transferência'}
          </span>
          {item.origem_proposta === 'multa' && <span className="rounded bg-amber-950 px-2 py-0.5 text-amber-300">Multa</span>}
        </div>
      </div>

      <p className="mt-2 text-sm text-slate-300">
        {emprestimo
          ? `Taxa ${moeda(item.taxa)} · ${formatarPrazoComReal(item.dias)} · destino paga ${Number(item.pct_salario_destino)}% do salário · opção de compra: ${item.opcao_compra == null ? 'não' : moeda(item.opcao_compra)}`
          : `Valor ${moeda(item.valor)} · salário ${moeda(item.salario_mensal)}/mês · contrato de ${formatarPrazo(item.duracao_dias)}`}
      </p>
      <p className="mt-1 text-xs text-slate-500">
        {rotulosStatus[item.status] ?? item.status} · {dataLocal(item.criado_em)}
        {pendente && ` · ${vencida ? 'prazo encerrado' : `expira em ${tempoRestante(item.expira_em, agora)}`}`}
      </p>

      {pendente && !vencida && avisoMaquina && (
        <p className="mt-2 text-xs text-amber-300">Clube controlado pela máquina: responde em até 10 minutos</p>
      )}

      {pendente && !vencida && !enviada && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" disabled={ocupado} onClick={() => aoResponder(false)} className="rounded-lg border border-red-900 py-2 text-sm font-medium text-red-300 disabled:opacity-50">
            Recusar
          </button>
          <button type="button" disabled={ocupado} onClick={() => aoResponder(true)} className="rounded-lg bg-emerald-500 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50">
            Aceitar
          </button>
        </div>
      )}

      {pendente && enviada && (
        <button type="button" disabled={ocupado} onClick={aoCancelar} className="mt-3 w-full rounded-lg border border-slate-700 py-2 text-sm font-medium disabled:opacity-50">
          Cancelar
        </button>
      )}
    </li>
  )
}

export default function Propostas() {
  const { usuario } = useAuth()
  const { ocupado, executar } = useAcao()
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

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { meuClube, porId, parametros, itens, nomes } = dados
  if (!meuClube) return <SemClube />

  const enviada = aba === 'enviadas'
  const daAba = itens.filter((i) => (enviada ? i.clube_destino_id : i.vendedorId) === meuClube.id)
  const pendentes = daAba.filter((i) => i.status === 'pendente')
  const historico = daAba.filter((i) => i.status !== 'pendente')

  function responder(item, aceitar) {
    const emprestimo = item.tipo === 'emprestimo'
    const nome = nomes.get(item.jogador_id) ?? 'o jogador'
    if (aceitar) {
      const pergunta = emprestimo
        ? `Emprestar ${nome} por ${formatarPrazoComReal(item.dias)}, recebendo ${moeda(item.taxa)} de taxa?`
        : `Vender ${nome} por ${moeda(item.valor)}? O comprador paga ainda ${moeda(imposto(item.valor, parametros.taxa_transferencia_pct))} de imposto.`
      if (!window.confirm(pergunta)) return
    }
    executar(
      emprestimo ? 'responder_emprestimo' : 'responder_proposta',
      { p_id: item.id, p_aceitar: aceitar },
      aceitar ? 'Proposta aceita!' : 'Proposta recusada.',
      recarregar,
    )
  }

  function cancelar(item) {
    executar(
      item.tipo === 'emprestimo' ? 'cancelar_emprestimo_proposta' : 'cancelar_proposta',
      { p_id: item.id },
      'Proposta cancelada.',
      recarregar,
    )
  }

  function cartao(item) {
    const outroId = enviada ? item.vendedorId : item.clube_destino_id
    const outro = porId.get(outroId)
    return (
      <Cartao
        key={`${item.tipo}-${item.id}`}
        item={item}
        nome={nomes.get(item.jogador_id) ?? `Jogador #${item.jogador_id}`}
        outraParte={outroId == null ? 'Agente livre' : (outro?.nome ?? '—')}
        avisoMaquina={enviada && outro?.tipo === 'maquina'}
        enviada={enviada}
        agora={agora}
        ocupado={ocupado || atualizando}
        aoResponder={(aceitar) => responder(item, aceitar)}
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
