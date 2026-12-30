// Ações do dono que, quando o banco recusa, entram em Admin > Atividade ("Tentou ... e não conseguiu").
// A mesma lista está em anotar_erro, no banco
export const ACOES = {
  fazer_proposta: 'fazer uma proposta',
  melhorar_oferta: 'melhorar uma oferta',
  cancelar_proposta: 'cancelar uma proposta',
  responder_proposta: 'responder a uma proposta',
  contrapropor: 'fazer uma contraproposta',
  responder_contraproposta: 'responder a uma contraproposta',
  responder_pedido_jogador: 'responder ao pedido de um jogador',
  pagar_multa: 'pagar a multa de um jogador',
  negociar_multa: 'negociar a multa com um jogador',
  contratar_agente_livre: 'contratar um jogador sem clube',
  propor_emprestimo: 'pedir um empréstimo',
  pedir_emprestimo: 'pedir um empréstimo',
  oferecer_emprestimo: 'oferecer um jogador para empréstimo',
  melhorar_emprestimo: 'melhorar um pedido de empréstimo',
  cancelar_emprestimo_proposta: 'cancelar um pedido de empréstimo',
  responder_emprestimo: 'responder a um empréstimo',
  contrapropor_emprestimo: 'fazer uma contraproposta de empréstimo',
  responder_contra_emprestimo: 'responder a uma contraproposta de empréstimo',
  exercer_opcao_compra: 'comprar um jogador emprestado',
  colocar_a_venda: 'pôr um jogador à venda',
  tirar_da_venda: 'tirar um jogador da venda',
  oferecer_emprestado: 'oferecer um jogador para empréstimo',
  tirar_do_emprestimo: 'tirar um jogador da lista de empréstimo',
  renovar_contrato: 'renovar um contrato',
  negociar_renovacao: 'negociar a renovação de um jogador',
  rescindir_contrato: 'dispensar um jogador',
  prometer_jogos: 'prometer jogos a um jogador',
  propor_pre_contrato: 'oferecer um pré-contrato',
  cancelar_pre_contrato: 'cancelar um pré-contrato',
  responder_aumento: 'responder a um pedido de aumento',
  subir_da_base: 'subir um jogador da base',
  descartar_da_base: 'dispensar um jogador da base',
  salvar_escalacao: 'salvar a escalação',
  salvar_escalacao_livre: 'salvar a escalação',
  escalacao_automatica: 'ligar a escalação automática',
  escalacao_anterior: 'voltar à escalação anterior',
  jogar_no_sacrificio: 'pôr um jogador para jogar no sacrifício',
  definir_preparacao: 'mudar o treino',
  contratar_staff: 'contratar para a comissão',
  renovar_staff: 'renovar com a comissão',
  demitir_staff: 'demitir da comissão',
  ampliar_estadio: 'ampliar o estádio',
  definir_ingresso: 'mudar o ingresso',
  comprar_clube: 'comprar um clube',
  aporte_clube: 'pôr dinheiro no clube',
  propor_compra_clube: 'comprar o clube de outro jogador',
  propor_venda_clube: 'vender o clube a outro jogador',
  contrapropor_venda_clube: 'negociar a venda de um clube',
  responder_venda_clube: 'responder à venda de um clube',
  cancelar_venda_clube: 'cancelar a venda de um clube',
  vender_clube_maquina: 'vender o clube',
  apostar: 'fazer uma aposta',
  rake_comprar_eurofic: 'trocar rake por Eurofic',
  rake_vender_eurofic: 'trocar Eurofic por rake',
  liberar_negociacao: 'liberar uma negociação',
}

// O erro desfaz tudo no banco, então quem conta é o app, depois. Só recusa com motivo (P0001): queda de internet e lentidão não entram.
// Nunca atrapalha a ação: a resposta segue na hora e a anotação que falhar é esquecida
export async function fetchQueAnota(endereco, opcoes) {
  const resposta = await fetch(endereco, opcoes)
  const [, base, acao] = resposta.ok ? [] : (/^(.*\/rpc\/)([a-z_]+)$/.exec(String(endereco)) ?? [])
  if (acao && Object.hasOwn(ACOES, acao)) {
    resposta
      .clone()
      .json()
      .then((erro) => erro?.code === 'P0001' && fetch(`${base}anotar_erro`, { method: 'POST', headers: opcoes.headers, body: JSON.stringify({ p_acao: acao, p_motivo: erro.message }) }))
      .catch(() => {})
  }
  return resposta
}
