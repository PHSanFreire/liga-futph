// Várias telas pedem a mesma coisa ao mesmo tempo (a lista de clubes chegou a sair 13 vezes em 20 segundos, e o banco engasgou).
// Aqui, na saída para o banco, pedidos iguais viram um só: quem chega enquanto o primeiro anda pega a mesma resposta,
// e ela vale por mais alguns segundos. Qualquer ação apaga tudo: ninguém vê o saldo de antes da ação.
const VALIDADE = 10 * 1000

// RPCs que só leem (stable no banco). As que não estão aqui contam como ação e apagam o guardado
const LEITURAS = new Set(
  `alertas_do_clube amistosos_do_clube artilharia_geral base_clube base_liga caixa_da_casa caixa_para_compra calendario_pausas_temporada carreira_jogador clubes_a_venda clubes_caixa
  clubes_com_dono comissao_negociar condicoes_agente_livre condicoes_emprestimo condicoes_pre_contrato contratacoes_liga contratos_no_fim copa_chaveamento datas_de_amistoso donos_da_liga emprestado_situacao energia_elenco estadio_clube
  estimar_venda_clube estrutura_elenco estrutura_superligas fair_play fator_rival feed_noticias historico_jogador humor_elenco jogador_participacao jogo_detalhe joias_da_base jogos_dos_dias
  ligas_em_montagem listar_jogadores mapa_escudos mapa_nacionalidades_curto mapa_origem_clubes mercado_janela meus_convites minhas_apostas minhas_esperas minhas_vagas_proposta minhas_vendas_clube movimentos_dos_donos
  negociacoes_liga nomes_reais_ativo noticias_competicao noticias_destaque noticias_lesoes odds_campeao odds_mercados odds_partidas opcoes_do_jogador opcoes_multa opcoes_renovacao opiniao_elenco parecer_renovacao partida_atuacoes
  piso_salarial premios_competicao premios_temporada preparacao_clube rake_minhas_operacoes ranking_apostas ranking_continental risco_aposentadoria salarios_clube scout_jogador scout_sugestoes
  staff_clube staff_mercado vontade_emprestimos vontade_jogador vontade_propostas`.split(/\s+/),
)
// Nem guardam nem apagam: a hora da liga precisa ser a de agora, e estas não mudam nada que as telas mostram
const NEUTRAS = /^(liga_tempo|data_liga|eh_admin|anotar_erro|avisos_\w+|app_instalado|financas_clube|rake_minha_carteira|rake_minha_conta|rake_painel|convite_info|admin_(?:atividade|listar_\w+|carteira|jogadores_\w+|clubes_caixa|base_jogadores|caixa_organizacao|fair_play|convites_amigos))$/

const guardadas = new Map() // pedido -> { resposta: Promise<Response>, ate }

export const esquecerLeituras = () => guardadas.clear()

function tipoDoPedido(endereco, metodo) {
  const rest = /\/rest\/v1\/(rpc\/)?(\w+)/.exec(endereco)
  if (!rest) return endereco.includes('/auth/v1/') ? 'neutro' : 'acao'
  const [, rpc, nome] = rest
  if (!rpc) return metodo === 'GET' || metodo === 'HEAD' ? 'leitura' : 'acao'
  return LEITURAS.has(nome) ? 'leitura' : NEUTRAS.test(nome) ? 'neutro' : 'acao'
}

// buscar: a função que fala com o servidor (fetchQueAnota). Devolve outra com o mesmo jeito de usar do fetch
export const juntarLeituras = (buscar) => async (endereco, opcoes = {}) => {
  const metodo = opcoes.method ?? 'GET'
  const tipo = tipoDoPedido(String(endereco), metodo)
  if (tipo === 'neutro') return buscar(endereco, opcoes)
  if (tipo === 'acao') {
    guardadas.clear()
    try {
      return await buscar(endereco, opcoes)
    } finally {
      guardadas.clear() // o que foi lido durante a ação também pode ser de antes dela
    }
  }

  // O cabeçalho entra na chave: traz quem está logado e a página pedida
  const chave = [metodo, endereco, opcoes.body ?? '', ...[...new Headers(opcoes.headers)].map((c) => c.join(':'))].join('\n')
  const agora = Date.now()
  const pronta = guardadas.get(chave)
  if (pronta && pronta.ate > agora) return (await pronta.resposta).clone()

  for (const [k, v] of guardadas) if (v.ate <= agora) guardadas.delete(k)
  // Sem o sinal de cancelar: a resposta pode servir a outra tela
  const nova = { resposta: buscar(endereco, { ...opcoes, signal: undefined }), ate: Infinity }
  guardadas.set(chave, nova)
  const largar = () => guardadas.get(chave) === nova && guardadas.delete(chave)
  try {
    const r = await nova.resposta
    nova.ate = Date.now() + VALIDADE
    if (!r.ok) largar()
    return r.clone()
  } catch (e) {
    largar()
    throw e
  }
}
