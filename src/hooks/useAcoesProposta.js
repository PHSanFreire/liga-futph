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

  return { ocupado, responder, cancelar }
}
