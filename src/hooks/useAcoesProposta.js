import { confirmar } from '../lib/confirmar.js'
import { imposto, impostoCompra } from '../lib/dados.js'
import { formatarPrazo, moeda } from '../lib/formato.js'
import { useAcao } from './useAcao.js'

// Responder e cancelar propostas (transferência ou empréstimo), com a confirmação de sempre.
// item: { id, tipo: 'transferencia' | 'emprestimo', valor, taxa, dias }; aoConcluir roda depois de dar certo.
export function useAcoesProposta(aoConcluir) {
  const { ocupado, executar } = useAcao()

  async function responder(item, aceitar, nome, taxaTransferenciaPct) {
    const emprestimo = item.tipo === 'emprestimo'
    const oferta = emprestimo && item.origem_proposta === 'oferta'
    if (aceitar) {
      const pergunta = oferta
        ? `Pegar ${nome} emprestado por ${formatarPrazo(item.dias)}? Você paga ${moeda(Number(item.taxa) + imposto(item.taxa, taxaTransferenciaPct))} (taxa e imposto) e ${Number(item.pct_salario_destino)}% do salário.`
        : emprestimo
        ? `Emprestar ${nome} por ${formatarPrazo(item.dias)}, recebendo ${moeda(item.taxa)} de taxa?`
        : `Vender ${nome} por ${moeda(item.valor)}? O comprador paga ainda ${moeda(impostoCompra(item.valor, item.imposto_faixa))} de imposto.`
      if (!(await confirmar(`${pergunta} Depois o jogador ainda precisa aceitar.`))) return
    }
    executar(
      emprestimo ? 'responder_emprestimo' : 'responder_proposta',
      { p_id: item.id, p_aceitar: aceitar },
      aceitar ? `Você aceitou! Agora falta ${nome} responder.` : 'Proposta recusada.',
      aoConcluir,
    )
  }

  // vagas: minhas_vagas_proposta (nula = sem limite). Recém-enviada cancela sem custo
  async function cancelar(item, nome, vagas) {
    const custa = vagas && item.origem_proposta !== 'oferta' && Date.now() - new Date(item.criado_em).getTime() > vagas.perdao_min * 60000
    if (custa && !(await confirmar(`Desistir de ${nome}? Você só poderá tentar de novo depois que a janela de transferências virar (abrir ou fechar), e a vaga desta proposta volta em ${vagas.dias} dias da liga.`, { perigo: true }))) return
    executar(
      item.tipo === 'emprestimo' ? 'cancelar_emprestimo_proposta' : 'cancelar_proposta',
      { p_id: item.id },
      'Proposta cancelada.',
      aoConcluir,
    )
  }

  // Vendedor pede mais. A máquina responde na hora; o dono de clube, quando quiser
  function contrapropor(item, valor, comprador) {
    const respostas = {
      aceita: () => `${comprador} aceitou pagar ${moeda(valor)}! Agora falta o jogador responder.`,
      melhorou: (r) => `${comprador} melhorou a oferta para ${moeda(r.valor)}.${r.ultima ? ' É a última.' : ''}`,
      manteve: () => `${comprador} não aceitou e manteve a oferta.`,
      desistiu: () => `${comprador} viu que não ia dar negócio e desistiu.`,
      aguardando: () => `Pedido enviado. Agora é com o dono do ${comprador}.`,
      expirada: () => 'O prazo da proposta já tinha acabado.',
    }
    executar('contrapropor', { p_id: item.id, p_valor: valor }, (r) => respostas[r?.resultado]?.(r) ?? 'Pedido enviado.', aoConcluir)
  }

  // Contraproposta de empréstimo: taxa e parte do salário
  function contraproporEmprestimo(item, taxa, pct, outro) {
    const respostas = {
      aceita: () => `${outro} aceitou! Agora falta o jogador responder.`,
      melhorou: (r) => `${outro} mudou a oferta para ${moeda(r.taxa)} de taxa.${r.ultima ? ' É a última.' : ''}`,
      manteve: () => `${outro} não aceitou e manteve a oferta.`,
      desistiu: () => `${outro} não gostou e desistiu.`,
      aguardando: () => `Contraproposta enviada. Agora é com o dono do ${outro}.`,
      expirada: () => 'O prazo da proposta já tinha acabado.',
    }
    executar('contrapropor_emprestimo', { p_id: item.id, p_taxa: taxa, p_pct: pct }, (r) => respostas[r?.resultado]?.(r) ?? 'Contraproposta enviada.', aoConcluir)
  }

  // O que o vendedor fez depois da resposta do comprador (a máquina decide na hora)
  const depoisDaMinhaResposta = (r, outro, nome, padrao) =>
    ({
      aceita: () => `${outro} aceitou! Agora falta ${nome} responder.`,
      pediu: () => `${outro} agora pede ${r.valor != null ? moeda(r.valor) : `${moeda(r.taxa)} de taxa e ${Number(r.pct)}% do salário`}.${r.ultima ? ' É a última proposta deles.' : ''}`,
      recusou: () => `${outro} não aceitou e encerrou a negociação.`,
      melhorada: () => `Oferta melhorada para ${r.valor != null ? moeda(r.valor) : `${moeda(r.taxa)} de taxa e ${Number(r.pct)}% do salário`}.${r.rapido ? ` O ${outro} responde em até 2 dias da liga.` : ''}`,
    })[r?.resultado]?.() ?? padrao

  // Comprador oferece um valor entre a oferta dele e o pedido do vendedor
  function melhorar(item, valor, pct, outro, nome) {
    const emprestimo = item.tipo === 'emprestimo'
    executar(
      emprestimo ? 'melhorar_emprestimo' : 'melhorar_oferta',
      emprestimo ? { p_id: item.id, p_taxa: valor, p_pct: pct } : { p_id: item.id, p_valor: valor },
      (r) => depoisDaMinhaResposta(r, outro, nome, `Oferta enviada. Agora é com o dono do ${outro}.`),
      aoConcluir,
    )
  }

  // Comprador responde ao valor pedido pelo vendedor
  async function responderContra(item, aceitar, nome, outro) {
    if (item.tipo === 'emprestimo') {
      if (aceitar && !(await confirmar(`Pegar ${nome} emprestado por ${moeda(item.contra_taxa)} de taxa e ${Number(item.contra_pct)}% do salário?`))) return
      executar(
        'responder_contra_emprestimo',
        { p_id: item.id, p_aceitar: aceitar },
        (r) => (aceitar ? `Clubes acertados! Agora falta ${nome} responder.` : depoisDaMinhaResposta(r, outro, nome, 'Contraproposta recusada. Seu pedido anterior continua valendo.')),
        aoConcluir,
      )
      return
    }
    if (aceitar) {
      const total = Number(item.contra_valor) + impostoCompra(item.contra_valor, item.imposto_faixa)
      if (!(await confirmar(`Comprar ${nome} por ${moeda(item.contra_valor)}? Total com imposto: ${moeda(total)}.`))) return
    }
    executar(
      'responder_contraproposta',
      { p_id: item.id, p_aceitar: aceitar },
      (r) => (aceitar ? `Clubes acertados! Agora falta ${nome} responder.` : depoisDaMinhaResposta(r, outro, nome, 'Pedido recusado. Sua oferta anterior continua valendo.')),
      aoConcluir,
    )
  }

  // Comprador responde ao salário que o jogador pediu
  async function responderPedido(item, aceitar, nome) {
    const pergunta = aceitar
      ? `Pagar ${moeda(item.pedido_jogador)} por mês a ${nome}? Com o mercado aberto, a compra fecha na hora; fechado, ele chega quando a janela abrir.`
      : `Desistir de ${nome}? A negociação acaba.`
    if (!(await confirmar(pergunta, { perigo: !aceitar }))) return
    executar('responder_pedido_jogador', { p_id: item.id, p_aceitar: aceitar }, aceitar ? `Fechado com ${nome}!` : 'Você desistiu da compra.', aoConcluir)
  }

  // O vendedor deixa o comprador tentar de novo antes do fim da espera
  async function liberar(espera, comprador) {
    if (!(await confirmar(`Deixar o ${comprador} negociar ${espera.jogador} de novo agora?`))) return
    executar('liberar_negociacao', { p_tipo: espera.tipo, p_clube: espera.clube_id, p_jogador: espera.jogador_id }, `${comprador} já pode mandar outra proposta.`, aoConcluir)
  }

  return { ocupado, liberar, responder, cancelar, contrapropor, contraproporEmprestimo, melhorar, responderContra, responderPedido }
}
