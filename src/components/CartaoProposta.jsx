import { BandeiraClube, BandeiraJogador } from './Bandeira.jsx'
import { useLiga } from '../contexts/liga.js'
import { dataLocal, formatarPrazo, moeda, tempoRestante, textoAgenteLivre, textoFimContrato } from '../lib/formato.js'

const rotulosStatus = {
  pendente: 'Pendente',
  aceita: 'Aceita',
  recusada: 'Recusada',
  cancelada: 'Cancelada',
  expirada: 'Expirada',
}

// Cartão de uma proposta de transferência ou empréstimo, com os botões de responder/cancelar.
// Usado em Propostas e na aba Negociações do Mercado.
export default function Cartao({ item, nome, outraParte, avisoMaquina, enviada, agora, ocupado, aoResponder, aoCancelar }) {
  const { hoje } = useLiga()
  const pendente = item.status === 'pendente'
  const livre = item.tipo !== 'emprestimo' && item.clube_origem_id == null
  // Em disputa: agente livre ou proposta com data de decisão escondida (sem prazo em tempo real)
  const disputa = livre || (pendente && Boolean(item.em_disputa ?? item.decide_em))
  const vencida = !disputa && pendente && new Date(item.expira_em).getTime() < agora
  const emprestimo = item.tipo === 'emprestimo'
  // Enviada: o outro é o vendedor; recebida: o outro é o comprador
  const outroClubeId = enviada ? (item.vendedorId ?? item.clube_origem_id ?? item.clube_dono_id) : item.clube_destino_id

  return (
    <li className={`rounded-xl border border-slate-800 p-3 ${pendente ? 'bg-slate-900' : 'opacity-60'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-medium">
            <BandeiraJogador id={item.jogador_id} className="mr-1.5" />
            {nome}
          </p>
          <p className="text-xs text-slate-400">
            {enviada ? 'Para' : 'De'}: <BandeiraClube id={outroClubeId} className="mr-1" />
            {outraParte}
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
          ? `Taxa ${moeda(item.taxa)} · ${formatarPrazo(item.dias)} · destino paga ${Number(item.pct_salario_destino)}% do salário · opção de compra: ${item.opcao_compra == null ? 'não' : moeda(item.opcao_compra)}`
          : `Valor ${moeda(item.valor)} · salário ${moeda(item.salario_mensal)}/mês${item.fim_contrato ? ` · ${textoFimContrato(item.fim_contrato)}` : ''}`}
      </p>
      <p className="mt-1 text-xs text-slate-500">
        {disputa ? (
          textoAgenteLivre(item.status, item.data_liga, hoje)
        ) : (
          <>
            {rotulosStatus[item.status] ?? item.status} · {dataLocal(item.criado_em)}
            {pendente && ` · ${vencida ? 'prazo encerrado' : `expira em ${tempoRestante(item.expira_em, agora)}`}`}
          </>
        )}
      </p>

      {item.status === 'recusada' && <p className="mt-1 text-xs text-slate-400">A outra parte disse não.</p>}
      {item.status === 'cancelada' && (
        <p className="mt-1 text-xs text-slate-400">A proposta foi encerrada: desistência, contrato vencido, jogador assinou com outro ou prazo.</p>
      )}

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
