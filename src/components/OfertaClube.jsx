import { useState } from 'react'
import { useRpc } from '../hooks/useRpc.js'
import { moeda } from '../lib/formato.js'
import { lerValor } from '../lib/valores.js'
import CampoValor from './CampoValor.jsx'
import FolhaInferior from './FolhaInferior.jsx'

// Oferta por um clube que já tem dono (RPC propor_compra_clube). O dono aceita ou recusa na Carteira dele.
export default function OfertaClube({ clube, saldo, aoFechar, aoEnviar }) {
  const { ocupado, erro, chamar } = useRpc()
  const minimo = Number(clube.preco_minimo)
  const [texto, setTexto] = useState(String(Math.max(Math.min(Number(clube.preco), saldo), minimo)))
  const valor = lerValor(texto)
  const problema = valor === null ? null : valor < minimo ? `O mínimo é ${moeda(minimo)}.` : valor > saldo ? `Você tem ${moeda(saldo)} na carteira.` : null

  async function enviar(e) {
    e.preventDefault()
    if (valor === null || problema) return
    const r = await chamar('propor_compra_clube', { p_clube: clube.id, p_preco: valor })
    if (r) aoEnviar(`Oferta enviada. Agora depende de ${clube.dono}.`)
  }

  return (
    <FolhaInferior titulo={`Oferta por ${clube.nome}`} aoFechar={aoFechar} centro>
      <form onSubmit={enviar} className="space-y-3">
        <p className="text-sm text-slate-300">
          O dono é <b>{clube.dono}</b>. A máquina pagaria {moeda(clube.preco)} por este clube.
        </p>
        <CampoValor rotulo="Sua oferta (Eurofic)" valor={texto} aoMudar={setTexto} dica="Sai da sua carteira só se ele aceitar." />
        {problema && <p className="text-xs text-amber-300">{problema}</p>}
        <p className="text-xs text-slate-400">
          O elenco e o caixa do clube ({moeda(clube.caixa)}) vêm junto. O dinheiro só sai se {clube.dono} aceitar.
        </p>
        <button type="submit" disabled={ocupado || valor === null || Boolean(problema)} className="min-h-12 w-full rounded-lg bg-emerald-500 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">
          {ocupado ? 'Aguarde…' : 'Enviar oferta'}
        </button>
        {erro && <p role="alert" className="rounded-lg border border-red-900 bg-red-950/50 p-2 text-sm break-words text-red-300">{erro}</p>}
      </form>
    </FolhaInferior>
  )
}
