import { confirmar } from '../lib/confirmar.js'
import { imposto } from '../lib/dados.js'
import { formatarPrazo, moeda } from '../lib/formato.js'
import { useAcao } from './useAcao.js'

// Responder e cancelar propostas (transferência ou empréstimo), com a confirmação de sempre.
// item: { id, tipo: 'transferencia' | 'emprestimo', valor, taxa, dias }; aoConcluir roda depois de dar certo.
export function useAcoesProposta(aoConcluir) {
  const { ocupado, executar } = useAcao()

  async function responder(item, aceitar, nome, taxaTransferenciaPct) {
    const emprestimo = item.tipo === 'emprestimo'
    if (aceitar) {
      const pergunta = emprestimo
        ? `Emprestar ${nome} por ${formatarPrazo(item.dias)}, recebendo ${moeda(item.taxa)} de taxa?`
        : `Vender ${nome} por ${moeda(item.valor)}? O comprador paga ainda ${moeda(imposto(item.valor, taxaTransferenciaPct))} de imposto.`
      if (!(await confirmar(pergunta))) return
    }
    executar(
      emprestimo ? 'responder_emprestimo' : 'responder_proposta',
      { p_id: item.id, p_aceitar: aceitar },
      aceitar ? 'Proposta aceita!' : 'Proposta recusada.',
      aoConcluir,
    )
  }

  function cancelar(item) {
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
      aceita: () => `${comprador} aceitou! Venda fechada por ${moeda(valor)}.`,
      melhorou: (r) => `${comprador} melhorou a oferta para ${moeda(r.valor)}.${r.ultima ? ' É a última.' : ''}`,
      manteve: () => `${comprador} não aceitou e manteve a oferta.`,
      desistiu: () => `${comprador} achou caro demais e desistiu.`,
      aguardando: () => `Pedido enviado. Agora é com o dono do ${comprador}.`,
      expirada: () => 'O prazo da proposta já tinha acabado.',
    }
    executar('contrapropor', { p_id: item.id, p_valor: valor }, (r) => respostas[r?.resultado]?.(r) ?? 'Pedido enviado.', aoConcluir)
  }

  // Comprador responde ao valor pedido pelo vendedor
  async function responderContra(item, aceitar, nome, taxaTransferenciaPct) {
    if (aceitar) {
      const total = Number(item.contra_valor) + imposto(item.contra_valor, taxaTransferenciaPct)
      if (!(await confirmar(`Comprar ${nome} por ${moeda(item.contra_valor)}? Total com imposto: ${moeda(total)}.`))) return
    }
    executar(
      'responder_contraproposta',
      { p_id: item.id, p_aceitar: aceitar },
      aceitar ? `${nome} agora é seu!` : 'Pedido recusado. Sua oferta anterior continua valendo.',
      aoConcluir,
    )
  }

  return { ocupado, responder, cancelar, contrapropor, responderContra }
}
