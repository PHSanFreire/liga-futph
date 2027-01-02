import { data, dataLocal, moeda } from './formato.js'

const FUNCOES = { treinador: 'treinador', fisiologista: 'fisiologista', medico: 'médico', scout: 'scout', diretor: 'diretor', olheiro: 'olheiro', analista: 'analista de desempenho', psicologo: 'psicólogo', comercial: 'gerente comercial' }
const URGENTE = 60 // dias da liga

const faltam = (n) => (n <= 0 ? 'acaba hoje' : n === 1 ? 'falta 1 dia' : `faltam ${n} dias`)

// parado: { dias, perde_em } de quem não mexe no clube há 3 dias ou mais (inatividade_aviso_dias)
export const textoParado = (p) => `Mexa no clube até ${dataLocal(p.perde_em)}, ou ele volta para a máquina. Escalar, treinar ou negociar já conta; só olhar, não.`

// Só o que é urgente (selo do menu e da roda): contrato com 60 dias ou menos, clube sem treinador elenco cheio com proposta aberta e compra obrigatória chegando
export const contarUrgentes = (a) => (a ? Number(Boolean(a.parado)) + Number(a.cheio > 0) + (a.pre?.disputados ?? []).length + (a.aumentos ?? []).length + (a.compras ?? []).length + [...a.contratos, ...a.staff].filter((c) => c.dias <= URGENTE).length + Number(a.vagas.includes('treinador')) : 0)

// Lista pronta para a tela: jogos contra outros donos e, depois, do mais grave para o menos. Os dados vêm de alertas_do_clube (PendenciasContext).
// titulo e texto: caixa do Início; curto: barrinha do Meu Clube
export function montarAlertas(a) {
  const curtas = a.curtas.map((c) => c.pos)
  const duelos = (a.duelos ?? []).map((d) => ({ chave: `d-${d.id}`, duelo: true, titulo: `Duelo contra ${d.apelido}`, curto: `Duelo contra ${d.apelido} (${d.adversario}), ${data(d.dia)}`, texto: `${d.competicao}, ${d.em_casa ? 'em casa' : 'fora'}.`, para: '/meu-clube#escalacao' }))
  const convites = (a.amistosos ?? []).map((c) => ({ chave: `am-${c.id}`, urgente: false, titulo: `${c.clube} quer um amistoso`, curto: `${c.clube} quer um amistoso em ${data(c.dia)}`, texto: `Dia ${data(c.dia)}. Sem resposta até ${data(c.ate)}, o jogo fica marcado.`, para: '/meu-clube?amistosos=1' }))
  // cheio: quantas propostas de compra ou empréstimo estão abertas com o elenco no limite (0 = tem vaga)
  const abertas = `${a.cheio} ${a.cheio === 1 ? 'proposta aberta' : 'propostas abertas'}`
  // Fim de contrato: quem outro clube quer levar, quem já assinou e quem vai poder assinar
  const pre = a.pre ?? { disputados: [], saindo: [], chegando: [], em_breve: 0 }
  const resolvidos = new Set([...pre.disputados, ...pre.saindo].map((j) => j.id))
  const plural = (n, um, varios) => (n === 1 ? um : varios)
  const doPre = [
    ...pre.disputados.map((j) => ({ chave: `pd-${j.id}`, urgente: true, titulo: `${j.nome} pode sair de graça`, curto: `${j.nome} tem oferta de pré-contrato: renove até ${data(j.decide_em)}`, texto: `${j.clubes} ${plural(j.clubes, 'clube quer', 'clubes querem')} levar. Ele responde em ${data(j.decide_em)}; renove antes.`, para: `/meu-clube?renovar=${j.id}` })),
    ...pre.saindo.map((j) => ({ chave: `ps-${j.id}`, urgente: false, titulo: `${j.nome} vai sair em ${data(j.dia)}`, curto: `${j.nome} vai para o ${j.clube} em ${data(j.dia)}`, texto: `Assinou pré-contrato com o ${j.clube}. Joga por você até lá.`, para: '/mercado?aba=sugestoes' })),
    ...pre.chegando.map((j) => ({ chave: `pc-${j.id}`, urgente: false, titulo: `${j.nome} chega em ${data(j.dia)}`, curto: `${j.nome} chega em ${data(j.dia)}`, texto: 'Pré-contrato assinado. Guarde uma vaga no elenco.', para: '/mercado?aba=contratos' })),
    ...(pre.em_breve > 0 ? [{ chave: 'pre-breve', urgente: false, titulo: `${pre.em_breve} ${plural(pre.em_breve, 'contrato perto', 'contratos perto')} do fim`, curto: `${pre.em_breve} ${plural(pre.em_breve, 'jogador poderá', 'jogadores poderão')} assinar com outro clube em ${data(pre.abre)}`, texto: `A partir de ${data(pre.abre)}, ${plural(pre.em_breve, 'ele pode', 'eles podem')} assinar com outro clube e sair de graça. Renove antes.`, para: '/mercado?aba=contratos&meus=1' }] : []),
  ]
  const outros = [
    ...(a.parado ? [{ chave: 'parado', urgente: true, titulo: `Seu clube está parado há ${a.parado.dias} dias`, curto: `Clube parado há ${a.parado.dias} dias: mexa até ${dataLocal(a.parado.perde_em)}`, texto: textoParado(a.parado), para: '/meu-clube#escalacao' }] : []),
    ...doPre,
    ...(a.cheio > 0 ? [{ chave: 'cheio', urgente: true, titulo: `Elenco cheio: ${a.elenco} jogadores`, curto: `Elenco cheio (${a.elenco}) com ${abertas}`, texto: `Você tem ${abertas}. Sem vaga, ${a.cheio === 1 ? 'ela cai' : 'elas caem'}: venda, empreste ou libere alguém.`, para: '/meu-clube#elenco' }] : []),
    ...(a.aumentos ?? []).map((j) => ({ chave: `au-${j.id}`, urgente: true, titulo: `${j.nome} quer aumento`, curto: `${j.nome} quer aumento: ${moeda(j.pede)}/mês`, texto: `${j.clubes} clubes foram atrás dele. Responda até ${data(j.ate)}.`, para: '/meu-clube#aumentos' })),
    ...(a.compras ?? []).map((c) => ({ chave: `co-${c.id}`, urgente: true, titulo: `Compra obrigatória de ${c.nome}`, curto: `Compra de ${c.nome} em ${data(c.fim)}: ${c.falta ? 'falta dinheiro' : moeda(c.valor)}`, texto: `Em ${data(c.fim)} saem ${moeda(c.valor)}. ${c.falta ? 'Hoje falta dinheiro: ele volta e você paga multa.' : 'Mantenha o valor em caixa.'}`, para: '/meu-clube#elenco' })),
    ...convites,
    ...a.vagas.map((f) => ({ chave: `v-${f}`, urgente: f === 'treinador', titulo: `Seu clube está sem ${FUNCOES[f] ?? f}`, curto: `Sem ${FUNCOES[f] ?? f}`, texto: f === 'treinador' ? 'O time inteiro rende menos sem ele.' : 'O cargo vago rende abaixo do normal.', para: '/mercado?aba=treinadores' })),
    ...[
      ...a.contratos.filter((c) => !resolvidos.has(c.id)).map((c) => ({ ...c, chave: `c-${c.id}`, quem: c.nome, titulo: `Contrato de ${c.nome} (${c.posicao} ${c.nota})`, para: `/meu-clube?renovar=${c.id}` })),
      ...a.staff.map((s) => ({ ...s, chave: `s-${s.id}`, quem: `${s.nome}, ${FUNCOES[s.funcao] ?? s.funcao}`, titulo: `Contrato de ${s.nome}, ${FUNCOES[s.funcao] ?? s.funcao}`, para: '/meu-clube#comissao' })),
    ]
      .sort((x, y) => x.dias - y.dias)
      .map((c) => ({ ...c, urgente: c.dias <= URGENTE, curto: `Contrato de ${c.quem}: ${faltam(c.dias)}`, texto: `Acaba em ${data(c.fim)} (${faltam(c.dias)}). Se não renovar, ele sai de graça.` })),
    ...(a.indicacoes ?? []).map((j) => ({ chave: `in-${j.id}`, urgente: false, titulo: `${j.olheiro} indica ${j.nome} (${j.posicao})`, curto: `Olheiro indica ${j.nome} (${j.posicao}, ${j.idade} anos): quer chamar?`, texto: `Tem ${j.idade} anos. Responda até ${data(j.ate)}, ou ele vai para outro clube.`, para: '/meu-clube#indicacoes' })),
    // recém-chegados: 45 dias da liga
    ...(a.base ?? []).map((j) => ({ chave: `b-${j.id}`, urgente: false, titulo: `Novo na base: ${j.nome} (${j.posicao})`, curto: `Você recrutou ${j.nome} (${j.posicao}, ${j.idade} anos) para a base`, texto: `Tem ${j.idade} anos e chegou em ${data(j.dia)}. Pode subir ao profissional a partir dos 16.`, para: '/meu-clube#base' })),
    ...(a.parando ?? []).map((j) => ({ chave: `p-${j.id}`, urgente: false, titulo: `${j.nome} (${j.posicao} ${j.nota}) vai se aposentar`, curto: `${j.nome} para no fim da temporada`, texto: 'Joga até o fim da temporada. Procure um substituto.', para: '/mercado?aba=sugestoes' })),
    // só nos 45 dias depois da virada
    ...(a.aposentados ?? []).map((j) => ({ chave: `a-${j.id}`, urgente: false, titulo: `${j.nome} (${j.posicao} ${j.nota}) se aposentou`, curto: `${j.nome} se aposentou aos ${j.idade} anos`, texto: `Parou aos ${j.idade} anos e saiu do elenco. O salário dele também sai da folha.`, para: '/mercado?aba=sugestoes' })),
    ...(curtas.length > 0 ? [{ chave: 'curtas', urgente: a.elenco < 20, titulo: `Faltam opções de ${curtas.join(', ')}`, curto: `Faltam opções de ${curtas.join(', ')}`, texto: `Seu elenco tem ${a.elenco} jogadores. O scout separou quem cabe no caixa.`, para: '/mercado?aba=sugestoes' }] : []),
  ].sort((x, y) => Number(y.urgente) - Number(x.urgente))
  return [...duelos, ...outros]
}
