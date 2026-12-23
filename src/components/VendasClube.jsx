import { useCallback } from 'react'
import { useRpc } from '../hooks/useRpc.js'
import { useToast } from '../contexts/toast.js'
import { confirmar } from '../lib/confirmar.js'
import { exigir } from '../lib/dados.js'
import { dataHoraLocal, moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import SectionTitle from './ui/SectionTitle.jsx'

const botao = 'rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium disabled:opacity-40'

function Linha({ v, aoMudar }) {
  const avisar = useToast()
  const { ocupado, erro, chamar } = useRpc()
  const pendente = v.status === 'pendente'

  async function responder(aceitar) {
    const pergunta = aceitar
      ? `Comprar o ${v.clube_nome} por ${moeda(v.preco)}? O valor sai da sua carteira.`
      : `Recusar a proposta pelo ${v.clube_nome}?`
    if (!(await confirmar(pergunta))) return
    const r = await chamar('responder_venda_clube', { p_id: v.id, p_aceitar: aceitar })
    if (!r) return
    avisar(aceitar ? `${v.clube_nome} é seu!` : 'Proposta recusada.')
    aoMudar()
  }

  async function cancelar() {
    if (!(await confirmar(`Cancelar a proposta de venda do ${v.clube_nome}?`))) return
    const r = await chamar('cancelar_venda_clube', { p_id: v.id })
    if (!r) return
    avisar('Proposta cancelada.')
    aoMudar()
  }

  return (
    <li className="p-3">
      <p className="text-sm font-medium break-words">
        {v.clube_nome} · {moeda(v.preco)}
      </p>
      <p className="text-xs text-slate-500">
        {v.sou_vendedor ? `Você propôs a ${v.comprador_apelido}` : `${v.vendedor_apelido} propôs a você`} · {dataHoraLocal(v.criado_em)} · {v.status}
      </p>
      {pendente && (
        <div className="mt-2 flex flex-wrap gap-2">
          {v.sou_vendedor ? (
            <button type="button" disabled={ocupado} onClick={cancelar} className={`${botao} text-red-300`}>Cancelar</button>
          ) : (
            <>
              <button type="button" disabled={ocupado} onClick={() => responder(true)} className={`${botao} border-emerald-500 text-emerald-400`}>Aceitar</button>
              <button type="button" disabled={ocupado} onClick={() => responder(false)} className={`${botao} text-red-300`}>Recusar</button>
            </>
          )}
        </div>
      )}
      {erro && <p role="alert" className="mt-2 text-sm break-words text-red-300">{erro}</p>}
    </li>
  )
}

// Propostas de venda de clube entre jogadores (vendedor e comprador). Some se não houver nenhuma.
export default function VendasClube({ versao = 0, aoMudar }) {
  const buscar = useCallback(async () => ({ data: (await supabase.rpc('minhas_vendas_clube').then(exigir)) ?? [] }), [versao]) // eslint-disable-line react-hooks/exhaustive-deps
  const { dados } = useConsulta(buscar, { manter: true })
  if (!dados || dados.length === 0) return null

  // Pendentes primeiro; do resto, só as 5 mais recentes
  const pendentes = dados.filter((v) => v.status === 'pendente')
  const outras = dados.filter((v) => v.status !== 'pendente').slice(0, 5)

  return (
    <>
      <SectionTitle>Vendas de clube entre jogadores</SectionTitle>
      <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
        {[...pendentes, ...outras].map((v) => (
          <Linha key={v.id} v={v} aoMudar={aoMudar} />
        ))}
      </ul>
    </>
  )
}
