import { useCallback, useState } from 'react'
import { usePendencias } from '../contexts/pendencias.js'
import { useRpc } from '../hooks/useRpc.js'
import { useToast } from '../contexts/toast.js'
import { confirmar } from '../lib/confirmar.js'
import { exigir } from '../lib/dados.js'
import { dataHoraLocal, moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { lerValor } from '../lib/valores.js'
import CampoValor from './CampoValor.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

const botao = 'min-h-11 rounded-lg border px-2 text-sm font-semibold disabled:opacity-40'
const situacoes = { aceita: 'Negócio fechado', recusada: 'Recusada', cancelada: 'Cancelada' }

// Responder com outro valor (RPC contrapropor_venda_clube). O dono pede mais; o comprador oferece menos do que foi pedido
function Contraproposta({ v, aoConcluir, aoVoltar }) {
  const avisar = useToast()
  const { ocupado, erro, chamar } = useRpc()
  const [texto, setTexto] = useState('')
  const valor = lerValor(texto)
  const [de, ate] = v.sou_vendedor ? [v.preco, v.pedido_dono] : [v.lance_comprador, v.preco]
  const foraDaFaixa = valor !== null && ((de != null && valor <= Number(de)) || (ate != null && valor >= Number(ate)))
  const faixa = [de != null && `mais que ${moeda(de)}`, ate != null && `menos que ${moeda(ate)}`].filter(Boolean).join(' e ')

  async function enviar(e) {
    e.preventDefault()
    if (valor === null || foraDaFaixa) return
    if (!(await chamar('contrapropor_venda_clube', { p_id: v.id, p_preco: valor }))) return
    avisar(`Contraproposta de ${moeda(valor)} enviada.`)
    aoConcluir()
  }

  return (
    <form onSubmit={enviar} className="mt-3 space-y-2">
      <CampoValor rotulo={v.sou_vendedor ? 'Quanto você pede (Eurofic)' : 'Quanto você oferece (Eurofic)'} valor={texto} aoMudar={setTexto} />
      <p className={`text-xs ${foraDaFaixa ? 'text-amber-300' : 'text-slate-400'}`}>Precisa ser {faixa}.</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={aoVoltar} className={`${botao} border-slate-700`}>Voltar</button>
        <button type="submit" disabled={ocupado || valor === null || foraDaFaixa} className={`${botao} border-emerald-500 bg-emerald-500 text-slate-950`}>{ocupado ? 'Aguarde…' : 'Enviar'}</button>
      </div>
      {erro && <p role="alert" className="text-sm break-words text-red-300">{erro}</p>}
    </form>
  )
}

function Linha({ v, aoMudar }) {
  const avisar = useToast()
  const { ocupado, erro, chamar } = useRpc()
  const { atualizar } = usePendencias()
  const [negociando, setNegociando] = useState(false)
  const pendente = v.status === 'pendente'
  const outro = v.sou_vendedor ? v.comprador_apelido : v.vendedor_apelido
  const concluir = () => {
    setNegociando(false)
    atualizar()
    aoMudar()
  }

  async function responder(aceitar) {
    const pergunta = !aceitar
      ? `Recusar a proposta pelo ${v.clube_nome}?`
      : v.sou_vendedor
        ? `Vender o ${v.clube_nome} para ${outro} por ${moeda(v.preco)}? O valor entra na sua carteira em Eurofic. O elenco e o caixa vão junto e você fica SEM CLUBE. Não dá para desfazer.`
        : `Comprar o ${v.clube_nome} por ${moeda(v.preco)}? O valor sai da sua carteira.`
    if (!(await confirmar(pergunta, { perigo: aceitar && v.sou_vendedor }))) return
    const r = await chamar('responder_venda_clube', { p_id: v.id, p_aceitar: aceitar })
    if (!r) return
    avisar(!aceitar ? 'Proposta recusada.' : v.sou_vendedor ? `${v.clube_nome} vendido por ${moeda(v.preco)}.` : `${v.clube_nome} é seu!`)
    concluir()
  }

  async function cancelar() {
    if (!(await confirmar(`Cancelar a sua proposta pelo ${v.clube_nome}?`))) return
    const r = await chamar('cancelar_venda_clube', { p_id: v.id })
    if (!r) return
    avisar('Proposta cancelada.')
    concluir()
  }

  let resumo = situacoes[v.status] ?? v.status
  if (v.minha_vez) resumo = v.sou_vendedor ? `${outro} quer comprar seu clube` : `${outro} quer vender a você`
  else if (pendente) resumo = `Esperando ${outro} responder`

  return (
    <li className="p-3">
      <p className="text-sm font-medium break-words">
        {v.clube_nome} · {moeda(v.preco)}
      </p>
      <p className={`text-xs ${v.minha_vez ? 'font-semibold text-emerald-400' : 'text-slate-400'}`}>{resumo}</p>
      <p className="text-xs text-slate-500">
        {[
          v.lance_comprador != null && `${v.sou_vendedor ? outro : 'Você'} ofereceu ${moeda(v.lance_comprador)}`,
          v.pedido_dono != null && `${v.sou_vendedor ? 'você' : outro} pediu ${moeda(v.pedido_dono)}`,
        ]
          .filter(Boolean)
          .join(' · ')}{' '}
        · {dataHoraLocal(v.criado_em)}
      </p>
      {pendente &&
        (!v.minha_vez ? (
          <button type="button" disabled={ocupado} onClick={cancelar} className={`${botao} mt-2 border-slate-700 text-red-300`}>Cancelar</button>
        ) : negociando ? (
          <Contraproposta v={v} aoConcluir={concluir} aoVoltar={() => setNegociando(false)} />
        ) : (
          <div className="mt-2 grid grid-cols-3 gap-2">
            <button type="button" disabled={ocupado} onClick={() => responder(true)} className={`${botao} border-emerald-500 bg-emerald-500 text-slate-950`}>Aceitar</button>
            <button type="button" disabled={ocupado} onClick={() => setNegociando(true)} className={`${botao} border-emerald-500 text-emerald-400`}>{v.sou_vendedor ? 'Pedir mais' : 'Negociar'}</button>
            <button type="button" disabled={ocupado} onClick={() => responder(false)} className={`${botao} border-slate-700 text-red-300`}>Recusar</button>
          </div>
        ))}
      {erro && <p role="alert" className="mt-2 text-sm break-words text-red-300">{erro}</p>}
    </li>
  )
}

// Compra e venda de clube entre jogadores, com contraproposta dos dois lados. Some se não houver nenhuma.
export default function VendasClube({ versao = 0, aoMudar }) {
  const buscar = useCallback(async () => ({ data: (await supabase.rpc('minhas_vendas_clube').then(exigir)) ?? [] }), [versao]) // eslint-disable-line react-hooks/exhaustive-deps
  const { dados } = useConsulta(buscar, { manter: true })
  if (!dados || dados.length === 0) return null

  // Primeiro as que esperam por mim, depois as que esperam o outro; do resto, só as 3 mais recentes
  const pendentes = dados.filter((v) => v.status === 'pendente').sort((a, b) => Number(b.minha_vez) - Number(a.minha_vez))
  const outras = dados.filter((v) => v.status !== 'pendente').slice(0, 3)

  return (
    <>
      <SectionTitle className="mb-2">Compra e venda de clube</SectionTitle>
      <ul className="mb-5 divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
        {[...pendentes, ...outras].map((v) => (
          <Linha key={v.id} v={v} aoMudar={aoMudar} />
        ))}
      </ul>
    </>
  )
}
