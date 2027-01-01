import { EyeOff } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BandeiraClube, BandeiraJogador } from './Bandeira.jsx'
import ConsultarScout from './ConsultarScout.jsx'
import FormContraEmprestimo from './FormContraEmprestimo.jsx'
import FormContraproposta from './FormContraproposta.jsx'
import FormMelhorarOferta from './FormMelhorarOferta.jsx'
import HistoricoNegociacao from './HistoricoNegociacao.jsx'
import NegociarMulta from './NegociarMulta.jsx'
import PosBadge from './PosBadge.jsx'
import VontadeJogador from './VontadeJogador.jsx'
import { useLiga } from '../contexts/liga.js'
import { textoDaCompra } from '../lib/compraNoFim.js'
import { data, dataLocal, formatarPrazo, moeda, tempoRestante, textoAgenteLivre, textoFimContrato } from '../lib/formato.js'
import { RODADAS, ultimoPedido } from '../lib/negociacao.js'
import Idade from './Idade.jsx'

const rotulosStatus = {
  pendente: 'Pendente',
  aceita: 'Aceita',
  recusada: 'Recusada',
  cancelada: 'Cancelada',
  expirada: 'Expirada',
}

// Cartão de uma proposta de transferência ou empréstimo, com os botões de responder, contrapropor e cancelar.
// Usado em Mercado > Minhas propostas. outroMaquina: a outra parte é clube da máquina.
export default function Cartao({ item, jogador, nome, outraParte, outroMaquina, enviada, agora, ocupado, aoResponder, aoCancelar, aoContrapropor, aoResponderContra, aoMelhorar, aoResponderPedido, aoNegociarMulta, vontade, abertura, ancora, marcado }) {
  const [negociando, setNegociando] = useState(false)
  const { hoje } = useLiga()
  const pendente = item.status === 'pendente'
  const livre = item.tipo !== 'emprestimo' && item.clube_origem_id == null
  // Em disputa: agente livre ou proposta com data de decisão escondida (sem prazo em tempo real)
  const disputa = livre || (pendente && Boolean(item.em_disputa ?? item.decide_em))
  // Clubes acertados: agora quem responde é o jogador
  const acertados = pendente && Boolean(item.jogador_em)
  // Pré-acordo: todo mundo aceitou com a janela fechada; o jogador muda quando ela abrir
  const preAcordo = pendente && Boolean(item.acertado_em)
  // Dia da mudança: a abertura da janela ou, se ele está emprestado, a volta do empréstimo
  const muda = item.muda_em ?? abertura
  const depoisDoEmprestimo = Boolean(item.muda_em) && item.muda_em !== abertura
  const vencida = !acertados && !disputa && pendente && new Date(item.expira_em).getTime() < agora
  const emprestimo = item.tipo === 'emprestimo'
  // Um clube da máquina ofereceu o jogador dele por empréstimo
  const oferta = emprestimo && item.origem_proposta === 'oferta'
  // Enviada: o outro é o vendedor; recebida: o outro é o comprador
  const mercado = Number(jogador?.valor ?? 0)
  const diferenca = !emprestimo && mercado > 0 && !livre ? Math.round((Number(item.valor) / mercado - 1) * 100) : null
  // Contraproposta esperando resposta do dono do outro clube (contra máquina a resposta é na hora)
  const contra = emprestimo ? item.contra_taxa != null : item.contra_valor != null
  const textoContra = emprestimo ? `${moeda(item.contra_taxa)} de taxa e ${Number(item.contra_pct)}% do salário` : moeda(item.contra_valor)
  const podeContrapropor = pendente && !vencida && !enviada && !acertados && (item.contra_n ?? 0) < RODADAS && !contra
  const rodada = item.contra_n ?? 0
  // Mandei e ninguém respondeu ainda: dá para subir a oferta sem cancelar
  const podeMelhorar = pendente && !vencida && enviada && !acertados && !contra && !livre
  const ultimaRodada = rodada >= RODADAS
  const outroClubeId = enviada || oferta ? (item.vendedorId ?? item.clube_origem_id ?? item.clube_dono_id) : item.clube_destino_id

  return (
    <li id={ancora} className={`scroll-mt-24 rounded-xl border p-3 ${marcado ? 'border-emerald-400 ring-2 ring-emerald-400/50' : 'border-slate-800'} ${pendente || item.motivo || marcado ? 'bg-slate-900' : 'opacity-60'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center font-medium">
            <span className="truncate">
              <BandeiraJogador id={item.jogador_id} className="mr-1.5" />
              <Link to={`/jogadores?jogador=${item.jogador_id}`}>{nome}</Link>
            </span>
            {jogador && (
              <span className="ml-2 shrink-0 text-sm text-slate-400">
                <PosBadge pos={jogador.posicao} /> <b className="text-slate-200">{jogador.nota}</b>
              </span>
            )}
          </p>
          <p>
            <Idade nascimento={jogador?.data_nascimento} posicao={jogador?.posicao} />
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
          {/* Sorteado no banco: enquanto não termina, o resto da liga não vê */}
          {pendente && item.sigilo && !preAcordo && (
            <span className="flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-slate-300">
              <EyeOff aria-hidden="true" className="size-3.5" />
              Em sigilo
            </span>
          )}
          {item.origem_proposta === 'multa' && <span className="rounded bg-amber-950 px-2 py-0.5 text-amber-300">Multa</span>}
        </div>
      </div>

      {pendente && item.sigilo && !preAcordo && <p className="mt-2 text-xs text-slate-400">Só os dois clubes veem esta negociação até ela terminar.</p>}
      {emprestimo && !enviada && <p className="mt-2 text-sm font-medium">{oferta ? 'Oferecem o jogador deles emprestado para você.' : 'Querem o seu jogador emprestado.'}</p>}
      {!emprestimo && (
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <b className="font-display text-xl text-slate-100 tabular-nums">{moeda(item.valor)}</b>
          {diferenca != null && (
            <span className="text-xs text-slate-400">
              {diferenca === 0 ? 'igual ao' : `${Math.abs(diferenca)}% ${diferenca > 0 ? 'acima' : 'abaixo'} do`} valor de mercado ({moeda(mercado)})
            </span>
          )}
        </p>
      )}
      <p className="mt-1 text-sm text-slate-300">
        {emprestimo
          ? `Taxa ${moeda(item.taxa)} · ${formatarPrazo(item.dias)} · ${enviada || oferta ? 'você paga' : 'eles pagam'} ${Number(item.pct_salario_destino)}% do salário${item.salario ? ` (${moeda(Math.round((item.salario * item.pct_salario_destino) / 100))}/mês)` : ''} · ${textoDaCompra(item.opcao_compra, item.compra_obrigatoria)}`
          : `Salário ${moeda(item.salario_mensal)}/mês${item.fim_contrato ? ` · ${textoFimContrato(item.fim_contrato)}` : ''}`}
      </p>
      <p className="mt-1 text-xs text-slate-500">
        {acertados ? (
          preAcordo ? 'Negócio fechado, esperando o dia' : 'Clubes acertados'
        ) : disputa ? (
          textoAgenteLivre(item.status, item.data_liga, hoje)
        ) : (
          <>
            {rotulosStatus[item.status] ?? item.status} · {dataLocal(item.criado_em)}
            {pendente && ` · ${vencida ? 'prazo encerrado' : `expira em ${tempoRestante(item.expira_em, agora)}`}`}
          </>
        )}
      </p>

      {!emprestimo && <HistoricoNegociacao conversa={item.conversa} souVendedor={!enviada} outraParte={outraParte} jogador={nome} />}

      {!pendente && item.motivo && !item.conversa?.some((p) => p.x === item.motivo || p.t === 'foi') && <p className="mt-1 text-sm text-slate-300">{item.motivo}</p>}
      {item.status === 'recusada' && !item.motivo && !item.conversa?.length && <p className="mt-1 text-xs text-slate-400">A outra parte disse não.</p>}
      {item.status === 'cancelada' && !item.motivo && !item.conversa?.length && (
        <p className="mt-1 text-xs text-slate-400">A proposta foi encerrada: desistência, contrato vencido, jogador assinou com outro ou prazo.</p>
      )}

      {pendente && !vencida && !enviada && !acertados && <VontadeJogador vontade={vontade} />}
      {pendente && !vencida && !enviada && !acertados && jogador && <ConsultarScout jogador={jogador} valor={emprestimo ? undefined : item.valor} />}

      {preAcordo && (
        <p role="status" className="mt-3 rounded-lg border border-success-400/40 p-3 text-sm text-success-400">
          <b>Tudo certo!</b> {nome} aceitou e {enviada ? 'chega ao seu clube' : `vai para o ${outraParte}`} {depoisDoEmprestimo ? 'depois do empréstimo' : 'quando a janela abrir'}{muda ? `, em ${data(muda)}` : ''}. {enviada ? 'O dinheiro só sai nesse dia: deixe o valor em caixa, senão o negócio cai.' : depoisDoEmprestimo ? 'O dinheiro entra nesse dia.' : 'Até lá ele joga por você, e o dinheiro entra nesse dia.'}
        </p>
      )}
      {acertados && !preAcordo && item.pedido_jogador == null && (
        <p role="status" className="mt-3 rounded-lg border border-sky-900 bg-sky-950 p-3 text-sm text-sky-300">
          <b>{enviada ? `O ${outraParte} aceitou!` : 'Você aceitou a proposta!'}</b> Falta {nome} aceitar. Resposta em {data(item.jogador_em)}.
        </p>
      )}
      {acertados && item.pedido_jogador != null && !enviada && (
        <p role="status" className="mt-3 rounded-lg border border-amber-800 bg-amber-950/50 p-3 text-sm text-amber-300">
          {nome} quer ir, mas pediu {moeda(item.pedido_jogador)} por mês. Esperando o dono do {outraParte} responder.
        </p>
      )}
      {acertados && item.pedido_jogador != null && enviada && (
        <div className="mt-3 rounded-lg border border-amber-800 bg-amber-950/50 p-3">
          <p className="text-sm text-amber-300">
            {nome} pede <b>{moeda(item.pedido_jogador)}</b> por mês para ir. Você ofereceu {moeda(item.salario_mensal)}. Responda em até {tempoRestante(item.expira_em, agora)}.
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" disabled={ocupado} onClick={() => aoResponderPedido(false)} className="min-h-11 rounded-lg border border-slate-700 text-sm font-medium disabled:opacity-50">
              Desistir
            </button>
            <button type="button" disabled={ocupado} onClick={() => aoResponderPedido(true)} className="min-h-11 rounded-lg bg-emerald-500 text-sm font-semibold text-slate-950 disabled:opacity-50">
              Pagar o salário
            </button>
          </div>
        </div>
      )}

      {acertados && !preAcordo && !emprestimo && enviada && !livre && <NegociarMulta key={`${item.id}-${item.pedido_jogador}`} propostaId={item.id} nome={nome} pedindo={item.pedido_jogador != null} aoConcluir={aoNegociarMulta} />}

      {pendente && !vencida && !acertados && enviada && outroMaquina && !contra && (
        <p className="mt-2 text-xs text-amber-300">{disputa ? 'Clube controlado pela máquina: responde em até 30 dias da liga. Melhorar a oferta em 5% ou mais apressa a resposta.' : 'Clube controlado pela máquina: responde em até 10 minutos'}</p>
      )}

      {pendente && !vencida && !acertados && item.contra_n > 0 && !enviada && (
        <p className="mt-2 text-xs text-amber-300">
          {contra
            ? `Você pediu ${textoContra}. Esperando a resposta do dono do ${outraParte}.`
            : ultimaRodada
              ? 'Última proposta deles: aceite ou recuse.'
              : `Esta é a resposta deles ao seu pedido. Rodada ${rodada} de no máximo ${RODADAS}: você ainda pode pedir de novo.`}
        </p>
      )}

      {pendente && !vencida && !acertados && enviada && !contra && rodada > 0 && !outroMaquina && (
        <p className="mt-2 text-xs text-amber-300">Sua oferta está com o dono do {outraParte}. Esperando a resposta dele.</p>
      )}

      {pendente && !vencida && enviada && !acertados && contra && (
        <div className="mt-3 rounded-lg border border-amber-800 bg-amber-950/50 p-3">
          <p className="text-sm text-amber-300">
            {outraParte} pede <b>{textoContra}</b>. {ultimaRodada ? 'É a última proposta deles.' : `Rodada ${rodada} de no máximo ${RODADAS}.`}
          </p>
          {negociando && !emprestimo && (
            <FormMelhorarOferta valor={item.valor} pedem={item.contra_valor} maquina={outroMaquina} ultima={ultimaRodada} ocupado={ocupado} aoEnviar={aoMelhorar} aoFechar={() => setNegociando(false)} />
          )}
          {negociando && emprestimo && (
            <FormContraEmprestimo item={item} limite={{ taxa: Number(item.contra_taxa), pct: Number(item.contra_pct) }} maquina={outroMaquina} tentativa={rodada} ocupado={ocupado} aoEnviar={aoMelhorar} aoFechar={() => setNegociando(false)} />
          )}
          {!negociando && (
          <div className="mt-2 grid grid-cols-3 gap-2">
            <button type="button" disabled={ocupado} onClick={() => aoResponderContra(false)} className="min-h-11 rounded-lg border border-slate-700 text-sm font-medium disabled:opacity-50">
              Não pago isso
            </button>
            <button type="button" disabled={ocupado} onClick={() => setNegociando(true)} className="min-h-11 rounded-lg border border-emerald-400/60 px-1 text-sm font-semibold text-emerald-400 disabled:opacity-50">
              Oferecer outro
            </button>
            <button type="button" disabled={ocupado} onClick={() => aoResponderContra(true)} className="min-h-11 rounded-lg bg-emerald-500 text-sm font-semibold text-slate-950 disabled:opacity-50">
              Aceitar
            </button>
          </div>
          )}
        </div>
      )}

      {negociando && podeContrapropor && emprestimo && (
        <FormContraEmprestimo item={item} pegando={oferta} maquina={outroMaquina} tentativa={(item.contra_n ?? 0) + 1} ocupado={ocupado} aoEnviar={aoContrapropor} aoFechar={() => setNegociando(false)} />
      )}
      {negociando && podeContrapropor && !emprestimo && (
        <FormContraproposta
          valor={item.valor}
          mercado={mercado || null}
          maquina={outroMaquina}
          teto={ultimoPedido(item.conversa)}
          tentativa={(item.contra_n ?? 0) + 1}
          ocupado={ocupado}
          aoEnviar={aoContrapropor}
          aoFechar={() => setNegociando(false)}
        />
      )}

      {pendente && !vencida && !acertados && !enviada && !(negociando && podeContrapropor) && (
        <div className={`mt-3 grid gap-2 ${podeContrapropor ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <button type="button" disabled={ocupado} onClick={() => aoResponder(false)} className="min-h-11 rounded-lg border border-red-900 text-sm font-medium text-red-300 disabled:opacity-50">
            Recusar
          </button>
          {podeContrapropor && (
            <button type="button" disabled={ocupado} onClick={() => setNegociando(true)} className="min-h-11 rounded-lg border border-emerald-400/60 text-sm font-semibold text-emerald-400 disabled:opacity-50">
              {emprestimo ? 'Negociar' : 'Pedir mais'}
            </button>
          )}
          <button type="button" disabled={ocupado} onClick={() => aoResponder(true)} className="min-h-11 rounded-lg bg-emerald-500 text-sm font-semibold text-slate-950 disabled:opacity-50">
            Aceitar
          </button>
        </div>
      )}

      {podeMelhorar && negociando && !emprestimo && (
        <FormMelhorarOferta valor={item.valor} maquina={outroMaquina} ocupado={ocupado} aoEnviar={aoMelhorar} aoFechar={() => setNegociando(false)} />
      )}
      {podeMelhorar && negociando && emprestimo && (
        <FormContraEmprestimo item={item} subindo ocupado={ocupado} aoEnviar={aoMelhorar} aoFechar={() => setNegociando(false)} />
      )}
      {pendente && enviada && !acertados && !(podeMelhorar && negociando) && (
        <div className={`mt-3 grid gap-2 ${podeMelhorar ? 'grid-cols-2' : ''}`}>
          <button type="button" disabled={ocupado} onClick={aoCancelar} className="min-h-11 rounded-lg border border-slate-700 text-sm font-medium disabled:opacity-50">
            Cancelar
          </button>
          {podeMelhorar && (
            <button type="button" disabled={ocupado} onClick={() => setNegociando(true)} className="min-h-11 rounded-lg border border-emerald-400/60 text-sm font-semibold text-emerald-400 disabled:opacity-50">
              Melhorar oferta
            </button>
          )}
        </div>
      )}
    </li>
  )
}
